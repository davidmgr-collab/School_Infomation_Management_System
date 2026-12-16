
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const uploadDirectory = path.join(
  __dirname,
  '..',
  'uploads',
  'parent-agreements'
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = [
  'application/pdf',
  'image/jpeg',
  'image/png'
];

const allowedExtensions = [
  '.pdf',
  '.jpg',
  '.jpeg',
  '.png'
];

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const filename =
      `${crypto.randomUUID()}${extension}`;

    callback(null, filename);
  }
});

const fileFilter = (req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (
    !allowedExtensions.includes(extension) ||
    !allowedMimeTypes.includes(file.mimetype)
  ) {
    return callback(
      new Error('Only PDF, JPG and PNG files are allowed.')
    );
  }

  callback(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1
  }
});

module.exports = upload;
