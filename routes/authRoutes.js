const express = require('express');
const protect = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');
const { register, login, getAllUsers } = require('../controllers/authController');

const router = express.Router();

// Public authentication endpoints
router.post('/register', register);
router.post('/login', login);

// Admin-only endpoint to list all registered users (without passwords)
router.get('/users', protect, adminOnly, getAllUsers);

module.exports = router;
