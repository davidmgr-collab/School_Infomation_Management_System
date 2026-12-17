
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

    // ==========================================
    // GENERATE UNIQUE STUDENT ID
    // ==========================================

    // Lock the student sequence row so simultaneous
    // registrations cannot receive the same student ID.
    const [sequenceRows] = await connection.execute(
      `SELECT last_id
       FROM sims_id_sequences
       WHERE sequence_name = 'students'
       FOR UPDATE`
    );

    if (!sequenceRows.length) {
      throw new Error(
        'Student ID sequence is missing. Please initialize the students sequence.'
      );
    }

    // Read the highest existing student ID as an additional
    // safeguard against an outdated sequence value.
    const [maxRows] = await connection.execute(
      `SELECT COALESCE(MAX(id), 0) AS highest_id
       FROM students`
    );

    const sequenceLastId = Number(sequenceRows[0].last_id || 0);
    const highestExistingId = Number(maxRows[0].highest_id || 0);

    const studentId =
      Math.max(sequenceLastId, highestExistingId) + 1;

    // Reserve the new ID inside the current transaction.
    await connection.execute(
      `UPDATE sims_id_sequences
       SET last_id = ?
       WHERE sequence_name = 'students'`,
      [studentId]
    );

    // ==========================================
    // GENERATE ADMISSION NUMBER
    // ==========================================

    const admission_number =
      await generateAdmissionNumber(connection);

    admissionLockAcquired = true;

    // ==========================================
    // INSERT STUDENT WITH EXPLICIT ID
    // ==========================================

    await connection.execute(
      `INSERT INTO students (
        id,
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
        ?, ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?,
        ?, ?, ?,
        ?
      )`,
      [
        studentId,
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

    // ==========================================
    // CREATE STUDENT ENROLLMENT
    // ==========================================

    await connection.execute(
      `INSERT INTO student_enrollments (
        student_id,
        academic_year_id,
        combination_id,
        enrollment_date
      ) VALUES (?, ?, ?, CURDATE())`,
      [
        studentId,
        Number(data.academic_year_id),
        Number(data.combination_id)
      ]
    );

    // Commit student, enrollment and sequence together.
    await connection.commit();

    return res.status(201).json({
      message: 'Student created successfully.',
      student_id: studentId,
      admission_number
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error(
          'Student registration rollback error:',
          rollbackError.message
        );
      }
    }

    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        message:
          'A duplicate student admission number or enrollment was detected. Please try again.'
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
