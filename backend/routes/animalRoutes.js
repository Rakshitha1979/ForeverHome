const express = require('express');
const mongoose = require('mongoose');
const Animal = require('../models/Animal');
const Application = require('../models/Application');
const Favorite = require('../models/Favorite');
const Visit = require('../models/Visit');
const { authMiddleware, authorizeRoles } = require('../middleware/authMiddleware');
const {
  uploadAnimalImage,
  discardIncomingImage,
  storeAnimalImage,
  deleteAnimalImage,
} = require('../middleware/uploadMiddleware');
const { createNotification } = require('../utils/notify');

const router = express.Router();

/**
 * Parses flat FormData fields (health_*, matching_*) into nested health & matching objects.
 * When existingAnimal is provided (PUT), only fields present in req.body are overwritten.
 */
function parseHealthAndMatching(body, existingAnimal = null) {
  const prevHealth = existingAnimal?.health || {};
  const prevMatching = existingAnimal?.matching || {};

  const hasLastDate = body.health_lastVaccinationDate !== undefined;
  const hasNextDate = body.health_nextVaccinationDate !== undefined;

  const lastVaccinationDate = hasLastDate
    ? body.health_lastVaccinationDate
      ? new Date(body.health_lastVaccinationDate)
      : null
    : prevHealth.lastVaccinationDate || null;

  const nextVaccinationDate = hasNextDate
    ? body.health_nextVaccinationDate
      ? new Date(body.health_nextVaccinationDate)
      : null
    : prevHealth.nextVaccinationDate || null;

  if (lastVaccinationDate && Number.isNaN(new Date(lastVaccinationDate).getTime())) {
    return { error: 'Invalid last vaccination date.' };
  }
  if (nextVaccinationDate && Number.isNaN(new Date(nextVaccinationDate).getTime())) {
    return { error: 'Invalid next vaccination date.' };
  }
  if (
    lastVaccinationDate &&
    nextVaccinationDate &&
    new Date(nextVaccinationDate) <= new Date(lastVaccinationDate)
  ) {
    return { error: 'Next vaccination date must be after the last vaccination date.' };
  }

  return {
    health: {
      vaccinationStatus:
        body.health_vaccinationStatus !== undefined
          ? body.health_vaccinationStatus || 'Unknown'
          : prevHealth.vaccinationStatus || 'Unknown',
      sterilized:
        body.health_sterilized !== undefined
          ? body.health_sterilized || 'Unknown'
          : prevHealth.sterilized || 'Unknown',
      dewormed:
        body.health_dewormed !== undefined
          ? body.health_dewormed || 'Unknown'
          : prevHealth.dewormed || 'Unknown',
      medicalConditions:
        body.health_medicalConditions !== undefined
          ? String(body.health_medicalConditions).trim()
          : prevHealth.medicalConditions || '',
      lastVaccinationDate,
      nextVaccinationDate,
    },
    matching: {
      energyLevel:
        body.matching_energyLevel !== undefined
          ? body.matching_energyLevel || 'Unknown'
          : prevMatching.energyLevel || 'Unknown',
      suitableHome:
        body.matching_suitableHome !== undefined
          ? body.matching_suitableHome || 'Unknown'
          : prevMatching.suitableHome || 'Unknown',
      beginnerFriendly:
        body.matching_beginnerFriendly !== undefined
          ? body.matching_beginnerFriendly || 'Unknown'
          : prevMatching.beginnerFriendly || 'Unknown',
    },
  };
}

/**
 * GET /api/animals
 * Public route: returns all Available animals with optional search/filter query params.
 */
router.get('/', async (req, res, next) => {
  try {
    const { search, species, gender, location } = req.query;
    const filter = { status: 'Available' };

    if (species && species !== 'All') {
      filter.species = species;
    }
    if (gender && gender !== 'All') {
      filter.gender = gender;
    }
    if (location && location.trim()) {
      filter.location = { $regex: location.trim(), $options: 'i' };
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: regex }, { breed: regex }];
    }

    const animals = await Animal.find(filter)
      .populate('shelter', 'name')
      .sort({ createdAt: -1 });

    res.json(animals);
  } catch (error) {
    next(error);
  }
});

/**
 * Computes a transparent rule-based compatibility score (0-100) for an animal.
 * Unknown/missing attributes always score a neutral half of their category.
 */
