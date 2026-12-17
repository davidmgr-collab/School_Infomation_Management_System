
const db = require('../config/db');

// ==========================================
// CONFIGURATION
// ==========================================

const ADMISSION_LOCK_NAME = 'sims_student_admission_number';
const ADMISSION_LOCK_TIMEOUT = 10;

const VALID_GENDERS = ['Male', 'Female', 'Other'];

const VALID_PRIMARY_CONTACTS = [
  'father',
  'mother',
  'guardian'
];

const VALID_ENROLLMENT_STATUSES = [
  'active',
  'completed',
  'transferred'
];

// ==========================================
// HELPER: NORMALIZE DATE
// ==========================================

const normalizeDate = (value) => {
  if (!value) return null;

  const dateString = String(value).trim();
  const match = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return `${match[1]}-${match[2]}-${match[3]}`;
};

// ==========================================
// HELPER: VALIDATE STUDENT
// ==========================================

const validateStudent = (body) => {
  const data = {
    first_name: String(body.first_name || '').trim(),
    last_name: String(body.last_name || '').trim(),
    gender: String(body.gender || '').trim(),

    date_of_birth: normalizeDate(body.date_of_birth),

    phone: String(body.phone || '').trim() || null,

    father_name: String(body.father_name || '').trim() || null,
    father_phone: String(body.father_phone || '').trim() || null,

    mother_name: String(body.mother_name || '').trim() || null,
    mother_phone: String(body.mother_phone || '').trim() || null,

    guardian_name: String(body.guardian_name || '').trim() || null,
    guardian_phone: String(body.guardian_phone || '').trim() || null,

    primary_whatsapp_contact: String(
      body.primary_whatsapp_contact || 'guardian'
    ).trim().toLowerCase(),

    province: String(body.province || '').trim(),
    district: String(body.district || '').trim(),
    sector: String(body.sector || '').trim() || null,

    address: String(body.address || '').trim() || null,

    academic_year_id: body.academic_year_id,
    combination_id: body.combination_id
  };

  if (!data.first_name || !data.last_name) {
    return { error: 'First name and last name are required.' };
  }

  if (data.first_name.length > 80 || data.last_name.length > 80) {
    return { error: 'Student names cannot exceed 80 characters.' };
  }

  if (!VALID_GENDERS.includes(data.gender)) {
    return { error: 'Please select a valid gender.' };
  }

  if (body.date_of_birth && !data.date_of_birth) {
    return { error: 'Please enter a valid date of birth.' };
  }

  if (data.date_of_birth) {
    const today = new Date();

    const todayString = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-');

    if (data.date_of_birth > todayString) {
      return { error: 'Date of birth cannot be in the future.' };
    }
  }

  if (!data.province || !data.district) {
    return { error: 'Province and district are required.' };
  }

  if (!VALID_PRIMARY_CONTACTS.includes(data.primary_whatsapp_contact)) {
    return { error: 'Please select a valid primary WhatsApp contact.' };
  }

  const selectedPhone = {
    father: data.father_phone,
    mother: data.mother_phone,
    guardian: data.guardian_phone
  }[data.primary_whatsapp_contact];

  if (!selectedPhone) {
    return {
      error: 'The selected primary WhatsApp contact must have a phone number.'
    };
  }

  const phoneFields = [
    data.phone,
    data.father_phone,
    data.mother_phone,
    data.guardian_phone
  ];

  for (const phone of phoneFields) {
    if (phone && !/^\+?[0-9\s()-]{7,20}$/.test(phone)) {
      return { error: 'Please enter valid phone numbers.' };
    }
  }

  if (
    !data.academic_year_id ||
    !Number.isInteger(Number(data.academic_year_id)) ||
    Number(data.academic_year_id) <= 0
  ) {
    return { error: 'Please select a valid academic year.' };
  }

  if (
    !data.combination_id ||
    !Number.isInteger(Number(data.combination_id)) ||
    Number(data.combination_id) <= 0
  ) {
    return { error: 'Please select a valid combination.' };
  }

  if (data.address && data.address.length > 255) {
    return { error: 'Address cannot exceed 255 characters.' };
  }

  return {
    data: {
      ...data,
      academic_year_id: Number(data.academic_year_id),
      combination_id: Number(data.combination_id)
    }
  };
};

// ==========================================
// HELPER: GENERATE ADMISSION NUMBER
// ==========================================

