const express = require('express');
const mongoose = require('mongoose');
const Application = require('../models/Application');
const Animal = require('../models/Animal');
const Visit = require('../models/Visit');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const { validateIndianPhone } = require('../utils/phoneValidator');
const { createNotification } = require('../utils/notify');

const router = express.Router();

// All application routes require authentication
router.use(authMiddleware);

/**
 * POST /api/applications
 * Applicant-only: submits an Adoption or Foster application for an Available animal.
 */
router.post('/', authorizeRoles('applicant'), async (req, res, next) => {
  try {
    const { animalId, animal, applicationType, reason, contactNumber, address } = req.body;
    const targetAnimalId = animalId || animal;

    if (!targetAnimalId || !applicationType || !reason || !contactNumber || !address) {
      return res.status(400).json({ message: 'All application fields are required.' });
    }

    const phoneCheck = validateIndianPhone(contactNumber);
    if (!phoneCheck.valid) {
      return res.status(400).json({ message: phoneCheck.message });
    }

    if (!['Adoption', 'Foster'].includes(applicationType)) {
      return res.status(400).json({ message: 'Application type must be Adoption or Foster.' });
    }

    if (!mongoose.Types.ObjectId.isValid(targetAnimalId)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const foundAnimal = await Animal.findById(targetAnimalId);
    if (!foundAnimal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    if (foundAnimal.status !== 'Available') {
      return res.status(400).json({
        message: 'This animal is no longer available for adoption or fostering.',
      });
    }

    // Prevent duplicate pending applications by the same applicant for the same animal
    const existingPending = await Application.findOne({
      applicant: req.user.id,
      animal: targetAnimalId,
      status: 'Pending',
    });

    if (existingPending) {
      return res.status(409).json({
        message: 'You already have a pending application for this animal.',
      });
    }

    const createdApplication = await Application.create({
      applicant: req.user.id,
      animal: targetAnimalId,
      applicationType,
      reason: reason.trim(),
      contactNumber: contactNumber.trim(),
      address: address.trim(),
    });

    await createNotification(
      req.user.id,
      'application_submitted',
      `Your ${applicationType} application for ${foundAnimal.name} has been submitted.`,
      '/dashboard'
    );

    await createNotification(
      foundAnimal.shelter,
      'new_application',
      `New ${applicationType} application received for ${foundAnimal.name}.`,
      '/shelter-dashboard'
    );

    res.status(201).json({
      message: 'Application submitted successfully!',
      application: createdApplication,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/applications/my-applications
 * Applicant-only: returns all applications submitted by the logged-in applicant.
 */
router.get('/my-applications', authorizeRoles('applicant'), async (req, res, next) => {
  try {
    const applications = await Application.find({ applicant: req.user.id })
      .populate({
        path: 'animal',
        select: 'name species breed age gender image status location shelter',
        populate: { path: 'shelter', select: 'name' },
      })
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/applications/shelter-applications
 * Shelter-only: returns all applications for animals owned by the logged-in shelter.
 */
router.get('/shelter-applications', authorizeRoles('shelter'), async (req, res, next) => {
  try {
    const shelterAnimals = await Animal.find({ shelter: req.user.id }).select('_id');
    const animalIds = shelterAnimals.map((a) => a._id);

    const applications = await Application.find({ animal: { $in: animalIds } })
      .populate('animal', 'name species breed image status location')
      .populate('applicant', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/applications/:id/status
 * Shelter-only: approves or rejects a Pending application for an animal owned by the shelter.
 * On approval, updates the animal's status and auto-rejects other pending applications.
 */
router.put('/:id/status', authorizeRoles('shelter'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    const { status } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be Approved or Rejected.' });
    }

    const application = await Application.findById(req.params.id).populate('animal');
    if (!application) {
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (!application.animal) {
      return res.status(404).json({ message: 'Associated animal no longer exists.' });
    }

    if (application.animal.shelter.toString() !== req.user.id) {
      return res.status(403).json({
        message: 'You can only review applications for your own animals.',
      });
    }

    if (application.status !== 'Pending') {
      return res.status(400).json({
        message: 'Only pending applications can be reviewed.',
      });
    }

    application.status = status;
    await application.save();

    await createNotification(
      application.applicant,
      status === 'Approved' ? 'application_approved' : 'application_rejected',
      `Your ${application.applicationType} application for ${application.animal.name} was ${status.toLowerCase()}.`,
      '/dashboard'
    );

    if (status === 'Approved') {
      // Update animal status based on applicationType
      const newAnimalStatus =
        application.applicationType === 'Adoption' ? 'Adopted' : 'Fostered';

      await Animal.findByIdAndUpdate(application.animal._id, { status: newAnimalStatus });

      // Find competing pending applications before auto-rejecting so we can notify them
      const competingApps = await Application.find({
        animal: application.animal._id,
        _id: { $ne: application._id },
        status: 'Pending',
      });

      if (competingApps.length > 0) {
        await Application.updateMany(
          {
            animal: application.animal._id,
            _id: { $ne: application._id },
            status: 'Pending',
          },
          { status: 'Rejected' }
        );

        await Promise.all(
          competingApps.map((comp) =>
            createNotification(
              comp.applicant,
              'application_rejected',
              `Your ${comp.applicationType} application for ${application.animal.name} was automatically rejected because another application was approved.`,
              '/dashboard'
            )
          )
        );
      }

      // Auto-cancel Pending and Approved visits for this pet and notify applicants
      const activeVisits = await Visit.find({
        animal: application.animal._id,
        status: { $in: ['Pending', 'Approved'] },
      });

      if (activeVisits.length > 0) {
        await Visit.updateMany(
          {
            animal: application.animal._id,
            status: { $in: ['Pending', 'Approved'] },
          },
          { status: 'Cancelled' }
        );

        await Promise.all(
          activeVisits.map((v) =>
            createNotification(
              v.applicant,
              'visit_cancelled',
              `Your scheduled visit for ${application.animal.name} was cancelled because the pet is now ${newAnimalStatus.toLowerCase()}.`,
              '/dashboard'
            )
          )
        );
      }
    }

    res.json({
      message: `Application ${status.toLowerCase()} successfully.`,
      application,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
