
const db = require('../config/db');

// ==========================================
// ADMISSION NUMBER GENERATION
// ==========================================

// Existing numeric admission numbers are preserved.
// Example: 001, 002, 003, 004...
const ADMISSION_LOCK_NAME = 'sims_student_admission_number';
const ADMISSION_LOCK_TIMEOUT = 10;

const generateAdmissionNumber = async connection => {
  // Prevent two registrations from generating the same number.
  const [lockRows] = await connection.execute(
    'SELECT GET_LOCK(?, ?) AS lock_acquired',
    [ADMISSION_LOCK_NAME, ADMISSION_LOCK_TIMEOUT]
  );

  if (Number(lockRows[0]?.lock_acquired) !== 1) {
    throw new Error(
      'Could not generate an admission number. Please try again.'
    );
  }

  const [rows] = await connection.execute(
    `SELECT MAX(CAST(admission_number AS UNSIGNED)) AS max_number
     FROM students
     WHERE admission_number REGEXP '^[0-9]+$'`
  );

  const nextNumber = Number(rows[0]?.max_number || 0) + 1;

  return String(nextNumber).padStart(3, '0');
};

// ==========================================
// STUDENT SELECT QUERY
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

    e.id AS enrollment_id,
    e.academic_year_id,
    e.combination_id,

    ay.year_name,
    l.id AS level_id,
    l.level_name,
    c.combination_name

  FROM students s

  LEFT JOIN student_enrollments e
    ON e.student_id = s.id
    AND e.status = 'active'

  LEFT JOIN academic_years ay
    ON ay.id = e.academic_year_id

  LEFT JOIN combinations c
    ON c.id = e.combination_id

  LEFT JOIN levels l
    ON l.id = c.level_id
`;

// ==========================================
// SHARED VALIDATION HELPERS
// ==========================================

const clean = value =>
  typeof value === 'string' ? value.trim() : value;

const optionalString = value => {
  const result = clean(value);
  return result || null;
};

const isPositiveInteger = value =>
  Number.isInteger(Number(value)) && Number(value) > 0;

const isValidDate = value => {
  if (!value) return true;

  if (typeof value !== 'string') return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    date <= new Date()
  );
};

const isValidPhone = value => {
  if (!value) return true;

  return (
    typeof value === 'string' &&
    value.length <= 30 &&
    /^\+?[0-9\s()-]{7,30}$/.test(value)
  );
};

// ==========================================
// STUDENT VALIDATION
// ==========================================

const validateStudent = body => {
  const data = {
    first_name: clean(body.first_name),
    last_name: clean(body.last_name),
    gender: clean(body.gender),

    date_of_birth: clean(body.date_of_birth),

    father_name: optionalString(body.father_name),
    father_phone: optionalString(body.father_phone),

    mother_name: optionalString(body.mother_name),
    mother_phone: optionalString(body.mother_phone),

    guardian_name: optionalString(body.guardian_name),
    guardian_phone: optionalString(body.guardian_phone),

    primary_whatsapp_contact:
      clean(body.primary_whatsapp_contact) || 'guardian',

    province: optionalString(body.province),
    district: optionalString(body.district),
    sector: optionalString(body.sector),

    address: optionalString(body.address),

    academic_year_id: body.academic_year_id,
    combination_id: body.combination_id
  };

  // Required student information

  if (
    !data.first_name ||
    !data.last_name ||
    !data.gender ||
    !data.academic_year_id ||
    !data.combination_id
  ) {
    return {
      error:
        'First name, last name, gender, academic year and combination are required.'
    };
  }

  // Province and district are required

  if (!data.province || !data.district) {
    return {
      error: 'Student province and district are required.'
    };
  }

  // Gender validation

  if (!['Male', 'Female', 'Other'].includes(data.gender)) {
    return {
      error: 'Please select a valid gender.'
    };
  }

  // Academic validation

  if (!isPositiveInteger(data.academic_year_id)) {
    return {
      error: 'Please select a valid academic year.'
    };
  }

  if (!isPositiveInteger(data.combination_id)) {
    return {
      error: 'Please select a valid combination.'
    };
  }

  // Date validation

  if (!isValidDate(data.date_of_birth)) {
    return {
      error:
        'Date of birth must be a valid date that is not in the future.'
    };
  }

  // Student names

  if (
    data.first_name.length > 80 ||
    data.last_name.length > 80
  ) {
    return {
      error: 'Student names must not exceed 80 characters.'
    };
  }

  // Parent and guardian name validation

  const parentNames = [
    data.father_name,
    data.mother_name,
    data.guardian_name
  ];

  if (parentNames.some(name => name && name.length > 120)) {
    return {
      error: 'Parent and guardian names must not exceed 120 characters.'
    };
  }

  // Parent and guardian phone validation

  const parentPhones = [
    data.father_phone,
    data.mother_phone,
    data.guardian_phone
  ];

  if (parentPhones.some(phone => !isValidPhone(phone))) {
    return {
      error: 'Please enter valid parent or guardian phone numbers.'
    };
  }

  // Primary WhatsApp contact validation

  if (
    !['father', 'mother', 'guardian'].includes(
      data.primary_whatsapp_contact
    )
  ) {
    return {
      error: 'Please select a valid primary WhatsApp contact.'
    };
  }

  const primaryPhone = {
    father: data.father_phone,
    mother: data.mother_phone,
    guardian: data.guardian_phone
  }[data.primary_whatsapp_contact];

  if (!primaryPhone) {
    return {
      error:
        `The selected primary WhatsApp contact (${data.primary_whatsapp_contact}) must have a phone number.`
    };
  }

  // Location validation

  if (
    [data.province, data.district, data.sector].some(
      value => value && value.length > 100
    )
  ) {
    return {
      error: 'Province, district and sector must not exceed 100 characters.'
    };
  }

  if (data.address && data.address.length > 255) {
    return {
      error: 'Address must not exceed 255 characters.'
    };
  }

  return { data };
};

// ==========================================
// LIST STUDENTS
// ==========================================

exports.list = async (req, res, next) => {
  try {
    const {
      search = '',
      level_id,
      combination_id,
      academic_year_id
    } = req.query;

    let sql =
      SELECT_STUDENTS +
      ` WHERE s.status <> 'inactive'`;

    const params = [];

    if (search) {
      sql += ` AND (
        s.first_name LIKE ?
        OR s.last_name LIKE ?
        OR s.admission_number LIKE ?
      )`;

      const keyword = `%${search.trim()}%`;

      params.push(keyword, keyword, keyword);
    }

    if (level_id) {
      if (!isPositiveInteger(level_id)) {
        return res.status(400).json({
          message: 'Invalid level.'
        });
      }

      sql += ' AND l.id = ?';
      params.push(Number(level_id));
    }

    if (combination_id) {
      if (!isPositiveInteger(combination_id)) {
        return res.status(400).json({
          message: 'Invalid combination.'
        });
      }

      sql += ' AND c.id = ?';
      params.push(Number(combination_id));
    }

    if (academic_year_id) {
      if (!isPositiveInteger(academic_year_id)) {
        return res.status(400).json({
          message: 'Invalid academic year.'
        });
      }

      sql += ' AND e.academic_year_id = ?';
      params.push(Number(academic_year_id));
    }

    sql += ' ORDER BY s.first_name, s.last_name';

    const [rows] = await db.execute(sql, params);

    res.json({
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

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    const admission_number =
      await generateAdmissionNumber(connection);

    admissionLockAcquired = true;

    const [result] = await connection.execute(
      `INSERT INTO students (
        admission_number,
        first_name,
        last_name,
        gender,
        date_of_birth,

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
        ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?,
        ?, ?, ?,
        ?
      )`,
      [
        admission_number,
        data.first_name,
        data.last_name,
        data.gender,
        data.date_of_birth || null,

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
        student_id,
        academic_year_id,
        combination_id,
        enrollment_date
      ) VALUES (?, ?, ?, CURDATE())`,
      [
        result.insertId,
        Number(data.academic_year_id),
        Number(data.combination_id)
      ]
    );

    await connection.commit();

    res.status(201).json({
      message: 'Student created successfully.',
      student_id: result.insertId,
      admission_number
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'A duplicate student admission number or enrollment was detected. Please try again.'
      });
    }

    next(error);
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
            'Admission number lock release error:',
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
// ==========================================