const generateAdmissionNumber = async (connection) => {
  const [lockRows] = await connection.execute(
    'SELECT GET_LOCK(?, ?) AS acquired',
    [ADMISSION_LOCK_NAME, ADMISSION_LOCK_TIMEOUT]
  );

  if (!lockRows.length || Number(lockRows[0].acquired) !== 1) {
    throw new Error(
      'Could not acquire admission number generation lock. Please try again.'
    );
  }

  const [rows] = await connection.execute(
    `SELECT COALESCE(
        MAX(CAST(admission_number AS UNSIGNED)),
        0
      ) AS highest_number
     FROM students
     WHERE admission_number REGEXP '^[0-9]+$'`
  );

  const nextNumber = Number(rows[0].highest_number || 0) + 1;

  return String(nextNumber).padStart(3, '0');
};

// ==========================================
// HELPER: GENERATE STUDENT ID
// TiDB-compatible sequence generation
// ==========================================

const generateStudentId = async (connection) => {
  await connection.execute(
    `INSERT INTO sims_id_sequences (
      sequence_name,
      last_id
    ) VALUES ('students', 0)
    ON DUPLICATE KEY UPDATE
      sequence_name = 'students'`
  );

  const [sequenceRows] = await connection.execute(
    `SELECT last_id
     FROM sims_id_sequences
     WHERE sequence_name = 'students'
     FOR UPDATE`
  );

  if (!sequenceRows.length) {
    throw new Error(
      'Could not initialize or retrieve the student ID sequence.'
    );
  }

  const [maxRows] = await connection.execute(
    `SELECT COALESCE(MAX(id), 0) AS highest_id
     FROM students`
  );

  const currentSequence = Number(sequenceRows[0].last_id || 0);
  const highestStudentId = Number(maxRows[0].highest_id || 0);

  if (
    !Number.isSafeInteger(currentSequence) ||
    !Number.isSafeInteger(highestStudentId)
  ) {
    throw new Error('Invalid student ID sequence value.');
  }

  const studentId =
    Math.max(currentSequence, highestStudentId) + 1;

  if (!Number.isSafeInteger(studentId) || studentId > 2147483647) {
    throw new Error('The student ID limit has been reached.');
  }

  await connection.execute(
    `UPDATE sims_id_sequences
     SET last_id = ?
     WHERE sequence_name = 'students'`,
    [studentId]
  );

  return studentId;
};

// ==========================================
// HELPER: GENERATE ENROLLMENT ID
// TiDB-compatible sequence generation
// ==========================================

const generateEnrollmentId = async (connection) => {
  const sequenceName = 'student_enrollments';

  await connection.execute(
    `INSERT INTO sims_id_sequences (
      sequence_name,
      last_id
    ) VALUES (?, 0)
    ON DUPLICATE KEY UPDATE
      sequence_name = VALUES(sequence_name)`,
    [sequenceName]
  );

  const [sequenceRows] = await connection.execute(
    `SELECT last_id
     FROM sims_id_sequences
     WHERE sequence_name = ?
     FOR UPDATE`,
    [sequenceName]
  );

  if (!sequenceRows.length) {
    throw new Error(
      'Could not initialize or retrieve the enrollment ID sequence.'
    );
  }

  const [maxRows] = await connection.execute(
    `SELECT COALESCE(MAX(id), 0) AS highest_id
     FROM student_enrollments`
  );

  const currentSequence = Number(sequenceRows[0].last_id || 0);
  const highestEnrollmentId = Number(maxRows[0].highest_id || 0);

  if (
    !Number.isSafeInteger(currentSequence) ||
    !Number.isSafeInteger(highestEnrollmentId)
  ) {
    throw new Error('Invalid enrollment ID sequence value.');
  }

  const enrollmentId =
    Math.max(currentSequence, highestEnrollmentId) + 1;

  if (
    !Number.isSafeInteger(enrollmentId) ||
    enrollmentId > 2147483647
  ) {
    throw new Error('The enrollment ID limit has been reached.');
  }

  await connection.execute(
    `UPDATE sims_id_sequences
     SET last_id = ?
     WHERE sequence_name = ?`,
    [enrollmentId, sequenceName]
  );

  return enrollmentId;
};

// ==========================================
// HELPER: CHECK ACADEMIC ENROLLMENT
// ==========================================

const validateEnrollment = async (
  connection,
  academicYearId,
  combinationId
) => {
  const [years] = await connection.execute(
    `SELECT id
     FROM academic_years
     WHERE id = ?
     LIMIT 1`,
    [academicYearId]
  );

  if (!years.length) {
    throw new Error('The selected academic year does not exist.');
  }

  const [combinations] = await connection.execute(
    `SELECT id
     FROM combinations
     WHERE id = ?
     LIMIT 1`,
    [combinationId]
  );

  if (!combinations.length) {
    throw new Error('The selected combination does not exist.');
  }
};

