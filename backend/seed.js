require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Animal = require('./models/Animal');
const Application = require('./models/Application');
const Favorite = require('./models/Favorite');
const Notification = require('./models/Notification');
const Visit = require('./models/Visit');
const { isCloudinaryConfigured, uploadImageBuffer, deleteCloudinaryImage } = require('./utils/cloudinary');

const DEMO_SHELTER_1_EMAIL = 'paws@foreverhome.com';
const DEMO_SHELTER_2_EMAIL = 'sunnytail@foreverhome.com';
const DEMO_APPLICANT_EMAIL = 'ananya@foreverhome.com';
const DEMO_EMAILS = [
  DEMO_SHELTER_1_EMAIL,
  DEMO_SHELTER_2_EMAIL,
  DEMO_APPLICANT_EMAIL,
];

const seedImagesDir = path.join(__dirname, 'seed-images');
const uploadsDir = path.join(__dirname, 'uploads');

/**
 * Stores a bundled sample image in Cloudinary when configured.
 * In local development without Cloudinary, retains the existing local uploads fallback.
 */
async function getSeedImage(sourceFilename) {
  const srcPath = path.join(seedImagesDir, sourceFilename);
  if (!fs.existsSync(srcPath)) {
    console.warn(`Warning: seed image not found: ${srcPath}`);
    return { image: '', imagePublicId: '' };
  }

  if (isCloudinaryConfigured()) {
    const base = path.basename(sourceFilename, path.extname(sourceFilename));
    const uploaded = await uploadImageBuffer(fs.readFileSync(srcPath), {
      filename: sourceFilename,
      mimeType: 'image/jpeg',
      folder: 'forever-home/seed',
      publicId: base,
    });

    return {
      image: uploaded.secureUrl,
      imagePublicId: uploaded.publicId,
    };
  }

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const ext = path.extname(sourceFilename);
  const base = path.basename(sourceFilename, ext);
  const destFilename = `seed-${base}-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const destPath = path.join(uploadsDir, destFilename);
  fs.copyFileSync(srcPath, destPath);
  return { image: `/uploads/${destFilename}`, imagePublicId: '' };
}

/**
 * Removes a stored image during an intentional demo-data reset.
 */
async function removeStoredAnimalImage(animal) {
  if (animal.imagePublicId) {
    if (!isCloudinaryConfigured()) {
      console.warn(`Could not remove Cloudinary asset ${animal.imagePublicId}: credentials are not configured.`);
      return;
    }
    try {
      await deleteCloudinaryImage(animal.imagePublicId);
    } catch (error) {
      console.error(`Failed to delete Cloudinary image ${animal.imagePublicId}:`, error.message);
    }
    return;
  }

  removeUploadedFile(animal.image);
}

/**
 * If demo animals already exist with old local /uploads paths, replace those
 * paths with permanent Cloudinary URLs from the bundled seed-images folder.
 * Existing Cloudinary URLs and externally hosted URLs are left unchanged.
 */
async function ensureDemoAnimalImages(shelterIds) {
  if (!isCloudinaryConfigured()) return 0;

  const seedImageByName = {
    Bruno: 'bruno.jpg',
    Simba: 'simba.jpg',
    Tara: 'tara.jpg',
    Mishti: 'mishti.jpg',
    Coco: 'coco.jpg',
    Rocky: 'rocky.jpg',
  };
  const animals = await Animal.find({
    shelter: { $in: shelterIds },
    name: { $in: Object.keys(seedImageByName) },
  });

  let updated = 0;
  for (const animal of animals) {
    const hasLocalImage = typeof animal.image === 'string' && animal.image.startsWith('/uploads/');
    if (animal.image && !hasLocalImage) continue;

    const imageRecord = await getSeedImage(seedImageByName[animal.name]);
    if (!imageRecord.image) continue;

    animal.image = imageRecord.image;
    animal.imagePublicId = imageRecord.imagePublicId;
    await animal.save();
    updated += 1;
    console.log(`Updated ${animal.name}'s image to permanent Cloudinary storage.`);
  }

  return updated;
}

/**
 * Safely deletes an uploaded image file from backend/uploads if it exists.
 */
