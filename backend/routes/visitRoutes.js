const express = require('express');
const mongoose = require('mongoose');
const Visit = require('../models/Visit');
const Animal = require('../models/Animal');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const { createNotification } = require('../utils/notify');

const router = express.Router();

router.use(authMiddleware);

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30

/**
 * Formats a Date in IST (Asia/Kolkata) for human-readable notifications.
 */
function formatVisitIST(date) {
  return new Date(date).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Validates that visitDate is a future, whole 30-minute slot between 09:00 and 17:30 IST.
 */
function validateVisitSlot(rawDate) {
  const date = new Date(rawDate);
  if (!rawDate || Number.isNaN(date.getTime())) {
    return { valid: false, message: 'Please provide a valid visit date and time.' };
  }

  if (date.getTime() <= Date.now()) {
    return { valid: false, message: 'Visit date and time must be in the future.' };
  }

  // Convert to IST wall-clock components
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const hours = ist.getUTCHours();
  const minutes = ist.getUTCMinutes();
  const seconds = ist.getUTCSeconds();
  const ms = ist.getUTCMilliseconds();

  if (seconds !== 0 || ms !== 0 || (minutes !== 0 && minutes !== 30)) {
    return {
      valid: false,
      message: 'Visits must start on a whole 30-minute slot (e.g. 10:00 or 10:30).',
    };
  }

  // Visiting hours: 09:00 to 18:00 IST (last 30-min slot starts at 17:30)
  if (hours < 9 || hours >= 18) {
    return {
      valid: false,
      message: 'Visiting hours are between 9:00 AM and 6:00 PM IST.',
    };
  }

  return { valid: true, date };
}

/**
 * POST /api/visits
 * Applicant-only: books a 30-minute shelter visit for an Available animal.
 */
router.post('/', authorizeRoles('applicant'), async (req, res, next) => {
  try {
    const { animalId, animal, visitDate, message } = req.body;
    const targetAnimalId = animalId || animal;

    if (!targetAnimalId || !mongoose.Types.ObjectId.isValid(targetAnimalId)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const foundAnimal = await Animal.findById(targetAnimalId);
    if (!foundAnimal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    if (foundAnimal.status !== 'Available') {
      return res.status(400).json({
        message: 'Visits can only be scheduled for available pets.',
      });
    }

    const slotCheck = validateVisitSlot(visitDate);
    if (!slotCheck.valid) {
      return res.status(400).json({ message: slotCheck.message });
    }

    const trimmedMsg = message ? String(message).trim() : '';
    if (trimmedMsg.length > 300) {
      return res.status(400).json({ message: 'Message cannot exceed 300 characters.' });
    }

    const existing = await Visit.findOne({
      applicant: req.user.id,
      animal: targetAnimalId,
      status: { $in: ['Pending', 'Approved'] },
    });

    if (existing) {
      return res.status(409).json({
        message: 'You already have an active visit request for this pet.',
      });
    }

    const visit = await Visit.create({
      applicant: req.user.id,
      animal: targetAnimalId,
      shelter: foundAnimal.shelter,
      visitDate: slotCheck.date,
      message: trimmedMsg,
    });

    await createNotification(
      foundAnimal.shelter,
      'visit_requested',
      `New visit request for ${foundAnimal.name} on ${formatVisitIST(slotCheck.date)}.`,
      '/shelter-dashboard'
    );

    res.status(201).json({
      message: 'Visit request submitted!',
      visit,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/visits/my-visits
 * Applicant-only: returns all visits booked by the logged-in applicant.
 */
router.get('/my-visits', authorizeRoles('applicant'), async (req, res, next) => {
  try {
    const visits = await Visit.find({ applicant: req.user.id })
      .populate('animal', 'name species breed image status location')
      .populate('shelter', 'name phone address')
      .sort({ visitDate: 1 });
    res.json(visits);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/visits/shelter-visits
 * Shelter-only: returns all visits for the logged-in shelter's animals.
 */
router.get('/shelter-visits', authorizeRoles('shelter'), async (req, res, next) => {
  try {
    const visits = await Visit.find({ shelter: req.user.id })
      .populate('animal', 'name species breed image status location')
      .populate('applicant', 'name email phone')
      .sort({ visitDate: 1 });
    res.json(visits);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/visits/:id/cancel
 * Applicant-only: cancels own Pending or Approved visit.
 */
router.put('/:id/cancel', authorizeRoles('applicant'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Visit not found.' });
    }

    const visit = await Visit.findById(req.params.id).populate('animal', 'name');
    if (!visit) {
      return res.status(404).json({ message: 'Visit not found.' });
    }

    if (visit.applicant.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only cancel your own visits.' });
    }

    if (!['Pending', 'Approved'].includes(visit.status)) {
      return res.status(400).json({
        message: 'Only pending or approved visits can be cancelled.',
      });
    }

    visit.status = 'Cancelled';
    await visit.save();

    await createNotification(
      visit.shelter,
      'visit_cancelled',
      `A visit for ${visit.animal?.name || 'a pet'} on ${formatVisitIST(visit.visitDate)} was cancelled by the applicant.`,
      '/shelter-dashboard'
    );

    res.json({ message: 'Visit cancelled.', visit });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/visits/:id/status
 * Shelter-only: approves, rejects, or marks a visit as completed.
 */
router.put('/:id/status', authorizeRoles('shelter'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Visit not found.' });
    }

    const { status } = req.body;
    if (!['Approved', 'Rejected', 'Completed', 'Cancelled'].includes(status)) {
      return res.status(400).json({
        message: 'Status must be Approved, Rejected, Completed, or Cancelled.',
      });
    }

    const visit = await Visit.findById(req.params.id).populate('animal', 'name');
    if (!visit) {
      return res.status(404).json({ message: 'Visit not found.' });
    }

    if (visit.shelter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only manage visits for your own shelter.' });
    }

    if (['Approved', 'Rejected'].includes(status) && visit.status !== 'Pending') {
      return res.status(400).json({ message: 'Only pending visits can be approved or rejected.' });
    }

    if (status === 'Cancelled' && visit.status !== 'Approved') {
      return res.status(400).json({ message: 'Only approved visits can be cancelled by the shelter.' });
    }

    if (status === 'Completed') {
      if (visit.status !== 'Approved') {
        return res.status(400).json({ message: 'Only approved visits can be marked completed.' });
      }
      if (new Date(visit.visitDate).getTime() > Date.now()) {
        return res.status(400).json({
          message: 'A visit can only be marked completed after its scheduled time.',
        });
      }
    }

    if (status === 'Approved') {
      const slotOverlap = await Visit.findOne({
        _id: { $ne: visit._id },
        shelter: req.user.id,
        visitDate: visit.visitDate,
        status: 'Approved',
      });

      if (slotOverlap) {
        return res.status(409).json({
          message: 'You already have an approved visit in this 30-minute time slot.',
        });
      }
    }

    visit.status = status;
    await visit.save();

    const typeMap = {
      Approved: 'visit_approved',
      Rejected: 'visit_rejected',
      Completed: 'visit_completed',
      Cancelled: 'visit_cancelled',
    };

    await createNotification(
      visit.applicant,
      typeMap[status],
      `Your visit for ${visit.animal?.name || 'a pet'} on ${formatVisitIST(visit.visitDate)} was ${status.toLowerCase()}.`,
      '/dashboard'
    );

    res.json({ message: `Visit ${status.toLowerCase()}.`, visit });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