exports.update = async (req, res, next) => {
  const id = Number(req.params.id);

  if (!isPositiveInteger(id)) {
    return res.status(400).json({
      message: 'Invalid student ID.'
    });
  }

  const { data, error } = validateStudent(req.body);

  if (error) {
    return res.status(400).json({
      message: error
    });
  }

  let connection;

  try {
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Admission number is deliberately NOT updated.
    // Existing student admission numbers remain unchanged.

    const [result] = await connection.execute(
      `UPDATE students SET
        first_name = ?,
        last_name = ?,
        gender = ?,
        date_of_birth = ?,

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
        data.date_of_birth || null,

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

        id
      ]
    );

    if (!result.affectedRows) {
      await connection.rollback();

      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    await connection.execute(
      `INSERT INTO student_enrollments (
        student_id,
        academic_year_id,
        combination_id,
        enrollment_date
      ) VALUES (?, ?, ?, CURDATE())

      ON DUPLICATE KEY UPDATE
        combination_id = VALUES(combination_id),
        status = 'active'`,
      [
        id,
        Number(data.academic_year_id),
        Number(data.combination_id)
      ]
    );

    await connection.commit();

    res.json({
      message: 'Student updated successfully.'
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message: 'Student enrollment already exists.'
      });
    }

    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// ==========================================
// DEACTIVATE STUDENT
// ==========================================

exports.remove = async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!isPositiveInteger(id)) {
      return res.status(400).json({
        message: 'Invalid student ID.'
      });
    }

    const [result] = await db.execute(
      `UPDATE students
       SET status = 'inactive'
       WHERE id = ?`,
      [id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: 'Student not found.'
      });
    }

    res.json({
      message: 'Student deactivated.'
    });
  } catch (error) {
    next(error);
  }
};
