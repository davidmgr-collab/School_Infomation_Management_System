
const db = require('../config/db');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

// ==========================================
// CONFIGURATION
// ==========================================

const TOKEN_PURPOSE = 'parent-agreement-verification';
const TOKEN_EXPIRY = '10m';

const PAYMENT_CATEGORIES = [
  'mines',
  'tickets',
  'trips',
  'materials',
  'other'
];

const ALLOWED_REVIEW_STATUSES = [
  'approved',
  'rejected'
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function clean(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

function normalizePhone(phone) {
  let value = String(phone || '').replace(/[^\d+]/g, '');

  if (value.startsWith('+')) {
    value = value.substring(1);
  }

  if (value.startsWith('0')) {
    value = `250${value.substring(1)}`;
  } else if (value.startsWith('7')) {
    value = `250${value}`;
  }

  return /^2507\d{8}$/.test(value) ? value : '';
}

function getPrimaryContactSQL() {
  return `
    CASE
      WHEN s.primary_whatsapp_contact = 'father'
        THEN s.father_phone
      WHEN s.primary_whatsapp_contact = 'mother'
        THEN s.mother_phone
      WHEN s.primary_whatsapp_contact = 'guardian'
        THEN s.guardian_phone
      ELSE NULL
    END
  `;
}

// Normalize stored phone numbers in SQL.
// Supports +2507..., 2507..., 07..., and 7...
function getNormalizedPhoneSQL(phoneExpression) {
  const cleaned = `
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(
            REPLACE(TRIM(${phoneExpression}), ' ', ''),
          '-', ''),
        '(', ''),
      ')', ''),
    '+', '')
  `;

  return `
    CASE
      WHEN LEFT(${cleaned}, 1) = '0'
        THEN CONCAT('250', SUBSTRING(${cleaned}, 2))
      WHEN LEFT(${cleaned}, 1) = '7'
        THEN CONCAT('250', ${cleaned})
      ELSE ${cleaned}
    END
  `;
}

function createVerificationToken(studentData) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      purpose: TOKEN_PURPOSE,
      student_id: studentData.student_id,
      enrollment_id: studentData.enrollment_id,
      admission_number: studentData.admission_number,
      parent_phone: studentData.parent_phone,
      academic_year_id: studentData.academic_year_id,
      term_id: studentData.term_id
    },
    process.env.JWT_SECRET,
    {
      expiresIn: TOKEN_EXPIRY
    }
  );
}

function verifyVerificationToken(token) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (decoded.purpose !== TOKEN_PURPOSE) {
    throw new Error('Invalid student verification token.');
  }

  return decoded;
}

// Timezone-independent calendar date validation.
// Accepts only real dates in YYYY-MM-DD format.
function isValidDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day)
  );

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function getUserId(req) {
  return Number(
    req.user?.id ||
    req.user?.user_id ||
    req.user?.userId ||
    0
  );
}

// ==========================================
// 1. SEARCH AND VERIFY STUDENT
// ==========================================

