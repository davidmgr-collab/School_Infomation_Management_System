
const db = require('../config/db');

// ==========================================
// IMPORT APPROVED AGREEMENTS
// ==========================================

exports.importApproved = async (req, res) => {
  let connection;

  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Import approved agreements only.
    // INSERT IGNORE + UNIQUE agreement_id prevents duplicates.
    // Existing actual payment amounts are never overwritten.
    const [result] = await connection.query(
      `INSERT IGNORE INTO parent_payment_commitments (
         agreement_id,
         actual_received_amount,
         actual_payment_date
       )
       SELECT
         a.id,
         0.00,
         NULL
       FROM parent_payment_agreements a
       WHERE a.status = 'approved'`
    );

    await connection.commit();

    return res.json({
      message: 'Approved agreements imported successfully.',
      imported_count: result.affectedRows,
      note: 'Existing commitments and actual payment records were preserved.'
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Commitment import rollback:', rollbackError);
      }
    }

    console.error('Import approved agreements error:', error);

    return res.status(500).json({
      message: 'Unable to import approved agreements.'
    });

  } finally {
    if (connection) connection.release();
  }
};

// ==========================================
// LIST FINANCE PAYMENT COMMITMENTS
// ==========================================

exports.listCommitments = async (req, res) => {
  try {
    const academicYearId = req.query.academic_year_id
      ? Number(req.query.academic_year_id)
      : null;

    const termId = req.query.term_id
      ? Number(req.query.term_id)
      : null;

    const category = String(req.query.payment_category || '').trim();

    const conditions = [];
    const params = [];

    if (academicYearId !== null) {
      if (!Number.isInteger(academicYearId) || academicYearId < 1) {
        return res.status(400).json({
          message: 'Invalid academic year.'
        });
      }

      conditions.push('a.academic_year_id = ?');
      params.push(academicYearId);
    }

    if (termId !== null) {
      if (!Number.isInteger(termId) || termId < 1) {
        return res.status(400).json({
          message: 'Invalid term.'
        });
      }

      conditions.push('a.term_id = ?');
      params.push(termId);
    }

    if (category) {
      const allowedCategories = [
        'mines',
        'tickets',
        'trips',
        'materials',
        'other'
      ];

      if (!allowedCategories.includes(category)) {
        return res.status(400).json({
          message: 'Invalid payment category.'
        });
      }

      conditions.push('a.payment_category = ?');
      params.push(category);
    }

    const whereSQL = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    // Correlated subqueries avoid ONLY_FULL_GROUP_BY errors in TiDB.
    const [commitments] = await db.query(
      `SELECT
          pc.id AS commitment_id,
          pc.agreement_id,
          pc.actual_received_amount,
          pc.actual_payment_date,
          pc.created_at AS imported_at,
          pc.updated_at,

          a.academic_year_id,
          a.term_id,
          a.parent_phone,
          a.promised_payment_date,
          a.payment_category,
          a.status AS agreement_status,
          a.review_note,

          ay.year_name,
          t.term_name,

          (
            SELECT COUNT(*)
            FROM parent_payment_agreement_students aps
            WHERE aps.agreement_id = a.id
          ) AS student_count,

          (
            SELECT GROUP_CONCAT(
              DISTINCT CONCAT(s.first_name, ' ', s.last_name)
              ORDER BY s.first_name, s.last_name
              SEPARATOR ', '
            )
            FROM parent_payment_agreement_students aps
            INNER JOIN student_enrollments e
              ON e.id = aps.enrollment_id
            INNER JOIN students s
              ON s.id = e.student_id
            WHERE aps.agreement_id = a.id
          ) AS student_names,

          (
            SELECT GROUP_CONCAT(
              DISTINCT s.admission_number
              ORDER BY s.admission_number
              SEPARATOR ', '
            )
            FROM parent_payment_agreement_students aps
            INNER JOIN student_enrollments e
              ON e.id = aps.enrollment_id
            INNER JOIN students s
              ON s.id = e.student_id
            WHERE aps.agreement_id = a.id
          ) AS admission_numbers

       FROM parent_payment_commitments pc

       INNER JOIN parent_payment_agreements a
         ON a.id = pc.agreement_id

       LEFT JOIN academic_years ay
         ON ay.id = a.academic_year_id

       LEFT JOIN terms t
         ON t.id = a.term_id

       ${whereSQL}

       ORDER BY
         a.promised_payment_date ASC,
         pc.created_at DESC`,
      params
    );

    return res.json({
      message: 'Payment commitments retrieved successfully.',
      commitments
    });

  } catch (error) {
    console.error('List commitments error:', error);

    return res.status(500).json({
      message: 'Unable to retrieve payment commitments.'
    });
  }
};

// ==========================================
// UPDATE ACTUAL PAYMENT INFORMATION
// ==========================================

exports.updatePayment = async (req, res) => {
  let connection;

  try {
    const commitmentId = Number(req.params.id);

    const amount = Number(req.body.actual_received_amount);

    const paymentDate = req.body.actual_payment_date
      ? String(req.body.actual_payment_date).trim()
      : null;

    if (
      !Number.isInteger(commitmentId) ||
      commitmentId < 1
    ) {
      return res.status(400).json({
        message: 'Invalid commitment ID.'
      });
    }

    if (
      !Number.isFinite(amount) ||
      amount < 0 ||
      amount > 9999999999.99
    ) {
      return res.status(400).json({
        message: 'Enter a valid actual received amount.'
      });
    }

    if (paymentDate !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
        return res.status(400).json({
          message: 'Enter a valid payment date in YYYY-MM-DD format.'
        });
      }

      const parsedDate = new Date(`${paymentDate}T00:00:00`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== paymentDate
      ) {
        return res.status(400).json({
          message: 'The payment date is invalid.'
        });
      }
    }

    if (amount === 0 && paymentDate !== null) {
      return res.status(400).json({
        message: 'A payment date cannot be recorded when the received amount is zero.'
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
          pc.id,
          a.status
       FROM parent_payment_commitments pc
       INNER JOIN parent_payment_agreements a
         ON a.id = pc.agreement_id
       WHERE pc.id = ?
       LIMIT 1
       FOR UPDATE`,
      [commitmentId]
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Payment commitment not found.'
      });
    }

    if (rows[0].status !== 'approved') {
      await connection.rollback();

      return res.status(409).json({
        message: 'Only approved agreements can have payment records.'
      });
    }

    await connection.query(
      `UPDATE parent_payment_commitments
       SET
         actual_received_amount = ?,
         actual_payment_date = ?
       WHERE id = ?`,
      [
        amount.toFixed(2),
        paymentDate,
        commitmentId
      ]
    );

    await connection.commit();

    return res.json({
      message: 'Actual payment information updated successfully.',
      payment: {
        commitment_id: commitmentId,
        actual_received_amount: amount.toFixed(2),
        actual_payment_date: paymentDate
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Payment update rollback:', rollbackError);
      }
    }

    console.error('Update actual payment error:', error);

    return res.status(500).json({
      message: 'Unable to update actual payment information.'
    });

  } finally {
    if (connection) connection.release();
  }
};
