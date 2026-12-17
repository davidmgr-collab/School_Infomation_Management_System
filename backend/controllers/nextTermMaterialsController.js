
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
      `SELECT
        original_name,
        file_size,
        uploaded_at
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    if (!rows.length) {
      return res.json({
        available: false,
        document: null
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
    console.error('Public document error:', error);

    return res.status(500).json({
      message: 'Unable to load the materials document.'
    });
  }
};

// ==========================================
// DOWNLOAD DOCUMENT
// ==========================================

exports.downloadDocument = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT stored_name, original_name
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    if (!rows.length) {
      return res.status(404).json({
        message: 'No materials document is currently available.'
      });
    }

    const storedName = path.basename(rows[0].stored_name);

    const filePath = path.join(
      uploadDirectory,
      storedName
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'The materials document could not be found on the server.'
      });
    }

    return res.download(
      filePath,
      rows[0].original_name
    );
  } catch (error) {
    console.error('Download document error:', error);

    return res.status(500).json({
      message: 'Unable to download the materials document.'
    });
  }
};

// ==========================================
// UPLOAD OR REPLACE DOCUMENT
// ==========================================

exports.uploadDocument = async (req, res) => {
  let newFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: 'Please select a PDF document.'
      });
    }

    newFilePath = req.file.path;

    // Verify PDF file signature.
    const fileBuffer = fs.readFileSync(newFilePath);
    const signature = fileBuffer.subarray(0, 5).toString();

    if (signature !== '%PDF-') {
      fs.unlinkSync(newFilePath);
      return res.status(400).json({
        message: 'The selected file is not a valid PDF.'
      });
    }

    const [existingRows] = await db.query(
      `SELECT stored_name
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    const oldStoredName = existingRows.length
      ? existingRows[0].stored_name
      : null;

    await db.query(
      `INSERT INTO next_term_materials
        (id, original_name, stored_name, file_size, uploaded_at)
       VALUES (1, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
        original_name = VALUES(original_name),
        stored_name = VALUES(stored_name),
        file_size = VALUES(file_size),
        uploaded_at = NOW()`,
      [
        req.file.originalname,
        req.file.filename,
        req.file.size
      ]
    );

    // Remove the previous physical document after successful DB update.
    if (oldStoredName && oldStoredName !== req.file.filename) {
      const oldFilePath = path.join(
        uploadDirectory,
        path.basename(oldStoredName)
      );

      if (fs.existsSync(oldFilePath)) {
        fs.unlinkSync(oldFilePath);
      }
    }

    return res.status(200).json({
      message: 'Materials document uploaded successfully.',
      document: {
        original_name: req.file.originalname,
        file_size: req.file.size
      }
    });
  } catch (error) {
    console.error('Upload document error:', error);

    // Clean up the newly uploaded file if saving failed.
    if (newFilePath && fs.existsSync(newFilePath)) {
      try {
        fs.unlinkSync(newFilePath);
      } catch (cleanupError) {
        console.error('Upload cleanup error:', cleanupError);
      }
    }

    return res.status(500).json({
      message: 'Unable to upload the materials document.'
    });
  }
};

// ==========================================
// REMOVE DOCUMENT
// ==========================================

exports.removeDocument = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT stored_name
       FROM next_term_materials
       WHERE id = 1
       LIMIT 1`
    );

    if (!rows.length) {
      return res.status(404).json({
        message: 'There is no materials document to remove.'
      });
    }

    const storedName = rows[0].stored_name;

    // Remove the database record.
    await db.query(
      `DELETE FROM next_term_materials
       WHERE id = 1`
    );

    // Remove the physical file if it still exists.
    if (storedName) {
      const filePath = path.join(
        uploadDirectory,
        path.basename(storedName)
      );

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    return res.status(200).json({
      message: 'Materials document removed successfully.'
    });
  } catch (error) {
    console.error('Remove document error:', error);

    return res.status(500).json({
      message: 'Unable to remove the materials document.'
    });
  }
};