exports.verifyStudent = async (req, res) => {
  try {
    const searchValue = clean(
      req.body.search_value ||
      req.body.admission_number ||
      req.body.student_name ||
      ''
    );

    const parentPhone = normalizePhone(req.body.parent_phone);

    const academicYearId = Number(req.body.academic_year_id);
    const termId = Number(req.body.term_id);

    const enrollmentId = req.body.enrollment_id
      ? Number(req.body.enrollment_id)
      : null;

    if (!parentPhone) {
      return res.status(400).json({
        message: 'Enter a valid Rwanda parent phone number.'
      });
    }

    if (
      !Number.isInteger(academicYearId) ||
      academicYearId < 1 ||
      !Number.isInteger(termId) ||
      termId < 1
    ) {
      return res.status(400).json({
        message: 'Select a valid academic year and term.'
      });
    }

    // Confirm the term belongs to the selected academic year.
    const [terms] = await db.query(
      `SELECT id
       FROM terms
       WHERE id = ?
         AND academic_year_id = ?`,
      [termId, academicYearId]
    );

    if (!terms.length) {
      return res.status(400).json({
        message: 'The selected term does not belong to that academic year.'
      });
    }

    const primaryContactSQL = getPrimaryContactSQL();

    const normalizedPrimaryPhoneSQL =
      getNormalizedPhoneSQL(primaryContactSQL);

    // ------------------------------------------
    // SEARCH BY ADMISSION NUMBER OR STUDENT NAME
    // ------------------------------------------

    if (!enrollmentId) {
      if (searchValue.length < 2) {
        return res.status(400).json({
          message:
            'Enter at least two characters of the admission number or student name.'
        });
      }

      const searchTerm = `%${searchValue}%`;

      const [students] = await db.query(
        `SELECT
            s.id AS student_id,
            s.admission_number,
            s.first_name,
            s.last_name,
            e.id AS enrollment_id,
            e.academic_year_id,
            c.combination_name
         FROM students s
         INNER JOIN student_enrollments e
           ON e.student_id = s.id
         INNER JOIN combinations c
           ON c.id = e.combination_id
         WHERE (
              s.admission_number LIKE ?
              OR s.first_name LIKE ?
              OR s.last_name LIKE ?
              OR CONCAT(s.first_name, ' ', s.last_name) LIKE ?
         )
           AND e.academic_year_id = ?
           AND e.status = 'active'
           AND s.status = 'active'
           AND ${normalizedPrimaryPhoneSQL} = ?
         ORDER BY
           CASE
             WHEN s.admission_number = ? THEN 0
             WHEN CONCAT(s.first_name, ' ', s.last_name) = ? THEN 1
             ELSE 2
           END,
           s.first_name ASC,
           s.last_name ASC
         LIMIT 100`,
        [
          searchTerm,
          searchTerm,
          searchTerm,
          searchTerm,
          academicYearId,
          parentPhone,
          searchValue,
          searchValue
        ]
      );

      if (!students.length) {
        return res.status(404).json({
          message:
            'No matching student was found under this parent phone number. Check the admission number, student name and parent phone.'
        });
      }

      return res.json({
        message: 'Matching students found.',
        students: students.map(student => ({
          enrollment_id: student.enrollment_id,
          admission_number: student.admission_number,
          first_name: student.first_name,
          last_name: student.last_name,
          combination_name: student.combination_name
        }))
      });
    }

    // ------------------------------------------
    // VERIFY SELECTED STUDENT
    // ------------------------------------------

    if (
      !Number.isInteger(enrollmentId) ||
      enrollmentId < 1
    ) {
      return res.status(400).json({
        message: 'Select a valid student.'
      });
    }

    const [students] = await db.query(
      `SELECT
          s.id AS student_id,
          s.admission_number,
          s.first_name,
          s.last_name,
          e.id AS enrollment_id,
          e.academic_year_id,
          c.combination_name
       FROM students s
       INNER JOIN student_enrollments e
         ON e.student_id = s.id
       INNER JOIN combinations c
         ON c.id = e.combination_id
       WHERE e.id = ?
         AND e.academic_year_id = ?
         AND e.status = 'active'
         AND s.status = 'active'
         AND ${normalizedPrimaryPhoneSQL} = ?
       LIMIT 1`,
      [
        enrollmentId,
        academicYearId,
        parentPhone
      ]
    );

    if (!students.length) {
      return res.status(404).json({
        message:
          'The selected student could not be verified. Search again.'
      });
    }

    const student = students[0];

    const verificationToken = createVerificationToken({
      student_id: student.student_id,
      enrollment_id: student.enrollment_id,
      admission_number: student.admission_number,
      parent_phone: parentPhone,
      academic_year_id: academicYearId,
      term_id: termId
    });

    return res.json({
      message: 'Student verified successfully.',
      student: {
        enrollment_id: student.enrollment_id,
        admission_number: student.admission_number,
        first_name: student.first_name,
        last_name: student.last_name,
        combination_name: student.combination_name
      },
      verification_token: verificationToken
    });

  } catch (error) {
    console.error('Verify student error:', error);

    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError'
    ) {
      return res.status(401).json({
        message: 'Student verification failed. Search again.'
      });
    }

    return res.status(500).json({
      message: 'Unable to search or verify student.'
    });
  }
};

