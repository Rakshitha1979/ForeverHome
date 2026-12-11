const express = require('express');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validateIndianPhone } = require('../utils/phoneValidator');

const router = express.Router();

// All profile routes require authentication
router.use(authMiddleware);

/**
 * GET /api/profile
 * Returns the logged-in user's profile (excluding password).
 */
router.get('/', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/profile
 * Updates editable profile fields (name, phone, address, bio).
 * Email and role are never editable here.
 */
router.put('/', async (req, res, next) => {
  try {
    const { name, phone, address, bio } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name cannot be empty.' });
    }

    if (phone !== undefined && String(phone).trim() !== '') {
      const phoneCheck = validateIndianPhone(String(phone));
      if (!phoneCheck.valid) {
        return res.status(400).json({ message: phoneCheck.message });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      {
        name: name.trim(),
        phone: phone !== undefined ? String(phone).trim() : '',
        address: address !== undefined ? String(address).trim() : '',
        bio: bio !== undefined ? String(bio).trim() : '',
      },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
