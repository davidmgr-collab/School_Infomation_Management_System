
const express = require('express');

const auth = require('../controllers/authController');
const students = require('../controllers/studentController');
const academic = require('../controllers/academicController');
const attendance = require('../controllers/attendanceController');
const materialsChecking = require('../controllers/materialsCheckingController');
const tickets = require('../controllers/ticketsController');
const users = require('../controllers/userController');
const publicController = require('../controllers/publicController');
const parentAgreement = require('../controllers/parentAgreementController');
const parentCommitment = require('../controllers/parentCommitmentController');
const announcements = require('../controllers/announcementController');
const nextTermMaterials = require('../controllers/nextTermMaterialsController');

const parentAgreementUpload = require('../middleware/parentAgreementUpload');

const {
  upload: nextTermMaterialsUpload
} = require('../middleware/nextTermMaterialsUpload');

const {
  authenticate,
  allowRoles
} = require('../middleware/auth');

const router = express.Router();

// ==========================================
// HEALTH CHECK
// ==========================================

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'SIMS API is running.'
  });
});

// ==========================================
// PUBLIC PARENT DASHBOARD
// ==========================================

router.get('/public/academic', publicController.academic);
router.get('/public/statistics', publicController.statistics);
router.get('/public/materials/:term_id', publicController.materials);
router.get('/public/tickets', publicController.tickets);

// ==========================================
// PUBLIC ANNOUNCEMENTS
// ==========================================

router.get(
  '/public/announcements',
  announcements.publicList
);

// ==========================================
// NEXT-TERM MATERIALS COLLECTION
// ==========================================

// Public: check whether a document is available
router.get(
  '/public/next-term-materials',
  nextTermMaterials.publicDocument
);

// Public: download the current document
router.get(
  '/public/next-term-materials/download',
  nextTermMaterials.downloadDocument
);

// Admin and Secretary: upload or replace document
router.post(
  '/next-term-materials/upload',
  authenticate,
  allowRoles('admin', 'secretary'),
  nextTermMaterialsUpload.single('document'),
  nextTermMaterials.uploadDocument
);

// ==========================================
// ADMIN AND SECRETARY ANNOUNCEMENT MANAGEMENT
// ==========================================

// View all announcements
router.get(
  '/announcements',
  authenticate,
  allowRoles('admin', 'secretary'),
  announcements.list
);

// Create announcement or save draft
router.post(
  '/announcements',
  authenticate,
  allowRoles('admin', 'secretary'),
  announcements.create
);

// Edit existing announcement
router.put(
  '/announcements/:id',
  authenticate,
  allowRoles('admin', 'secretary'),
  announcements.update
);

// Publish, archive or return announcement to draft
router.patch(
  '/announcements/:id/status',
  authenticate,
  allowRoles('admin', 'secretary'),
  announcements.updateStatus
);

// ==========================================
// PUBLIC PARENT PAYMENT AGREEMENTS
// ==========================================

router.post(
  '/public/parent-agreements/verify-student',
  parentAgreement.verifyStudent
);

router.post(
  '/public/parent-agreements',
  parentAgreementUpload.single('agreement_letter'),
  parentAgreement.submitAgreement
);

// ==========================================
// FINANCE PAYMENT AGREEMENTS
// ==========================================

router.get(
  '/finance/parent-agreements',
  authenticate,
  allowRoles('admin', 'finance'),
  parentAgreement.listAgreements
);

router.get(
  '/finance/parent-agreements/:id/letter',
  authenticate,
  allowRoles('admin', 'finance'),
  parentAgreement.getAgreementLetter
);

router.patch(
  '/finance/parent-agreements/:id/review',
  authenticate,
  allowRoles('admin', 'finance'),
  parentAgreement.reviewAgreement
);

// ==========================================
// FINANCE PAYMENT COMMITMENTS
// ==========================================

router.post(
  '/finance/parent-agreements/import-approved',
  authenticate,
  allowRoles('admin', 'finance'),
  parentCommitment.importApproved
);

router.get(
  '/finance/parent-commitments',
  authenticate,
  allowRoles('admin', 'finance'),
  parentCommitment.listCommitments
);

router.patch(
  '/finance/parent-commitments/:id/payment',
  authenticate,
  allowRoles('admin', 'finance'),
  parentCommitment.updatePayment
);

// ==========================================
// FINANCE MINES PAYMENTS
// ==========================================

router.get(
  '/finance/mines',
  authenticate,
  allowRoles('admin', 'finance'),
  materialsChecking.financeMines
);

// ==========================================
// FINANCE TICKETS PAYMENTS
// ==========================================

router.get(
  '/finance/tickets',
  authenticate,
  allowRoles('admin', 'finance'),
  tickets.financeList
);

// ==========================================
// AUTHENTICATION
// ==========================================

router.post('/auth/login', auth.login);

router.get(
  '/auth/profile',
  authenticate,
  auth.profile
);

// ==========================================
// STUDENTS
// ==========================================

router.get(
  '/students',
  authenticate,
  allowRoles('admin', 'secretary'),
  students.list
);

router.post(
  '/students',
  authenticate,
  allowRoles('admin', 'secretary'),
  students.create
);

router.put(
  '/students/:id',
  authenticate,
  allowRoles('admin', 'secretary'),
  students.update
);

router.delete(
  '/students/:id',
  authenticate,
  allowRoles('admin', 'secretary'),
  students.remove
);

// ==========================================
// ACADEMIC INFORMATION
// ==========================================

router.get('/academic/years', academic.years);
router.get('/academic/terms', academic.terms);
router.get('/academic/levels', academic.levels);
router.get('/academic/combinations', academic.combinations);

// ==========================================
// ATTENDANCE
// ==========================================

router.get(
  '/attendance',
  authenticate,
  allowRoles('admin', 'animation'),
  attendance.list
);

router.post(
  '/attendance',
  authenticate,
  allowRoles('admin', 'animation'),
  attendance.save
);

// ==========================================
// MATERIALS CHECKING
// ==========================================

router.get(
  '/materials-checking',
  authenticate,
  allowRoles('admin', 'animation'),
  materialsChecking.list
);

router.post(
  '/materials-checking',
  authenticate,
  allowRoles('admin', 'animation'),
  materialsChecking.save
);

// ==========================================
// STUDENT TICKETS
// ==========================================

router.get(
  '/tickets',
  authenticate,
  allowRoles('admin', 'animation'),
  tickets.list
);

// ==========================================
// USERS
// ==========================================

router.get(
  '/users',
  authenticate,
  allowRoles('admin'),
  users.list
);

router.post(
  '/users',
  authenticate,
  allowRoles('admin'),
  users.create
);

router.patch(
  '/users/:id/status',
  authenticate,
  allowRoles('admin'),
  users.setStatus
);

module.exports = router;





