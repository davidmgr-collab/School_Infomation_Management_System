
const db = require('../config/db');

// ==========================================
// LIST STUDENT ATTENDANCE
// ==========================================

exports.list = async (req, res, next) => {
  try {
    const {
      term_id,
      attendance_date,
      level_id,
      combination_id
    } = req.query;

    if (!term_id || !attendance_date || !combination_id) {
      return res.status(400).json({
        message: 'term_id, attendance_date and combination_id are required.'
      });
    }

    const [rows] = await db.execute(
      `SELECT
          e.id AS enrollment_id,
          s.id AS student_id,
          s.admission_number,
          s.first_name,
          s.last_name,
          ar.attendance_status,
          ar.remarks
       FROM student_enrollments e
       JOIN students s ON s.id = e.student_id
       LEFT JOIN attendance_sessions ats
         ON ats.term_id = ?
         AND ats.attendance_date = ?
         AND ats.session_name = 'Full day'
       LEFT JOIN attendance_records ar
         ON ar.session_id = ats.id
         AND ar.enrollment_id = e.id
       WHERE e.academic_year_id = (
          SELECT academic_year_id
          FROM terms
          WHERE id = ?
       )
       AND e.combination_id = ?
       AND e.status = 'active'
       AND s.status = 'active'
       ORDER BY s.first_name, s.last_name`,
      [
        term_id,
        attendance_date,
        term_id,
        combination_id
      ]
    );

    return res.json({ data: rows });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// SAVE STUDENT ATTENDANCE
// ==========================================

exports.save = async (req, res, next) => {
  let connection;
  let transactionStarted = false;

  try {
    const {
      term_id,
      attendance_date,
      records
    } = req.body;

    if (
      !term_id ||
      !attendance_date ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return res.status(400).json({
        message: 'Term, date and attendance records are required.'
      });
    }

    for (const record of records) {
      if (
        !record.enrollment_id ||
        !['Present', 'Absent', 'Late', 'Excused'].includes(
          record.attendance_status
        )
      ) {
        return res.status(400).json({
          message: 'Each record must have a valid enrollment and attendance status.'
        });
      }
    }

    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const [session] = await connection.execute(
      `INSERT INTO attendance_sessions
        (term_id, attendance_date, session_name, recorded_by)
       VALUES (?, ?, 'Full day', ?)
       ON DUPLICATE KEY UPDATE
        id = LAST_INSERT_ID(id),
        recorded_by = VALUES(recorded_by)`,
      [
        term_id,
        attendance_date,
        req.user.id
      ]
    );

    const sessionId = session.insertId;

    if (!sessionId) {
      throw new Error('Could not obtain the attendance session ID.');
    }

    for (const record of records) {
      await connection.execute(
        `INSERT INTO attendance_records
          (session_id, enrollment_id, attendance_status, remarks)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          attendance_status = VALUES(attendance_status),
          remarks = VALUES(remarks)`,
        [
          sessionId,
          record.enrollment_id,
          record.attendance_status,
          record.remarks || null
        ]
      );
    }

    await connection.commit();
    transactionStarted = false;

    return res.json({
      message: 'Attendance saved successfully.'
    });

  } catch (error) {
    if (connection && transactionStarted) {
      await connection.rollback();
    }

    next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};
