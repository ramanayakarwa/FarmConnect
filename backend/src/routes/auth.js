const express = require('express');

const router = express.Router();
const limit=require('../middleware/authLimit');
router.use(require('./passwordReset'));

const {
  register,
  login,
  updateProfile,
} = require('../controllers/authController');

const authMiddleware = require('../middleware/auth');

// ========================================
// REGISTER
// POST /api/auth/register
// ========================================

router.post(
  '/register',
  limit, register
);

// ========================================
// LOGIN
// POST /api/auth/login
// ========================================

router.post(
  '/login',
  limit, login
);

// ========================================
// UPDATE PROFILE
// PUT /api/auth/profile
// ========================================

router.put(
  '/profile',
  authMiddleware,
  updateProfile
);

module.exports = router;