function scoreAnimalMatch(animal, { homeType, timeAvailable, species, firstTime, energy }) {
  const matching = animal.matching || {};
  const reasons = [];
  let score = 0;

  // 1. Species match (25 pts)
  if (!species || species === 'Any') {
    score += 25;
  } else if (animal.species === species) {
    score += 25;
    reasons.push(`Matches your ${species.toLowerCase()} preference`);
  }

  // 2. Home type (25 pts)
  const home = matching.suitableHome || 'Unknown';
  if (home === 'Unknown') {
    score += 12.5;
  } else if (home === 'Any' || home === homeType) {
    score += 25;
    reasons.push(home === 'Apartment' ? 'Apartment-friendly' : home === 'Any' ? 'Fits any home' : 'Great for houses');
  } else if (homeType === 'House' && home === 'Apartment') {
    score += 20;
    reasons.push('Adapts well to houses');
  } else {
    score += 5;
  }

  // 3. Energy match (20 pts)
  const petEnergy = matching.energyLevel || 'Unknown';
  if (petEnergy === 'Unknown') {
    score += 10;
  } else if (energy === 'Calm') {
    if (petEnergy === 'Low') {
      score += 20;
      reasons.push('Calm, low-energy companion');
    } else if (petEnergy === 'Medium') {
      score += 14;
      reasons.push('Balanced energy');
    } else {
      score += 4;
    }
  } else if (energy === 'Active') {
    if (petEnergy === 'High') {
      score += 20;
      reasons.push('Active & playful');
    } else if (petEnergy === 'Medium') {
      score += 15;
      reasons.push('Moderate, playful energy');
    } else {
      score += 6;
    }
  } else {
    score += 10;
  }

  // 4. Beginner-friendly (20 pts)
  const beginner = matching.beginnerFriendly || 'Unknown';
  if (beginner === 'Unknown') {
    score += 10;
  } else if (firstTime === 'No') {
    score += 20;
  } else if (beginner === 'Yes') {
    score += 20;
    reasons.push('Beginner-friendly');
  } else {
    score += 4;
  }

  // 5. Time-fit (10 pts)
  if (petEnergy === 'Unknown') {
    score += 5;
  } else if (timeAvailable === 'Under 1 hour') {
    score += petEnergy === 'Low' ? 10 : petEnergy === 'Medium' ? 5 : 2;
    if (petEnergy === 'Low') reasons.push('Low daily time demand');
  } else if (timeAvailable === '1 to 3 hours') {
    score += petEnergy === 'Medium' ? 10 : petEnergy === 'Low' ? 8 : 6;
  } else {
    score += petEnergy === 'High' ? 10 : petEnergy === 'Medium' ? 9 : 8;
    if (petEnergy === 'High') reasons.push('Thrives with 3+ hrs daily');
  }

  if (reasons.length === 0) {
    reasons.push('Partial profile match — check details with shelter');
  }

  return {
    score: Math.round(score),
    reasons,
  };
}

const ALLOWED_MATCH_VALUES = {
  homeType: ['Apartment', 'House'],
  timeAvailable: ['Under 1 hour', '1 to 3 hours', '3+ hours'],
  species: ['Dog', 'Cat', 'Any'],
  firstTime: ['Yes', 'No'],
  energy: ['Active', 'Calm'],
};

/**
 * GET /api/animals/match
 * Public route: scores all Available animals against quiz answers.
 * Defined before /:id so "match" is not treated as an :id param.
 */
router.get('/match', async (req, res, next) => {
  try {
    const { homeType, timeAvailable, species, firstTime, energy } = req.query;

    for (const [param, allowed] of Object.entries(ALLOWED_MATCH_VALUES)) {
      const val = req.query[param];
      if (val !== undefined && val !== '' && !allowed.includes(val)) {
        return res.status(400).json({
          message: `Invalid ${param} value "${val}". Allowed values: ${allowed.join(', ')}.`,
        });
      }
    }

    const animals = await Animal.find({ status: 'Available' })
      .populate('shelter', 'name')
      .sort({ createdAt: -1 });

    const results = animals
      .map((animal) => {
        const { score, reasons } = scoreAnimalMatch(animal, {
          homeType,
          timeAvailable,
          species,
          firstTime,
          energy,
        });
        return {
          animal,
          score,
          reasons,
        };
      })
      .sort((a, b) => b.score - a.score);

    res.json(results);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/animals/my-animals
 * Shelter-only route: returns all animals listed by the logged-in shelter.
 * Defined before /:id so "my-animals" is not treated as an :id param.
 */
router.get('/my-animals', authMiddleware, authorizeRoles('shelter'), async (req, res, next) => {
  try {
    const animals = await Animal.find({ shelter: req.user.id }).sort({ createdAt: -1 });
    res.json(animals);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/animals/:id
 * Public route: returns a single animal's full details.
 */
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const animal = await Animal.findById(req.params.id).populate(
      'shelter',
      'name email phone address'
    );

    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    res.json(animal);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/animals
 * Shelter-only route: creates a new animal listing with optional image upload.
 * Images are stored in Cloudinary when configured, otherwise in local uploads/.
 */
router.post(
  '/',
  authMiddleware,
  authorizeRoles('shelter'),
  uploadAnimalImage,
  async (req, res, next) => {
    let storedImage = null;

    try {
      const { name, species, breed, age, gender, description, location } = req.body;

      if (!name || !species || age === undefined || age === '' || !gender || !description || !location) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: 'Please fill in all required animal fields.' });
      }

      const parsedAge = Number(age);
      if (Number.isNaN(parsedAge) || parsedAge < 0) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: 'Age must be a valid non-negative number.' });
      }

      const extra = parseHealthAndMatching(req.body);
      if (extra.error) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: extra.error });
      }

      storedImage = req.file ? await storeAnimalImage(req.file) : null;

      const animal = await Animal.create({
        name: name.trim(),
        species,
        breed: breed && breed.trim() ? breed.trim() : 'Unknown',
        age: parsedAge,
        gender,
        description: description.trim(),
        location: location.trim(),
        image: storedImage?.image || '',
        imagePublicId: storedImage?.imagePublicId || '',
        shelter: req.user.id,
        health: extra.health,
        matching: extra.matching,
      });

      res.status(201).json({
        message: 'Animal listing created successfully.',
        animal,
      });
    } catch (error) {
      if (storedImage) {
        await deleteAnimalImage(storedImage.image, storedImage.imagePublicId);
      } else {
        discardIncomingImage(req.file);
      }
      next(error);
    }
  }
);

