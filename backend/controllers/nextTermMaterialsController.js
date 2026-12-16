
const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const {
  uploadDirectory
} = require('../middleware/nextTermMaterialsUpload');

// ==========================================
// GET PUBLIC DOCUMENT INFORMATION
// ==========================================

exports.publicDocument = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT original_name, stored_name, file_size, uploaded_at
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    if (!rows.length || !rows[0].stored_name) {
      return res.json({
        available: false,
        message: 'No next-term materials document is available yet.'
      });
    }

    return res.json({
      available: true,
      document: {
        original_name: rows[0].original_name,
        file_size: rows[0].file_size,
        uploaded_at: rows[0].uploaded_at,
        download_url: '/api/public/next-term-materials/download'
      }
    });
  } catch (error) {
    console.error('Public materials document error:', error);

    return res.status(500).json({
      message: 'Unable to retrieve the materials document.'
    });
  }
};

// ==========================================
// PUBLIC DOCUMENT DOWNLOAD
// ==========================================

exports.downloadDocument = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT stored_name, original_name
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    if (!rows.length || !rows[0].stored_name) {
      return res.status(404).json({
        message: 'No materials document is available.'
      });
    }

    const filename = path.basename(rows[0].stored_name);
    const filePath = path.join(uploadDirectory, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'The materials document could not be found.'
      });
    }

    return res.download(
      filePath,
      rows[0].original_name || 'next-term-materials.pdf'
    );
  } catch (error) {
    console.error('Materials download error:', error);

    return res.status(500).json({
      message: 'Unable to download the materials document.'
    });
  }
};

// ==========================================
// ADMIN / SECRETARY UPLOAD OR REPLACE
// ==========================================

exports.uploadDocument = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: 'Please select a PDF document.'
    });
  }

  const newFilePath = req.file.path;

  try {
    // Verify the actual PDF file signature.
    const fileHandle = await fs.promises.open(newFilePath, 'r');
    let signature;

    try {
      const header = Buffer.alloc(5);
      await fileHandle.read(header, 0, 5, 0);
      signature = header.toString();
    } finally {
      await fileHandle.close();
    }

    if (signature !== '%PDF-') {
      await fs.promises.unlink(newFilePath).catch(() => {});

      return res.status(400).json({
        message: 'The uploaded file is not a valid PDF document.'
      });
    }

    const [existingRows] = await db.query(
      `SELECT stored_name
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    const oldFilename = existingRows[0]?.stored_name;

    await db.query(
      `INSERT INTO next_term_materials
        (id, original_name, stored_name, mime_type, file_size, uploaded_by)
       VALUES (1, ?, ?, 'application/pdf', ?, ?)
       ON DUPLICATE KEY UPDATE
         original_name = VALUES(original_name),
         stored_name = VALUES(stored_name),
         mime_type = VALUES(mime_type),
         file_size = VALUES(file_size),
         uploaded_by = VALUES(uploaded_by),
         uploaded_at = CURRENT_TIMESTAMP`,
      [
        path.basename(req.file.originalname),
        req.file.filename,
        req.file.size,
        req.user?.id || null
      ]
    );

    // Delete the previous document after saving the new one.
    if (oldFilename && oldFilename !== req.file.filename) {
      const oldPath = path.join(
        uploadDirectory,
        path.basename(oldFilename)
      );

      await fs.promises.unlink(oldPath).catch(() => {});
    }

    return res.json({
      message: 'Next-Term Materials Collection document uploaded successfully.',
      document: {
        original_name: path.basename(req.file.originalname),
        file_size: req.file.size
      }
    });
  } catch (error) {
    console.error('Materials upload error:', error);

    await fs.promises.unlink(newFilePath).catch(() => {});

    return res.status(500).json({
      message: 'Unable to upload the materials document.'
    });
  }
};
