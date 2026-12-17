
const controllers = {
  auth: {
    file: './controllers/authController',
    functions: ['login', 'profile']
  },
  students: {
    file: './controllers/studentController',
    functions: ['list', 'create', 'update', 'remove']
  },
  academic: {
    file: './controllers/academicController',
    functions: ['years', 'terms', 'levels', 'combinations']
  },
  attendance: {
    file: './controllers/attendanceController',
    functions: ['list', 'save']
  },
  materialsChecking: {
    file: './controllers/materialsCheckingController',
    functions: ['financeMines', 'list', 'save']
  },
  tickets: {
    file: './controllers/ticketsController',
    functions: ['financeList', 'list']
  },
  users: {
    file: './controllers/userController',
    functions: ['list', 'create', 'setStatus']
  },
  publicController: {
    file: './controllers/publicController',
    functions: ['academic', 'statistics', 'materials', 'tickets']
  },
  parentAgreement: {
    file: './controllers/parentAgreementController',
    functions: [
      'verifyStudent',
      'submitAgreement',
      'listAgreements',
      'getAgreementLetter',
      'reviewAgreement'
    ]
  },
  parentCommitment: {
    file: './controllers/parentCommitmentController',
    functions: [
      'importApproved',
      'listCommitments',
      'updatePayment'
    ]
  },
  announcements: {
    file: './controllers/announcementController',
    functions: [
      'publicList',
      'list',
      'create',
      'update',
      'updateStatus'
    ]
  },
  nextTermMaterials: {
    file: './controllers/nextTermMaterialsController',
    functions: [
      'publicDocument',
      'downloadDocument',
      'uploadDocument'
    ]
  }
};

let hasErrors = false;

console.log('\n========== SIMS ROUTE CHECK ==========\n');

for (const [name, config] of Object.entries(controllers)) {
  try {
    const controller = require(config.file);

    const missing = config.functions.filter(
      (fn) => typeof controller[fn] !== 'function'
    );

    if (missing.length) {
      hasErrors = true;
      console.log(`❌ ${name}: MISSING ${missing.join(', ')}`);
    } else {
      console.log(`✅ ${name}: All required functions exist`);
    }
  } catch (error) {
    hasErrors = true;
    console.log(`❌ ${name}: Could not load controller`);
    console.log(error.message);
  }
}

console.log('\n========== MIDDLEWARE CHECK ==========\n');

try {
  const authMiddleware = require('./middleware/auth');

  for (const fn of ['authenticate', 'allowRoles']) {
    if (typeof authMiddleware[fn] === 'function') {
      console.log(`✅ auth.${fn}`);
    } else {
      hasErrors = true;
      console.log(`❌ auth.${fn} is missing`);
    }
  }
} catch (error) {
  hasErrors = true;
  console.log('❌ Could not load auth middleware:', error.message);
}

try {
  const upload = require('./middleware/parentAgreementUpload');

  if (typeof upload.single === 'function') {
    console.log('✅ parentAgreementUpload.single');
  } else {
    hasErrors = true;
    console.log('❌ parentAgreementUpload.single is missing');
  }
} catch (error) {
  hasErrors = true;
  console.log('❌ Could not load parentAgreementUpload:', error.message);
}

try {
  const upload = require('./middleware/nextTermMaterialsUpload');

  if (upload.upload && typeof upload.upload.single === 'function') {
    console.log('✅ nextTermMaterialsUpload.single');
  } else {
    hasErrors = true;
    console.log('❌ nextTermMaterialsUpload.single is missing');
  }
} catch (error) {
  hasErrors = true;
  console.log('❌ Could not load nextTermMaterialsUpload:', error.message);
}

console.log('\n=====================================');

if (hasErrors) {
  console.log('RESULT: Problems found. Check the missing exports above.');
  process.exitCode = 1;
} else {
  console.log('RESULT: All checked exports exist.');
}
