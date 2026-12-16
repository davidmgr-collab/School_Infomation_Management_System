
const db = require('../config/db');

// ==========================================
// HELPERS
// ==========================================

const clean = (value) => String(value || '').trim();

const validAudiences = ['parents', 'students', 'both'];
const validStatuses = ['draft', 'published', 'archived'];

const getUserId = (req) =>
  req.user?.id || req.user?.user_id || null;

const isValidDate = (value) => {
  if (!value) return true;

  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) &&
    new Date(`${value}T00:00:00Z`)
      .toISOString()
      .slice(0, 10) === value;
};

// ==========================================
// PUBLIC ANNOUNCEMENTS
// Parents see published announcements only.
// ==========================================

exports.publicList = async (req, res) => {
  try {
    const [announcements] = await db.execute(
      `SELECT
          id,
          title,
          content,
          audience,
          published_at,
          expires_at,
          created_at
       FROM announcements
       WHERE status = 'published'
         AND audience IN ('parents', 'both')
         AND (published_at IS NULL OR published_at <= NOW())
         AND (expires_at IS NULL OR expires_at >= CURDATE())
       ORDER BY COALESCE(published_at, created_at) DESC`
    );

    res.json({
      success: true,
      data: announcements
    });
  } catch (error) {
    console.error('Public announcements error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to load announcements.'
    });
  }
};

// ==========================================
// ADMIN AND SECRETARY: LIST ANNOUNCEMENTS
// ==========================================

exports.list = async (req, res) => {
  try {
    const [announcements] = await db.execute(
      `SELECT
          a.*,
          creator.username AS creator_name,
          editor.username AS editor_name
       FROM announcements a
       LEFT JOIN users creator ON creator.id = a.created_by
       LEFT JOIN users editor ON editor.id = a.updated_by
       ORDER BY a.created_at DESC`
    );

    res.json({
      success: true,
      data: announcements
    });
  } catch (error) {
    console.error('List announcements error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to load announcements.'
    });
  }
};

// ==========================================
// CREATE ANNOUNCEMENT
// ==========================================

exports.create = async (req, res) => {
  try {
    const title = clean(req.body.title);
    const content = clean(req.body.content);
    const audience = clean(req.body.audience || 'both');
    const status = clean(req.body.status || 'draft');
    const expiresAt = req.body.expires_at || null;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and announcement content are required.'
      });
    }

    if (title.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Title cannot exceed 200 characters.'
      });
    }

    if (!validAudiences.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid announcement audience.'
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid announcement status.'
      });
    }

    if (!isValidDate(expiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid expiry date.'
      });
    }

    const userId = getUserId(req);

    const publishedAt =
      status === 'published' ? new Date() : null;

    const [result] = await db.execute(
      `INSERT INTO announcements (
          title,
          content,
          audience,
          status,
          published_at,
          expires_at,
          created_by,
          updated_by
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        content,
        audience,
        status,
        publishedAt,
        expiresAt,
        userId,
        userId
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Announcement created successfully.',
      data: {
        id: result.insertId
      }
    });
  } catch (error) {
    console.error('Create announcement error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to create announcement.'
    });
  }
};

// ==========================================
// UPDATE ANNOUNCEMENT
// ==========================================

exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid announcement ID.'
      });
    }

    const title = clean(req.body.title);
    const content = clean(req.body.content);
    const audience = clean(req.body.audience);
    const status = clean(req.body.status);
    const expiresAt = req.body.expires_at || null;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required.'
      });
    }

    if (title.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Title cannot exceed 200 characters.'
      });
    }

    if (!validAudiences.includes(audience)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid audience.'
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status.'
      });
    }

    if (!isValidDate(expiresAt)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid expiry date.'
      });
    }

    const userId = getUserId(req);

    const [result] = await db.execute(
      `UPDATE announcements
       SET title = ?,
           content = ?,
           audience = ?,
           status = ?,
           published_at = CASE
             WHEN ? = 'published'
               THEN COALESCE(published_at, NOW())
             ELSE published_at
           END,
           expires_at = ?,
           updated_by = ?
       WHERE id = ?`,
      [
        title,
        content,
        audience,
        status,
        status,
        expiresAt,
        userId,
        id
      ]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found.'
      });
    }

    res.json({
      success: true,
      message: 'Announcement updated successfully.'
    });
  } catch (error) {
    console.error('Update announcement error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to update announcement.'
    });
  }
};

// ==========================================
// ARCHIVE / CHANGE STATUS
// ==========================================

exports.updateStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = clean(req.body.status);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid announcement ID.'
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid announcement status.'
      });
    }

    const userId = getUserId(req);

    const [result] = await db.execute(
      `UPDATE announcements
       SET status = ?,
           published_at = CASE
             WHEN ? = 'published'
               THEN COALESCE(published_at, NOW())
             ELSE published_at
           END,
           updated_by = ?
       WHERE id = ?`,
      [status, status, userId, id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        success: false,
        message: 'Announcement not found.'
      });
    }

    res.json({
      success: true,
      message: `Announcement ${status} successfully.`
    });
  } catch (error) {
    console.error('Announcement status error:', error);

    res.status(500).json({
      success: false,
      message: 'Failed to update announcement status.'
    });
  }
};