// ==========================================
// HELPER: SELECT STUDENTS
// Includes level and combination names
// ==========================================

const SELECT_STUDENTS = `
  SELECT
    s.id,
    s.admission_number,
    s.first_name,
    s.last_name,
    s.gender,
    s.date_of_birth,
    s.phone,

    s.father_name,
    s.father_phone,

    s.mother_name,
    s.mother_phone,

    s.guardian_name,
    s.guardian_phone,

    s.primary_whatsapp_contact,

    s.province,
    s.district,
    s.sector,
    s.address,

    s.status,
    s.created_at,
    s.updated_at,

    e.id AS enrollment_id,
    e.academic_year_id,
    e.combination_id,
    c.combination_name,
    c.level_id,
    l.level_name,
    e.enrollment_date,
    e.status AS enrollment_status

  FROM students s

  LEFT JOIN (
    SELECT
      ranked.id,
      ranked.student_id,
      ranked.academic_year_id,
      ranked.combination_id,
      ranked.enrollment_date,
      ranked.status

    FROM (
      SELECT
        e1.id,
        e1.student_id,
        e1.academic_year_id,
        e1.combination_id,
        e1.enrollment_date,
        e1.status,

        ROW_NUMBER() OVER (
          PARTITION BY e1.student_id
          ORDER BY
            CASE
              WHEN e1.status = 'active' THEN 0
              ELSE 1
            END,
            e1.id DESC
        ) AS row_num

      FROM student_enrollments e1
    ) ranked

    WHERE ranked.row_num = 1

  ) e ON e.student_id = s.id

  LEFT JOIN combinations c
    ON c.id = e.combination_id

  LEFT JOIN levels l
    ON l.id = c.level_id
`;

// ==========================================
// LIST STUDENTS
// ==========================================

exports.list = async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      `${SELECT_STUDENTS}
       ORDER BY s.created_at DESC, s.id DESC`
    );

    return res.json({
      data: rows
    });

  } catch (error) {
    next(error);
  }
};

// ==========================================
// CREATE STUDENT
// ==========================================

exports.create = async (req, res, next) => {
  const { data, error } = validateStudent(req.body);

  if (error) {
    return res.status(400).json({
      message: error
    });
  }

  let connection;
  let admissionLockAcquired = false;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    await validateEnrollment(
      connection,
      data.academic_year_id,
      data.combination_id
    );

    const studentId = await generateStudentId(connection);

    const admission_number =
      await generateAdmissionNumber(connection);

    admissionLockAcquired = true;

    const enrollmentId =
      await generateEnrollmentId(connection);

    await connection.execute(
      `INSERT INTO students (
        id,
        admission_number,
        first_name,
        last_name,
        gender,
        date_of_birth,
        phone,
        father_name,
        father_phone,
        mother_name,
        mother_phone,
        guardian_name,
        guardian_phone,
        primary_whatsapp_contact,
        province,
        district,
        sector,
        address
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )`,
      [
        studentId,
        admission_number,
        data.first_name,
        data.last_name,
        data.gender,
        data.date_of_birth,
        data.phone,
        data.father_name,
        data.father_phone,
        data.mother_name,
        data.mother_phone,
        data.guardian_name,
        data.guardian_phone,
        data.primary_whatsapp_contact,
        data.province,
        data.district,
        data.sector,
        data.address
      ]
    );

    await connection.execute(
      `INSERT INTO student_enrollments (
        id,
        student_id,
        academic_year_id,
        combination_id,
        enrollment_date,
        status
      ) VALUES (?, ?, ?, ?, CURDATE(), 'active')`,
      [
        enrollmentId,
        studentId,
        data.academic_year_id,
        data.combination_id
      ]
    );

    await connection.commit();
    transactionStarted = false;

    return res.status(201).json({
      message: 'Student created successfully.',
      student_id: studentId,
      enrollment_id: enrollmentId,
      admission_number
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Student creation rollback error:', rollbackError);
      }
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'A duplicate student admission number or enrollment was detected.'
      });
    }

    return next(error);

  } finally {
    if (connection) {
      if (admissionLockAcquired) {
        try {
          await connection.execute(
            'SELECT RELEASE_LOCK(?)',
            [ADMISSION_LOCK_NAME]
          );
        } catch (lockError) {
          console.error(
            'Admission lock release error:',
            lockError.message
          );
        }
      }

      connection.release();
    }
  }
};