function removeUploadedFile(imagePath) {
  if (!imagePath || typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

/**
 * Deletes ONLY demo records (demo shelters, demo applicant, their animals,
 * applications, and uploaded demo images). Never touches admin or real users.
 */
async function resetDemoRecords() {
  // Remove any orphaned seed-* image files in backend/uploads
  if (fs.existsSync(uploadsDir)) {
    for (const file of fs.readdirSync(uploadsDir)) {
      if (file.startsWith('seed-')) {
        removeUploadedFile(`/uploads/${file}`);
      }
    }
  }

  const demoUsers = await User.find({ email: { $in: DEMO_EMAILS } });
  const demoUserIds = demoUsers.map((u) => u._id);

  if (demoUserIds.length === 0) {
    console.log('No existing demo records found to reset.');
    return;
  }

  const demoAnimals = await Animal.find({ shelter: { $in: demoUserIds } });
  const demoAnimalIds = demoAnimals.map((a) => a._id);

  for (const animal of demoAnimals) {
    await removeStoredAnimalImage(animal);
  }

  await Application.deleteMany({
    $or: [{ applicant: { $in: demoUserIds } }, { animal: { $in: demoAnimalIds } }],
  });
  await Favorite.deleteMany({
    $or: [{ user: { $in: demoUserIds } }, { animal: { $in: demoAnimalIds } }],
  });
  await Notification.deleteMany({ user: { $in: demoUserIds } });
  await Visit.deleteMany({
    $or: [
      { applicant: { $in: demoUserIds } },
      { shelter: { $in: demoUserIds } },
      { animal: { $in: demoAnimalIds } },
    ],
  });
  await Animal.deleteMany({ _id: { $in: demoAnimalIds } });
  await User.deleteMany({ _id: { $in: demoUserIds } });

  console.log('Cleared previous demo users, animals, applications, and demo images.');
}

/**
 * Seeds the database with:
 * 1. The Admin account (from .env, never overwritten or deleted on reset)
 * 2. Two Indian sample shelters & one Indian sample applicant
 * 3. Six sample animals with matching photos stored in Cloudinary when configured
 */
const seedDatabase = async () => {
  const isReset = process.argv.includes('--reset');

  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is not defined in .env');
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // 1. Ensure Admin exists (never deleted by --reset)
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@foreverhome.com').toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(adminPassword, salt);
      admin = await User.create({
        name: 'Platform Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        bio: 'Forever Home platform administrator.',
      });
      console.log(`Created admin account: ${adminEmail}`);
    } else {
      console.log(`Admin account already exists: ${adminEmail}`);
    }

    if (isReset) {
      await resetDemoRecords();
    }

    const salt = await bcrypt.genSalt(10);
    const demoPasswordHash = await bcrypt.hash('Demo@123', salt);

    // 2. Demo Shelter 1
    let shelter1 = await User.findOne({ email: DEMO_SHELTER_1_EMAIL });
    if (!shelter1) {
      shelter1 = await User.create({
        name: 'Paws & Claws Sanctuary',
        email: DEMO_SHELTER_1_EMAIL,
        password: demoPasswordHash,
        role: 'shelter',
        phone: '+91 98765 43210',
        address: 'Indiranagar, Bengaluru, Karnataka 560038',
        bio: 'A community-backed rescue in Indiranagar helping Indie dogs, cats, and small pets find loving homes across Karnataka.',
      });
      console.log('Created sample shelter: Paws & Claws Sanctuary');
    }

    // 3. Demo Shelter 2
    let shelter2 = await User.findOne({ email: DEMO_SHELTER_2_EMAIL });
    if (!shelter2) {
      shelter2 = await User.create({
        name: 'Sunny Tail Rescue',
        email: DEMO_SHELTER_2_EMAIL,
        password: demoPasswordHash,
        role: 'shelter',
        phone: '+91 98765 43211',
        address: 'Banjara Hills, Hyderabad, Telangana 500034',
        bio: 'Volunteer-run foster and adoption network in Hyderabad focused on vaccinated, socialized companions.',
      });
      console.log('Created sample shelter: Sunny Tail Rescue');
    }

    // 4. Demo Applicant
    let applicant1 = await User.findOne({ email: DEMO_APPLICANT_EMAIL });
    if (!applicant1) {
      applicant1 = await User.create({
        name: 'Ananya Sharma',
        email: DEMO_APPLICANT_EMAIL,
        password: demoPasswordHash,
        role: 'applicant',
        phone: '+91 98765 43212',
        address: 'Koramangala, Bengaluru, Karnataka 560034',
        bio: 'Work-from-home designer in Bengaluru looking to adopt or foster a gentle companion.',
      });
      console.log('Created sample applicant: Ananya Sharma');
    }

    // 5. Demo Animals (only add if demo shelters have no animals yet)
    const demoAnimalsCount = await Animal.countDocuments({
      shelter: { $in: [shelter1._id, shelter2._id] },
    });

    if (demoAnimalsCount === 0) {
      const seedImages = {
        bruno: await getSeedImage('bruno.jpg'),
        simba: await getSeedImage('simba.jpg'),
        tara: await getSeedImage('tara.jpg'),
        mishti: await getSeedImage('mishti.jpg'),
        coco: await getSeedImage('coco.jpg'),
        rocky: await getSeedImage('rocky.jpg'),
      };

      const sampleAnimals = [
        {
          name: 'Bruno',
          species: 'Dog',
          breed: 'Indian Pariah',
          age: 2,
          gender: 'Male',
          description:
            'Bruno is a bright, affectionate Indie boy who is fully vaccinated and great on leash. He adapts effortlessly to apartment life and loves breezy evening walks after monsoon showers.',
          location: 'Bengaluru, Karnataka',
          image: seedImages.bruno.image,
          imagePublicId: seedImages.bruno.imagePublicId,
          shelter: shelter1._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Fully Vaccinated',
            sterilized: 'Yes',
            dewormed: 'Yes',
            medicalConditions: 'None reported',
            lastVaccinationDate: new Date('2026-08-15'),
            nextVaccinationDate: new Date('2027-08-15'),
          },
          matching: {
            energyLevel: 'Medium',
            suitableHome: 'Apartment',
            beginnerFriendly: 'Yes',
          },
        },
        {
          name: 'Simba',
          species: 'Cat',
          breed: 'Indian Domestic Shorthair',
          age: 1,
          gender: 'Male',
          description:
            'Simba is a playful ginger tabby who loves watching birds from sunny balcony grills. Litter-trained, dewormed, and happiest curling up near you during afternoon chai.',
          location: 'Hyderabad, Telangana',
          image: seedImages.simba.image,
          imagePublicId: seedImages.simba.imagePublicId,
          shelter: shelter2._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Partially Vaccinated',
            sterilized: 'Yes',
            dewormed: 'Yes',
            medicalConditions: '',
            lastVaccinationDate: new Date('2026-10-01'),
            nextVaccinationDate: new Date('2027-01-10'),
          },
          matching: {
            energyLevel: 'Medium',
            suitableHome: 'Apartment',
            beginnerFriendly: 'Yes',
          },
        },
        {
          name: 'Tara',
          species: 'Dog',
          breed: 'Labrador Retriever',
          age: 3,
          gender: 'Female',
          description:
            'Tara is a gentle, people-loving Labrador who gets along wonderfully with children and senior family members. Fully vaccinated, house-trained, and always ready for a game of fetch.',
          location: 'Mysuru, Karnataka',
          image: seedImages.tara.image,
          imagePublicId: seedImages.tara.imagePublicId,
          shelter: shelter1._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Fully Vaccinated',
            sterilized: 'Yes',
            dewormed: 'Yes',
            medicalConditions: 'Mild hip stiffness in winter',
            lastVaccinationDate: new Date('2026-06-20'),
            nextVaccinationDate: new Date('2027-06-20'),
          },
          matching: {
            energyLevel: 'High',
            suitableHome: 'House',
            beginnerFriendly: 'Yes',
          },
        },
        {
          name: 'Mishti',
          species: 'Cat',
          breed: 'Persian',
          age: 2,
          gender: 'Female',
          description:
            'Mishti is a calm, indoor-only Persian cat with a soft cream coat who enjoys quiet afternoons and gentle brushing. Ideal for peaceful apartments in the city.',
          location: 'Chennai, Tamil Nadu',
          image: seedImages.mishti.image,
          imagePublicId: seedImages.mishti.imagePublicId,
          shelter: shelter2._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Fully Vaccinated',
            sterilized: 'Unknown',
            dewormed: 'Yes',
            medicalConditions: 'Needs daily tear-stain wipe',
            lastVaccinationDate: new Date('2026-09-05'),
            nextVaccinationDate: null,
          },
          matching: {
            energyLevel: 'Low',
            suitableHome: 'Apartment',
            beginnerFriendly: 'No',
          },
        },
        {
          name: 'Coco',
          species: 'Other',
          breed: 'Holland Lop Rabbit',
          age: 1,
          gender: 'Female',
          description:
            'Coco is a sweet, litter-trained Holland Lop bunny who adores fresh coriander, leafy greens, and quiet playpen time. Great for gentle, attentive first-time rabbit parents.',
          location: 'Pune, Maharashtra',
          image: seedImages.coco.image,
          imagePublicId: seedImages.coco.imagePublicId,
          shelter: shelter1._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Unknown',
            sterilized: 'Unknown',
            dewormed: 'Unknown',
            medicalConditions: '',
            lastVaccinationDate: null,
            nextVaccinationDate: null,
          },
          matching: {
            energyLevel: 'Low',
            suitableHome: 'Any',
            beginnerFriendly: 'Yes',
          },
        },
        {
          name: 'Rocky',
          species: 'Dog',
          breed: 'Beagle',
          age: 4,
          gender: 'Male',
          description:
            'Rocky is a cheerful, curious Beagle who is vaccinated, microchipped, and loves morning park rounds. He is apartment-friendly and responds eagerly to treat-based training.',
          location: 'Hyderabad, Telangana',
          image: seedImages.rocky.image,
          imagePublicId: seedImages.rocky.imagePublicId,
          shelter: shelter2._id,
          status: 'Available',
          health: {
            vaccinationStatus: 'Fully Vaccinated',
            sterilized: 'Yes',
            dewormed: 'Yes',
            medicalConditions: 'None reported',
            lastVaccinationDate: new Date('2026-07-12'),
            nextVaccinationDate: new Date('2027-07-12'),
          },
          matching: {
            energyLevel: 'High',
            suitableHome: 'Any',
            beginnerFriendly: 'No',
          },
        },
      ];

      await Animal.insertMany(sampleAnimals);
      console.log(`Seeded ${sampleAnimals.length} sample Indian animals with photos.`);
    } else {
      const updatedImages = await ensureDemoAnimalImages([shelter1._id, shelter2._id]);
      console.log(`Skipped animal creation (${demoAnimalsCount} demo animals already exist).`);
      if (updatedImages > 0) {
        console.log(`Migrated ${updatedImages} existing demo animal image(s) to Cloudinary.`);
      }
    }

    console.log('Database seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exit(1);
  }
};

seedDatabase();