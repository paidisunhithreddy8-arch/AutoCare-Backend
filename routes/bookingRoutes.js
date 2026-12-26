const express = require('express');
const protect = require('../middleware/authMiddleware');
const {
  createBooking,
  getBookings,
  getBookingById,
  updateBooking,
} = require('../controllers/bookingController');

const router = express.Router();

// All booking routes require a valid JWT token
router.use(protect);
router.post('/', createBooking);
router.get('/', getBookings);
router.get('/:id', getBookingById);
router.patch('/:id', updateBooking);

module.exports = router;