// ==========================================
// UPDATE STUDENT
// OPTION A: PRESERVE ENROLLMENT HISTORY
// ==========================================

exports.update = async (req, res, next) => {
  const { data, error } = validateStudent(req.body);

  if (error) {
    return res.status(400).json({
      message: error
    });
  }

  const studentId = Number(req.params.id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      message: 'Invalid student ID.'
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const [students] = await connection.execute(
      `SELECT id, admission_number
       FROM students
       WHERE id = ?
       FOR UPDATE`,
      [studentId]
    );

    if (!students.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    await validateEnrollment(
      connection,
      data.academic_year_id,
      data.combination_id
    );

    // Update the student's personal information.

    await connection.execute(
      `UPDATE students
       SET
        first_name = ?,
        last_name = ?,
        gender = ?,
        date_of_birth = ?,
        phone = ?,
        father_name = ?,
        father_phone = ?,
        mother_name = ?,
        mother_phone = ?,
        guardian_name = ?,
        guardian_phone = ?,
        primary_whatsapp_contact = ?,
        province = ?,
        district = ?,
        sector = ?,
        address = ?
       WHERE id = ?`,
      [
        data.first_name,
        data.last_name,
        data.gender,
        data.date_of_birth,
        data.phone,
        data.father_name,
        data.father_phone,
        data.mother_name,
        data.mother_phone,
        data.guardian_name,
        data.guardian_phone,
        data.primary_whatsapp_contact,
        data.province,
        data.district,
        data.sector,
        data.address,
        studentId
      ]
    );

    // OPTION A:
    // Find an enrollment for this student in the selected
    // academic year, regardless of its current status.
    //
    // This prevents duplicate uq_student_year errors.
    // Previous academic-year enrollment records remain unchanged.

    const [enrollments] = await connection.execute(
      `SELECT id
       FROM student_enrollments
       WHERE student_id = ?
         AND academic_year_id = ?
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [
        studentId,
        data.academic_year_id
      ]
    );

    if (enrollments.length) {
      // An enrollment already exists for this academic year.
      // Reuse it, update its combination, and reactivate it.

      await connection.execute(
        `UPDATE student_enrollments
         SET
           combination_id = ?,
           status = 'active'
         WHERE id = ?`,
        [
          data.combination_id,
          enrollments[0].id
        ]
      );

    } else {
      // No enrollment exists for this academic year.
      // Generate a new ID and create a new enrollment.
      //
      // Existing enrollments for other academic years
      // are preserved.

      const enrollmentId =
        await generateEnrollmentId(connection);

      await connection.execute(
        `INSERT INTO student_enrollments (
          id,
          student_id,
          academic_year_id,
          combination_id,
          enrollment_date,
          status
        ) VALUES (?, ?, ?, ?, CURDATE(), 'active')`,
        [
          enrollmentId,
          studentId,
          data.academic_year_id,
          data.combination_id
        ]
      );
    }

    await connection.commit();
    transactionStarted = false;

    return res.json({
      message: 'Student updated successfully.',
      student_id: studentId,
      admission_number: students[0].admission_number
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Student update rollback error:', rollbackError);
      }
    }

    return next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ==========================================
// REMOVE STUDENT
// ==========================================

exports.remove = async (req, res, next) => {
  const studentId = Number(req.params.id);

  if (!Number.isInteger(studentId) || studentId <= 0) {
    return res.status(400).json({
      message: 'Invalid student ID.'
    });
  }

  let connection;
  let transactionStarted = false;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();
    transactionStarted = true;

    const [students] = await connection.execute(
      `SELECT id
       FROM students
       WHERE id = ?
       FOR UPDATE`,
      [studentId]
    );

    if (!students.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    // Soft delete: preserve financial and attendance history.

    await connection.execute(
      `UPDATE students
       SET status = 'inactive'
       WHERE id = ?`,
      [studentId]
    );

    // Deactivate current enrollment.

    await connection.execute(
      `UPDATE student_enrollments
       SET status = 'transferred'
       WHERE student_id = ?
         AND status = 'active'`,
      [studentId]
    );

    await connection.commit();
    transactionStarted = false;

    return res.json({
      message: 'Student removed successfully.'
    });

  } catch (error) {
    if (connection && transactionStarted) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('Student removal rollback error:', rollbackError);
      }
    }

    return next(error);

  } finally {
    if (connection) {
      connection.release();
    }
  }
};
