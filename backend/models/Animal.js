const mongoose = require('mongoose');

const animalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Animal name is required'],
      trim: true,
    },
    species: {
      type: String,
      enum: ['Dog', 'Cat', 'Other'],
      required: [true, 'Species is required'],
    },
    breed: {
      type: String,
      default: 'Unknown',
      trim: true,
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female'],
      required: [true, 'Gender is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    image: {
      type: String,
      default: '',
    },
    imagePublicId: {
      type: String,
      default: '',
    },
    shelter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Available', 'Adopted', 'Fostered'],
      default: 'Available',
    },
    health: {
      vaccinationStatus: {
        type: String,
        enum: ['Fully Vaccinated', 'Partially Vaccinated', 'Not Vaccinated', 'Unknown'],
        default: 'Unknown',
      },
      sterilized: {
        type: String,
        enum: ['Yes', 'No', 'Unknown'],
        default: 'Unknown',
      },
      dewormed: {
        type: String,
        enum: ['Yes', 'No', 'Unknown'],
        default: 'Unknown',
      },
      medicalConditions: {
        type: String,
        default: '',
        trim: true,
      },
      lastVaccinationDate: {
        type: Date,
        default: null,
      },
      nextVaccinationDate: {
        type: Date,
        default: null,
      },
    },
    matching: {
      energyLevel: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Unknown'],
        default: 'Unknown',
      },
      suitableHome: {
        type: String,
        enum: ['Apartment', 'House', 'Any', 'Unknown'],
        default: 'Unknown',
      },
      beginnerFriendly: {
        type: String,
        enum: ['Yes', 'No', 'Unknown'],
        default: 'Unknown',
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Animal', animalSchema);