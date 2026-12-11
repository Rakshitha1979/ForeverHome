const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Animal = require('../models/Animal');
const Application = require('../models/Application');
const Favorite = require('../models/Favorite');
const Notification = require('../models/Notification');
const Visit = require('../models/Visit');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const { deleteAnimalImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authMiddleware, authorizeRoles('admin'));

/**
 * GET /api/admin/dashboard
 * Returns platform-wide statistics for users, animals, and applications.
 */
router.get('/dashboard', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalApplicants,
      totalShelters,
      totalAnimals,
      availableAnimals,
      adoptedAnimals,
      fosteredAnimals,
      totalApplications,
      pendingApplications,
      approvedApplications,
      rejectedApplications,
      totalVisits,
      pendingVisits,
      approvedVisits,
      rejectedVisits,
      completedVisits,
      cancelledVisits,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'applicant' }),
      User.countDocuments({ role: 'shelter' }),
      Animal.countDocuments(),
      Animal.countDocuments({ status: 'Available' }),
      Animal.countDocuments({ status: 'Adopted' }),
      Animal.countDocuments({ status: 'Fostered' }),
      Application.countDocuments(),
      Application.countDocuments({ status: 'Pending' }),
      Application.countDocuments({ status: 'Approved' }),
      Application.countDocuments({ status: 'Rejected' }),
      Visit.countDocuments(),
      Visit.countDocuments({ status: 'Pending' }),
      Visit.countDocuments({ status: 'Approved' }),
      Visit.countDocuments({ status: 'Rejected' }),
      Visit.countDocuments({ status: 'Completed' }),
      Visit.countDocuments({ status: 'Cancelled' }),
    ]);

    res.json({
      users: {
        total: totalUsers,
        applicants: totalApplicants,
        shelters: totalShelters,
      },
      animals: {
        total: totalAnimals,
        available: availableAnimals,
        adopted: adoptedAnimals,
        fostered: fosteredAnimals,
      },
      applications: {
        total: totalApplications,
        pending: pendingApplications,
        approved: approvedApplications,
        rejected: rejectedApplications,
      },
      visits: {
        total: totalVisits,
        pending: pendingVisits,
        approved: approvedVisits,
        rejected: rejectedVisits,
        completed: completedVisits,
        cancelled: cancelledVisits,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/users
 * Lists all users without password hashes.
 */
router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/admin/users/:id
 * Deletes a non-admin user and cascades to their animals/applications.
 */
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own admin account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts are protected and cannot be deleted.' });
    }

    if (user.role === 'shelter') {
      // Cascade delete shelter's animals, their images, and all applications for those animals
      const shelterAnimals = await Animal.find({ shelter: user._id });
      const animalIds = shelterAnimals.map((a) => a._id);

      for (const animal of shelterAnimals) {
        if (animal.image) {
          await deleteAnimalImage(animal.image, animal.imagePublicId);
        }
      }

      await Application.deleteMany({ animal: { $in: animalIds } });
      await Favorite.deleteMany({ animal: { $in: animalIds } });
      await Visit.deleteMany({ $or: [{ shelter: user._id }, { animal: { $in: animalIds } }] });
      await Animal.deleteMany({ shelter: user._id });
    } else if (user.role === 'applicant') {
      // Cascade delete applicant's applications, favorites & visits
      await Application.deleteMany({ applicant: user._id });
      await Favorite.deleteMany({ user: user._id });
      await Visit.deleteMany({ applicant: user._id });
    }

    await Notification.deleteMany({ user: user._id });
    await user.deleteOne();
    res.json({ message: 'User and related records deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/animals
 * Lists all animals across all statuses with shelter details.
 */
router.get('/animals', async (_req, res, next) => {
  try {
    const animals = await Animal.find()
      .populate('shelter', 'name email')
      .sort({ createdAt: -1 });
    res.json(animals);
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/admin/animals/:id
 * Deletes any animal and cascades to its applications and uploaded image.
 */
router.delete('/animals/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const animal = await Animal.findById(req.params.id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    if (animal.image) {
      await deleteAnimalImage(animal.image, animal.imagePublicId);
    }

    await Application.deleteMany({ animal: animal._id });
    await Favorite.deleteMany({ animal: animal._id });
    await Visit.deleteMany({ animal: animal._id });
    await animal.deleteOne();

    res.json({ message: 'Animal and related applications deleted successfully.' });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/admin/applications
 * Lists all applications across the platform.
 */
router.get('/applications', async (_req, res, next) => {
  try {
    const applications = await Application.find()
      .populate('applicant', 'name email')
      .populate({
        path: 'animal',
        select: 'name species breed image status location shelter',
        populate: { path: 'shelter', select: 'name' },
      })
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    next(error);
  }
});

module.exports = router;