// ==========================================
// 2. SUBMIT PARENT PAYMENT AGREEMENT
// ==========================================

exports.submitAgreement = async (req, res) => {
  let connection;

  try {
    const parentPhone = normalizePhone(req.body.parent_phone);

    const promisedDate = String(
      req.body.promised_payment_date || ''
    ).trim();

    const paymentCategory = clean(
      req.body.payment_category || 'mines'
    ).toLowerCase();

    if (!parentPhone) {
      return res.status(400).json({
        message: 'Enter a valid Rwanda parent phone number.'
      });
    }

    // Validate the date without timezone conversion.
    // Past and future dates are both accepted.
    if (!isValidDate(promisedDate)) {
      return res.status(400).json({
        message:
          'Enter a valid promised payment date in YYYY-MM-DD format.'
      });
    }

    if (!PAYMENT_CATEGORIES.includes(paymentCategory)) {
      return res.status(400).json({
        message: 'Select a valid payment category.'
      });
    }

    // Accept JSON array or JSON string from FormData.
    let rawTokens = req.body.verification_tokens;

    if (typeof rawTokens === 'string') {
      try {
        rawTokens = JSON.parse(rawTokens);
      } catch {
        return res.status(400).json({
          message: 'Invalid student verification information.'
        });
      }
    }

    if (!Array.isArray(rawTokens)) {
      return res.status(400).json({
        message: 'Select and verify at least one student.'
      });
    }

    const tokens = [
      ...new Set(
        rawTokens
          .filter(token => typeof token === 'string')
          .map(token => token.trim())
          .filter(Boolean)
      )
    ];

    if (tokens.length < 1 || tokens.length > 20) {
      return res.status(400).json({
        message: 'An agreement must contain between 1 and 20 students.'
      });
    }

    // Verify all student tokens.
    let decodedTokens;

    try {
      decodedTokens = tokens.map(verifyVerificationToken);
    } catch (error) {
      return res.status(401).json({
        message:
          error.name === 'TokenExpiredError'
            ? 'Student verification has expired. Search and verify the students again.'
            : 'One or more student verification tokens are invalid.'
      });
    }

    const firstToken = decodedTokens[0];

    const academicYearId = Number(firstToken.academic_year_id);
    const termId = Number(firstToken.term_id);

    const sameParent = decodedTokens.every(
      item => item.parent_phone === parentPhone
    );

    const sameAcademicPeriod = decodedTokens.every(
      item =>
        Number(item.academic_year_id) === academicYearId &&
        Number(item.term_id) === termId
    );

    const enrollmentIds = decodedTokens.map(
      item => Number(item.enrollment_id)
    );

    const uniqueEnrollmentIds = [...new Set(enrollmentIds)];

    if (
      !sameParent ||
      !sameAcademicPeriod ||
      uniqueEnrollmentIds.length !== enrollmentIds.length
    ) {
      return res.status(400).json({
        message:
          'All students must belong to the same parent, academic year and term. Duplicate students are not allowed.'
      });
    }

    if (
      !Number.isInteger(academicYearId) ||
      academicYearId < 1 ||
      !Number.isInteger(termId) ||
      termId < 1
    ) {
      return res.status(400).json({
        message: 'Invalid academic year or term.'
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Recheck all selected students.
    const placeholders = uniqueEnrollmentIds
      .map(() => '?')
      .join(',');

    const normalizedPrimaryPhoneSQL = getNormalizedPhoneSQL(
      getPrimaryContactSQL()
    );

    const [verifiedStudents] = await connection.query(
      `SELECT
          s.id AS student_id,
          s.admission_number,
          e.id AS enrollment_id
       FROM students s
       INNER JOIN student_enrollments e
         ON e.student_id = s.id
       WHERE e.id IN (${placeholders})
         AND e.academic_year_id = ?
         AND e.status = 'active'
         AND s.status = 'active'
         AND ${normalizedPrimaryPhoneSQL} = ?
       FOR UPDATE`,
      [
        ...uniqueEnrollmentIds,
        academicYearId,
        parentPhone
      ]
    );

    if (verifiedStudents.length !== uniqueEnrollmentIds.length) {
      await connection.rollback();

      return res.status(403).json({
        message:
          'One or more students no longer match the registered parent contact. Please verify them again.'
      });
    }

    // Check the selected term.
    const [terms] = await connection.query(
      `SELECT id
       FROM terms
       WHERE id = ?
         AND academic_year_id = ?`,
      [termId, academicYearId]
    );

    if (!terms.length) {
      await connection.rollback();

      return res.status(400).json({
        message: 'Invalid academic year or term.'
      });
    }

    // Prevent duplicate pending agreements.
    const [existingAgreements] = await connection.query(
      `SELECT id
       FROM parent_payment_agreements
       WHERE parent_phone = ?
         AND academic_year_id = ?
         AND term_id = ?
         AND status = 'pending'
       LIMIT 1
       FOR UPDATE`,
      [
        parentPhone,
        academicYearId,
        termId
      ]
    );

    if (existingAgreements.length) {
      await connection.rollback();

      return res.status(409).json({
        message:
          'You already have a pending payment agreement for this academic year and term.'
      });
    }

    // Prevent an enrollment from being included in
    // another pending agreement for the same period.
    const [existingStudents] = await connection.query(
      `SELECT aps.enrollment_id
       FROM parent_payment_agreement_students aps
       INNER JOIN parent_payment_agreements a
         ON a.id = aps.agreement_id
       WHERE aps.enrollment_id IN (${placeholders})
         AND a.academic_year_id = ?
         AND a.term_id = ?
         AND a.status = 'pending'`,
      [
        ...uniqueEnrollmentIds,
        academicYearId,
        termId
      ]
    );

    if (existingStudents.length) {
      await connection.rollback();

      return res.status(409).json({
        message:
          'One or more selected students already belong to a pending agreement.'
      });
    }

    // ------------------------------------------------
    // GENERATE IDs THROUGH THE SEQUENCE TABLE
    // ------------------------------------------------

    // Lock and reserve the next agreement ID.
    const [agreementSequences] = await connection.query(
      `SELECT last_id
       FROM sims_id_sequences
       WHERE sequence_name = ?
       FOR UPDATE`,
      ['parent_payment_agreements']
    );

    if (!agreementSequences.length) {
      throw new Error(
        'Missing ID sequence: parent_payment_agreements. Initialize sims_id_sequences in the database.'
      );
    }

    const previousAgreementId = Number(
      agreementSequences[0].last_id
    );

    if (
      !Number.isSafeInteger(previousAgreementId) ||
      previousAgreementId < 0 ||
      previousAgreementId >= 2147483647
    ) {
      throw new Error(
        'Invalid or exhausted parent agreement ID sequence.'
      );
    }

    const agreementId = previousAgreementId + 1;

    await connection.query(
      `UPDATE sims_id_sequences
       SET last_id = ?
       WHERE sequence_name = ?`,
      [
        agreementId,
        'parent_payment_agreements'
      ]
    );

    // Lock and reserve a consecutive block of link-table IDs.
    const [studentSequences] = await connection.query(
      `SELECT last_id
       FROM sims_id_sequences
       WHERE sequence_name = ?
       FOR UPDATE`,
      ['parent_payment_agreement_students']
    );

    if (!studentSequences.length) {
      throw new Error(
        'Missing ID sequence: parent_payment_agreement_students. Initialize sims_id_sequences in the database.'
      );
    }

    const previousLinkId = Number(
      studentSequences[0].last_id
    );

    const nextLinkId =
      previousLinkId + uniqueEnrollmentIds.length;

    if (
      !Number.isSafeInteger(previousLinkId) ||
      previousLinkId < 0 ||
      nextLinkId > 2147483647
    ) {
      throw new Error(
        'Invalid or exhausted agreement-student ID sequence.'
      );
    }

    await connection.query(
      `UPDATE sims_id_sequences
       SET last_id = ?
       WHERE sequence_name = ?`,
      [
        nextLinkId,
        'parent_payment_agreement_students'
      ]
    );

    // Save agreement using its explicitly generated ID.
    const letterPath = req.file
      ? req.file.path
      : null;

    await connection.query(
      `INSERT INTO parent_payment_agreements (
          id,
          academic_year_id,
          term_id,
          parent_phone,
          promised_payment_date,
          payment_category,
          letter_path,
          status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        agreementId,
        academicYearId,
        termId,
        parentPhone,
        promisedDate,
        paymentCategory,
        letterPath
      ]
    );

    // Save student links with explicitly generated IDs.
    const studentValues = uniqueEnrollmentIds.map(
      (enrollmentId, index) => [
        previousLinkId + index + 1,
        agreementId,
        enrollmentId
      ]
    );

    await connection.query(
      `INSERT INTO parent_payment_agreement_students (
          id,
          agreement_id,
          enrollment_id
       )
       VALUES ?`,
      [studentValues]
    );

    await connection.commit();

    return res.status(201).json({
      message: 'Parent payment agreement submitted successfully.',
      agreement: {
        id: agreementId,
        academic_year_id: academicYearId,
        term_id: termId,
        parent_phone: parentPhone,
        promised_payment_date: promisedDate,
        payment_category: paymentCategory,
        status: 'pending',
        student_count: uniqueEnrollmentIds.length
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Agreement rollback error:', rollbackError);
      }
    }

    console.error('Submit agreement error:', error);

    return res.status(500).json({
      message: 'Unable to submit parent payment agreement.'
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ==========================================
// 3. LIST AGREEMENTS FOR FINANCE
// ==========================================

exports.listAgreements = async (req, res) => {
  try {
    const status = clean(req.query.status || '');

    const academicYearId = req.query.academic_year_id
      ? Number(req.query.academic_year_id)
      : null;

    const termId = req.query.term_id
      ? Number(req.query.term_id)
      : null;

    const conditions = [];
    const params = [];

    if (status) {
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({
          message: 'Invalid agreement status.'
        });
      }

      conditions.push('a.status = ?');
      params.push(status);
    }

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

    const whereSQL = conditions.length
      ? `WHERE ${conditions.join(' AND ')}`
      : '';

    // Use correlated subqueries instead of GROUP BY.
    // This is compatible with TiDB's ONLY_FULL_GROUP_BY mode.
    const [agreements] = await db.query(
      `SELECT
          a.id,
          a.academic_year_id,
          a.term_id,
          a.parent_phone,
          a.promised_payment_date,
          a.payment_category,
          a.letter_path,
          a.status,
          a.review_note,
          a.submitted_at,
          a.reviewed_by,
          a.reviewed_at,
          ay.year_name,
          t.term_name,
          u.full_name AS reviewer_name,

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

       FROM parent_payment_agreements a

       LEFT JOIN academic_years ay
         ON ay.id = a.academic_year_id

       LEFT JOIN terms t
         ON t.id = a.term_id

       LEFT JOIN users u
         ON u.id = a.reviewed_by

       ${whereSQL}

       ORDER BY
         CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END,
         a.submitted_at DESC`,
      params
    );

    return res.json({
      message: 'Payment agreements retrieved successfully.',
      agreements
    });

  } catch (error) {
    console.error('List agreements error:', error);

    return res.status(500).json({
      message: 'Unable to retrieve payment agreements.'
    });
  }
};

// ==========================================
// 4. DOWNLOAD PARENT AGREEMENT LETTER
// ==========================================

exports.getAgreementLetter = async (req, res) => {
  try {
    const agreementId = Number(req.params.id);

    if (
      !Number.isInteger(agreementId) ||
      agreementId < 1
    ) {
      return res.status(400).json({
        message: 'Invalid agreement ID.'
      });
    }

    const [agreements] = await db.query(
      `SELECT id, letter_path
       FROM parent_payment_agreements
       WHERE id = ?
       LIMIT 1`,
      [agreementId]
    );

    if (!agreements.length) {
      return res.status(404).json({
        message: 'Payment agreement not found.'
      });
    }

    const letterPath = agreements[0].letter_path;

    if (!letterPath) {
      return res.status(404).json({
        message: 'No agreement letter was uploaded.'
      });
    }

    const absolutePath = path.isAbsolute(letterPath)
      ? letterPath
      : path.resolve(process.cwd(), letterPath);

    if (!fs.existsSync(absolutePath)) {
      return res.status(404).json({
        message: 'The uploaded agreement letter could not be found.'
      });
    }

    return res.download(
      absolutePath,
      path.basename(absolutePath)
    );

  } catch (error) {
    console.error('Get agreement letter error:', error);

    return res.status(500).json({
      message: 'Unable to download agreement letter.'
    });
  }
};

// ==========================================
// 5. FINANCE APPROVE OR REJECT AGREEMENT
// ==========================================

exports.reviewAgreement = async (req, res) => {
  let connection;

  try {
    const agreementId = Number(req.params.id);

    const status = clean(req.body.status || '').toLowerCase();
    const reviewNote = clean(req.body.review_note || '');

    const reviewerId = getUserId(req);

    if (
      !Number.isInteger(agreementId) ||
      agreementId < 1
    ) {
      return res.status(400).json({
        message: 'Invalid agreement ID.'
      });
    }

    if (!ALLOWED_REVIEW_STATUSES.includes(status)) {
      return res.status(400).json({
        message: 'Select approved or rejected.'
      });
    }

    if (reviewNote.length > 500) {
      return res.status(400).json({
        message: 'The review note cannot exceed 500 characters.'
      });
    }

    if (!Number.isInteger(reviewerId) || reviewerId < 1) {
      return res.status(401).json({
        message: 'Unable to identify the reviewing user.'
      });
    }

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [agreements] = await connection.query(
      `SELECT id, status
       FROM parent_payment_agreements
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [agreementId]
    );

    if (!agreements.length) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Payment agreement not found.'
      });
    }

    if (agreements[0].status !== 'pending') {
      await connection.rollback();

      return res.status(409).json({
        message: 'This agreement has already been reviewed.'
      });
    }

    const [reviewers] = await connection.query(
      `SELECT id
       FROM users
       WHERE id = ?
         AND status = 'active'
       LIMIT 1`,
      [reviewerId]
    );

    if (!reviewers.length) {
      await connection.rollback();

      return res.status(401).json({
        message: 'The reviewing user is not active.'
      });
    }

    await connection.query(
      `UPDATE parent_payment_agreements
       SET
         status = ?,
         review_note = ?,
         reviewed_by = ?,
         reviewed_at = NOW()
       WHERE id = ?`,
      [
        status,
        reviewNote || null,
        reviewerId,
        agreementId
      ]
    );

    await connection.commit();

    return res.json({
      message:
        status === 'approved'
          ? 'Payment agreement approved successfully.'
          : 'Payment agreement rejected successfully.',
      agreement: {
        id: agreementId,
        status,
        review_note: reviewNote || null,
        reviewed_by: reviewerId
      }
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Review rollback error:', rollbackError);
      }
    }

    console.error('Review agreement error:', error);

    return res.status(500).json({
      message: 'Unable to review payment agreement.'
    });

  } finally {
    if (connection) {
      connection.release();
    }
  }
};
