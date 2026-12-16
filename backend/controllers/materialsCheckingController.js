
const db = require('../config/db');

const {
  TICKET_PRICES,
  TERM_MATERIALS,
  MATERIAL_PRICES,
  MINES_REQUIRED_AMOUNT,
  TERM_TOTALS,
  getSuggestedTicketLocation
} = require('../config/materialConfig');

const VALID_STATUS = ['OK', 'NYC'];

// ==========================================
// ANIMATION: LOAD MATERIALS CHECKING
// ==========================================

exports.list = async (req, res, next) => {
  try {
    const {
      term_id,
      checking_date,
      combination_id
    } = req.query;

    if (!term_id || !checking_date || !combination_id) {
      return res.status(400).json({
        message: 'Term, checking date and combination are required.'
      });
    }

    const [termRows] = await db.execute(
      `SELECT id, academic_year_id, term_number
       FROM terms
       WHERE id = ?`,
      [term_id]
    );

    if (!termRows.length) {
      return res.status(404).json({
        message: 'Selected term was not found.'
      });
    }

    const term = termRows[0];
    const termNumber = Number(term.term_number);
    const materials = TERM_MATERIALS[termNumber] || [];

    if (!materials.length) {
      return res.status(400).json({
        message: 'No materials are configured for this term.'
      });
    }

    const [rows] = await db.execute(
      `SELECT
          e.id AS enrollment_id,
          s.id AS student_id,
          s.admission_number,
          s.first_name,
          s.last_name,
          s.province,
          s.district,

          mcs.id AS check_id,
          mcs.checked_at,
          checker.full_name AS checked_by_name,

          mci.material_key,
          mci.material_status,
          mci.paid_amount,

          st.location AS ticket_location,
          st.amount AS ticket_amount

       FROM student_enrollments e

       INNER JOIN students s
          ON s.id = e.student_id

       LEFT JOIN student_material_check_sessions mcs
          ON mcs.enrollment_id = e.id
          AND mcs.term_id = ?
          AND mcs.checking_date = ?

       LEFT JOIN student_material_check_items mci
          ON mci.check_session_id = mcs.id

       LEFT JOIN users checker
          ON checker.id = mcs.checked_by

       LEFT JOIN student_tickets st
          ON st.enrollment_id = e.id
          AND st.term_id = ?

       WHERE e.academic_year_id = ?
         AND e.combination_id = ?
         AND e.status = 'active'
         AND s.status = 'active'

       ORDER BY s.first_name ASC, s.last_name ASC`,
      [
        term_id,
        checking_date,
        term_id,
        term.academic_year_id,
        combination_id
      ]
    );

    const studentsMap = new Map();

    for (const row of rows) {
      if (!studentsMap.has(row.enrollment_id)) {
        const suggestedLocation = getSuggestedTicketLocation(
          row.province,
          row.district
        );

        studentsMap.set(row.enrollment_id, {
          enrollment_id: row.enrollment_id,
          student_id: row.student_id,
          admission_number: row.admission_number,
          first_name: row.first_name,
          last_name: row.last_name,

          // Student home location.
          province: row.province || '',
          district: row.district || '',

          // Automatically suggested ticket destination.
          suggested_ticket_location: suggestedLocation,
          suggested_ticket_amount: Number(
            TICKET_PRICES[suggestedLocation] ?? 0
          ),

          // Preserve previously saved ticket information.
          ticket_location: row.ticket_location || '',
          ticket_amount:
            row.ticket_amount === null
              ? null
              : Number(row.ticket_amount),

          check_id: row.check_id,
          items: {},
          paid_amounts: {},
          checked_at: row.checked_at,
          checked_by_name: row.checked_by_name
        });
      }

      const student = studentsMap.get(row.enrollment_id);

      if (row.material_key) {
        student.items[row.material_key] = row.material_status;

        if (row.material_key === 'enter_mines') {
          student.paid_amounts.enter_mines =
            row.paid_amount === null
              ? ''
              : Number(row.paid_amount);
        }
      }
    }

    return res.json({
      data: Array.from(studentsMap.values()),
      term_number: termNumber,
      materials,
      material_prices: MATERIAL_PRICES[termNumber] || {},
      total_material_amount: Number(
        TERM_TOTALS[termNumber] || 0
      ),
      mines_required_amount: MINES_REQUIRED_AMOUNT,
      ticket_prices: TICKET_PRICES
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// FINANCE: MINES PAYMENTS
// READ-ONLY
// ==========================================

exports.financeMines = async (req, res, next) => {
  try {
    const {
      academic_year_id,
      term_id,
      search
    } = req.query;

    if (
      academic_year_id &&
      (!Number.isInteger(Number(academic_year_id)) ||
        Number(academic_year_id) <= 0)
    ) {
      return res.status(400).json({
        message: 'Invalid academic year selected.'
      });
    }

    if (
      term_id &&
      (!Number.isInteger(Number(term_id)) ||
        Number(term_id) <= 0)
    ) {
      return res.status(400).json({
        message: 'Invalid term selected.'
      });
    }

    const conditions = [];
    const values = [];

    if (academic_year_id) {
      conditions.push('t.academic_year_id = ?');
      values.push(Number(academic_year_id));
    }

    if (term_id) {
      conditions.push('t.id = ?');
      values.push(Number(term_id));
    }

    if (search && String(search).trim()) {
      const searchValue = `%${String(search).trim()}%`;

      conditions.push(`(
        s.admission_number LIKE ?
        OR s.first_name LIKE ?
        OR s.last_name LIKE ?
      )`);

      values.push(
        searchValue,
        searchValue,
        searchValue
      );
    }

    const whereClause = conditions.length
      ? `AND ${conditions.join(' AND ')}`
      : '';

    const [rows] = await db.execute(
      `SELECT
          mci.id AS payment_record_id,
          e.id AS enrollment_id,
          s.id AS student_id,
          s.admission_number,
          s.first_name,
          s.last_name,
          t.id AS term_id,
          t.academic_year_id,
          t.term_number,
          mcs.checking_date,
          mcs.checked_at,
          mci.paid_amount,
          mci.material_status

       FROM student_material_check_items mci

       INNER JOIN student_material_check_sessions mcs
          ON mcs.id = mci.check_session_id

       INNER JOIN student_enrollments e
          ON e.id = mcs.enrollment_id

       INNER JOIN students s
          ON s.id = e.student_id

       INNER JOIN terms t
          ON t.id = mcs.term_id

       WHERE mci.material_key = 'enter_mines'

         ${whereClause}

         AND NOT EXISTS (
           SELECT 1
           FROM student_material_check_sessions newer_session

           INNER JOIN student_material_check_items newer_item
              ON newer_item.check_session_id = newer_session.id
              AND newer_item.material_key = 'enter_mines'

           WHERE newer_session.enrollment_id = mcs.enrollment_id
             AND newer_session.term_id = mcs.term_id
             AND (
               newer_session.checking_date > mcs.checking_date
               OR (
                 newer_session.checking_date = mcs.checking_date
                 AND newer_session.id > mcs.id
               )
             )
         )

       ORDER BY s.first_name ASC, s.last_name ASC`,
      values
    );

    const payments = rows.map((row) => {
      const paidAmount = Number(row.paid_amount || 0);

      const balance = Math.max(
        MINES_REQUIRED_AMOUNT - paidAmount,
        0
      );

      let progressStatus = 'red';

      if (paidAmount >= 85000) {
        progressStatus = 'green';
      } else if (paidAmount >= 55000) {
        progressStatus = 'yellow';
      }

      return {
        payment_record_id: row.payment_record_id,
        enrollment_id: row.enrollment_id,
        student_id: row.student_id,
        admission_number: row.admission_number,
        first_name: row.first_name,
        last_name: row.last_name,
        full_name: `${row.first_name} ${row.last_name}`,
        academic_year_id: row.academic_year_id,
        term_id: row.term_id,
        term_number: Number(row.term_number),
        checking_date: row.checking_date,
        checked_at: row.checked_at,
        paid_amount: paidAmount,
        required_amount: MINES_REQUIRED_AMOUNT,
        balance,
        material_status: row.material_status,
        progress_percentage: Math.min(
          (paidAmount / MINES_REQUIRED_AMOUNT) * 100,
          100
        ),
        progress_status: progressStatus
      };
    });

    const summary = payments.reduce(
      (result, payment) => {
        result.student_count++;
        result.total_paid += payment.paid_amount;
        result.total_balance += payment.balance;

        if (payment.material_status === 'OK') {
          result.completed++;
        } else {
          result.not_completed++;
        }

        return result;
      },
      {
        student_count: 0,
        completed: 0,
        not_completed: 0,
        total_paid: 0,
        total_balance: 0
      }
    );

    return res.json({
      data: payments,
      summary,
      mines_required_amount: MINES_REQUIRED_AMOUNT
    });

  } catch (error) {
    console.error('Finance Mines error:', error);
    next(error);
  }
};

// ==========================================
// ANIMATION: SAVE MATERIALS CHECKING
// ==========================================

exports.save = async (req, res, next) => {
  let connection;

  try {
    const {
      term_id,
      checking_date,
      combination_id,
      records
    } = req.body;

    if (
      !term_id ||
      !checking_date ||
      !combination_id ||
      !Array.isArray(records) ||
      records.length === 0
    ) {
      return res.status(400).json({
        message: 'Term, date, combination and records are required.'
      });
    }

    const [termRows] = await db.execute(
      `SELECT id, academic_year_id, term_number
       FROM terms
       WHERE id = ?`,
      [term_id]
    );

    if (!termRows.length) {
      return res.status(404).json({
        message: 'Selected term was not found.'
      });
    }

    const term = termRows[0];
    const termNumber = Number(term.term_number);
    const allowedMaterials = TERM_MATERIALS[termNumber];

    if (!allowedMaterials) {
      return res.status(400).json({
        message: 'No material requirements are configured for this term.'
      });
    }

    const enrollmentIds = new Set();

    for (const record of records) {
      if (
        !record.enrollment_id ||
        !record.items ||
        typeof record.items !== 'object'
      ) {
        return res.status(400).json({
          message: 'Each record must include enrollment_id and items.'
        });
      }

      if (enrollmentIds.has(String(record.enrollment_id))) {
        return res.status(400).json({
          message: 'Duplicate enrollment records are not allowed.'
        });
      }

      enrollmentIds.add(String(record.enrollment_id));

      const rawAmount =
        record.paid_amounts?.enter_mines ?? 0;

      const amount = Number(rawAmount);

      if (
        rawAmount === null ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > 9999999999.99
      ) {
        return res.status(400).json({
          message: 'ENTER MINES payment must be a valid non-negative amount.'
        });
      }

      const ticketLocation = record.ticket_location || '';

      if (
        ticketLocation !== '' &&
        !Object.prototype.hasOwnProperty.call(
          TICKET_PRICES,
          ticketLocation
        )
      ) {
        return res.status(400).json({
          message: 'Invalid ticket location selected.'
        });
      }

      for (const key of allowedMaterials) {
        if (key === 'enter_mines') continue;

        if (!VALID_STATUS.includes(record.items[key])) {
          return res.status(400).json({
            message: `Invalid status for ${key}. Use OK or NYC.`
          });
        }
      }
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    for (const record of records) {
      const [enrollments] = await connection.execute(
        `SELECT id
         FROM student_enrollments
         WHERE id = ?
           AND academic_year_id = ?
           AND combination_id = ?
           AND status = 'active'`,
        [
          record.enrollment_id,
          term.academic_year_id,
          combination_id
        ]
      );

      if (!enrollments.length) {
        throw new Error(
          `Enrollment ${record.enrollment_id} does not belong to the selected combination.`
        );
      }

      const amount = Number(
        record.paid_amounts?.enter_mines ?? 0
      );

      const minesStatus =
        amount >= MINES_REQUIRED_AMOUNT ? 'OK' : 'NYC';

      await connection.execute(
        `INSERT INTO student_material_check_sessions
          (term_id, checking_date, enrollment_id, checked_by)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           checked_by = VALUES(checked_by),
           checked_at = CURRENT_TIMESTAMP`,
        [
          term_id,
          checking_date,
          record.enrollment_id,
          req.user.id
        ]
      );

      const [sessions] = await connection.execute(
        `SELECT id
         FROM student_material_check_sessions
         WHERE term_id = ?
           AND checking_date = ?
           AND enrollment_id = ?`,
        [
          term_id,
          checking_date,
          record.enrollment_id
        ]
      );

      if (!sessions.length) {
        throw new Error('Unable to retrieve the checking session.');
      }

      const sessionId = sessions[0].id;

      for (const key of allowedMaterials) {
        const status =
          key === 'enter_mines'
            ? minesStatus
            : record.items[key];

        const paidAmount =
          key === 'enter_mines' ? amount : null;

        await connection.execute(
          `INSERT INTO student_material_check_items
            (
              check_session_id,
              material_key,
              material_status,
              paid_amount
            )
           VALUES (?, ?, ?, ?)

           ON DUPLICATE KEY UPDATE
             material_status = VALUES(material_status),
             paid_amount = VALUES(paid_amount)`,
          [
            sessionId,
            key,
            status,
            paidAmount
          ]
        );
      }

      const ticketLocation = record.ticket_location || '';

      if (ticketLocation) {
        const ticketAmount = TICKET_PRICES[ticketLocation];

        await connection.execute(
          `INSERT INTO student_tickets
            (enrollment_id, term_id, location, amount)
           VALUES (?, ?, ?, ?)

           ON DUPLICATE KEY UPDATE
             location = VALUES(location),
             amount = VALUES(amount),
             updated_at = CURRENT_TIMESTAMP`,
          [
            record.enrollment_id,
            term_id,
            ticketLocation,
            ticketAmount
          ]
        );
      } else {
        await connection.execute(
          `DELETE FROM student_tickets
           WHERE enrollment_id = ?
             AND term_id = ?`,
          [
            record.enrollment_id,
            term_id
          ]
        );
      }
    }

    await connection.commit();

    return res.json({
      message: 'Student materials checking and tickets saved successfully.',
      saved_records: records.length
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};
