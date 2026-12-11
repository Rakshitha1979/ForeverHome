const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const {
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteCloudinaryImage,
} = require('../utils/cloudinary');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Keep local disk storage for development when Cloudinary is not configured.
const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `pet-${uniqueSuffix}${ext}`);
  },
});

// In production, memory storage lets the backend send the image directly to Cloudinary.
const storage = isCloudinaryConfigured() ? multer.memoryStorage() : diskStorage;

const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
const fileFilter = (_req, file, cb) => {
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, WEBP, GIF) are allowed.'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Preserve the existing 5 MB image limit.
  },
});

const uploadAnimalImage = (req, res, next) => {
  const uploader = upload.single('image');
  uploader(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'Image file size must be 5 MB or less.' });
      }
      return res.status(400).json({ message: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });
};

function discardIncomingImage(file) {
  // Memory-storage files have no filename and need no cleanup before Cloudinary upload.
  if (file?.filename) {
    deleteUploadedFile(`/uploads/${file.filename}`);
  }
}

async function storeAnimalImage(file, options = {}) {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadImageBuffer(file.buffer, {
      filename: file.originalname,
      mimeType: file.mimetype,
      folder: options.folder || 'forever-home/pets',
      publicId: options.publicId || `pet-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`,
    });

    return {
      image: uploaded.secureUrl,
      imagePublicId: uploaded.publicId,
    };
  }

  if (!file.filename) {
    throw new Error('Local image storage did not produce a filename.');
  }

  return {
    image: `/uploads/${file.filename}`,
    imagePublicId: '',
  };
}

function deleteUploadedFile(imagePath) {
  if (!imagePath || typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) console.error('Failed to delete local image file:', err.message);
    });
  }
}

async function deleteAnimalImage(imagePath, imagePublicId = '') {
  if (imagePublicId) {
    try {
      if (!isCloudinaryConfigured()) {
        console.warn('Cloudinary image was not deleted because Cloudinary credentials are not configured.');
        return false;
      }
      return await deleteCloudinaryImage(imagePublicId);
    } catch (error) {
      // Asset cleanup should not undo an already completed database operation.
      console.error('Failed to delete Cloudinary image:', error.message);
      return false;
    }
  }

  deleteUploadedFile(imagePath);
  return true;
}

module.exports = {
  uploadAnimalImage,
  discardIncomingImage,
  storeAnimalImage,
  deleteUploadedFile,
  deleteAnimalImage,
};