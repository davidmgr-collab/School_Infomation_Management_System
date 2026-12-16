
const db = require('../config/db');
const bcrypt = require('bcryptjs');

const ALLOWED_ROLES = [
  'admin',
  'animation',
  'secretary',
  'finance'
];

exports.list = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `SELECT
          u.id,
          u.full_name,
          u.username,
          u.email,
          u.status,
          r.role_name AS role
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       ORDER BY u.id DESC`
    );

    res.json({ data: rows });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const full_name = String(req.body.full_name || '').trim();
    const username = String(req.body.username || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = String(req.body.role || '').trim().toLowerCase();

    // Required fields
    if (!full_name || !username || !password || !role) {
      return res.status(400).json({
        message: 'Full name, username, password and role are required.'
      });
    }

    // Length validation
    if (full_name.length > 120) {
      return res.status(400).json({
        message: 'Full name must not exceed 120 characters.'
      });
    }

    if (username.length < 3 || username.length > 60) {
      return res.status(400).json({
        message: 'Username must contain between 3 and 60 characters.'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.'
      });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: 'Enter a valid email address.'
      });
    }

    if (email.length > 150) {
      return res.status(400).json({
        message: 'Email must not exceed 150 characters.'
      });
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        message: 'Please select a valid user role.'
      });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await db.execute(
      `INSERT INTO users
        (full_name, username, email, password, role_id)
       SELECT ?, ?, ?, ?, id
       FROM roles
       WHERE role_name = ?`,
      [
        full_name,
        username,
        email || null,
        hash,
        role
      ]
    );

    if (!result.affectedRows) {
      return res.status(400).json({
        message: 'Selected role does not exist in the database.'
      });
    }

    return res.status(201).json({
      message: 'User created successfully.',
      id: result.insertId
    });

  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Username or email already exists.'
      });
    }

    next(error);
  }
};

exports.setStatus = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);
    const { status } = req.body;

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({
        message: 'Invalid user ID.'
      });
    }

    if (!['active', 'inactive'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid account status.'
      });
    }

    if (userId === Number(req.user.id)) {
      return res.status(400).json({
        message: 'You cannot change your own account status.'
      });
    }

    const [result] = await db.execute(
      'UPDATE users SET status = ? WHERE id = ?',
      [status, userId]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: 'User not found.'
      });
    }

    res.json({
      message: 'User status updated successfully.'
    });

  } catch (error) {
    next(error);
  }
};