/**
 * PUT /api/animals/:id
 * Shelter-only route: updates an animal owned by the shelter.
 * A replacement photo is saved before the old image is removed.
 */
router.put(
  '/:id',
  authMiddleware,
  authorizeRoles('shelter'),
  uploadAnimalImage,
  async (req, res, next) => {
    let newStoredImage = null;

    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        discardIncomingImage(req.file);
        return res.status(404).json({ message: 'Animal not found.' });
      }

      const animal = await Animal.findById(req.params.id);
      if (!animal) {
        discardIncomingImage(req.file);
        return res.status(404).json({ message: 'Animal not found.' });
      }

      if (animal.shelter.toString() !== req.user.id) {
        discardIncomingImage(req.file);
        return res.status(403).json({ message: 'You can only edit your own animal listings.' });
      }

      const { name, species, breed, age, gender, description, location } = req.body;

      if (!name || !species || age === undefined || age === '' || !gender || !description || !location) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: 'Please fill in all required animal fields.' });
      }

      const parsedAge = Number(age);
      if (Number.isNaN(parsedAge) || parsedAge < 0) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: 'Age must be a valid non-negative number.' });
      }

      const extra = parseHealthAndMatching(req.body, animal);
      if (extra.error) {
        discardIncomingImage(req.file);
        return res.status(400).json({ message: extra.error });
      }

      const oldImage = {
        image: animal.image,
        imagePublicId: animal.imagePublicId,
      };

      if (req.file) {
        newStoredImage = await storeAnimalImage(req.file);
        animal.image = newStoredImage.image;
        animal.imagePublicId = newStoredImage.imagePublicId || '';
      }

      animal.name = name.trim();
      animal.species = species;
      animal.breed = breed && breed.trim() ? breed.trim() : 'Unknown';
      animal.age = parsedAge;
      animal.gender = gender;
      animal.description = description.trim();
      animal.location = location.trim();
      animal.health = extra.health;
      animal.matching = extra.matching;

      await animal.save();

      if (newStoredImage && oldImage.image) {
        await deleteAnimalImage(oldImage.image, oldImage.imagePublicId);
      }

      res.json({
        message: 'Animal listing updated successfully.',
        animal,
      });
    } catch (error) {
      if (newStoredImage) {
        await deleteAnimalImage(newStoredImage.image, newStoredImage.imagePublicId);
      } else {
        discardIncomingImage(req.file);
      }
      next(error);
    }
  }
);

/**
 * DELETE /api/animals/:id
 * Shelter-only route: deletes an animal if owned by the shelter and status is Available.
 * Removes the stored photo and related pending applications.
 */
router.delete('/:id', authMiddleware, authorizeRoles('shelter'), async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    const animal = await Animal.findById(req.params.id);
    if (!animal) {
      return res.status(404).json({ message: 'Animal not found.' });
    }

    if (animal.shelter.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own animal listings.' });
    }

    if (animal.status !== 'Available') {
      return res.status(400).json({
        message: 'Only animals with status "Available" can be deleted.',
      });
    }

    // Notify applicants with Pending/Approved visits before deleting
    const activeVisits = await Visit.find({
      animal: animal._id,
      status: { $in: ['Pending', 'Approved'] },
    });

    if (activeVisits.length > 0) {
      await Promise.all(
        activeVisits.map((v) =>
          createNotification(
            v.applicant,
            'visit_cancelled',
            `Your scheduled visit for ${animal.name} was cancelled because the listing was removed by the shelter.`,
            '/dashboard'
          )
        )
      );
    }

    await Application.deleteMany({ animal: animal._id });
    await Favorite.deleteMany({ animal: animal._id });
    await Visit.deleteMany({ animal: animal._id });
    await animal.deleteOne();
    await deleteAnimalImage(animal.image, animal.imagePublicId);

    res.json({ message: 'Animal listing and related applications deleted.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;