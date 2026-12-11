const express = require('express');
const mongoose = require('mongoose');
const Favorite = require('../models/Favorite');
const Animal = require('../models/Animal');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

// All favorite routes are for logged-in applicants only
router.use(authMiddleware, authorizeRoles('applicant'));

/**
 * GET /api/favorites/ids
 * Returns an array of animal IDs favorited by the logged-in applicant.
 */
router.get('/ids', async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id }).select('animal');
    const ids = favorites.map((f) => f.animal.toString());
    res.json(ids);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/favorites
 * Returns populated favorite animals (including `status` and `shelter.name`)
 * so applicants can see whether a saved pet is still Available or Adopted/Fostered.
 * Skips favorites whose animal no longer exists.
 */
router.get('/', async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id })
      .populate({
        path: 'animal',
        populate: { path: 'shelter', select: 'name' },
      })
      .sort({ createdAt: -1 });

    const validAnimals = favorites
      .filter((f) => f.animal !== null)
      .map((f) => f.animal);

    res.json(validAnimals);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/favorites/:animalId
 * Adds an animal to the applicant's favourites. Returns 409 if already favourited.
 */
router.post('/:animalId', async (req, res, next) => {
  try {
    const { animalId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(animalId)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const animal = await Animal.findById(animalId);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const existing = await Favorite.findOne({ user: req.user.id, animal: animalId });
    if (existing) {
      return res.status(409).json({ message: 'This pet is already in your favourites.' });
    }

    await Favorite.create({ user: req.user.id, animal: animalId });

    res.status(201).json({
      message: `${animal.name} added to favourites.`,
      animalId,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * DELETE /api/favorites/:animalId
 * Removes an animal from the applicant's favourites.
 */
router.delete('/:animalId', async (req, res, next) => {
  try {
    const { animalId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(animalId)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const removed = await Favorite.findOneAndDelete({
      user: req.user.id,
      animal: animalId,
    });

    if (!removed) {
      return res.status(404).json({ message: 'Pet was not in your favourites.' });
    }

    res.json({ message: 'Removed from favourites.', animalId });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
