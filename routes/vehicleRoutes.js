const express = require('express');
const protect = require('../middleware/authMiddleware');
const {
  createVehicle,
  getVehicles,
  updateVehicle,
  deleteVehicle,
} = require('../controllers/vehicleController');

const router = express.Router();

// All vehicle routes require a valid JWT token
router.use(protect);
router.post('/', createVehicle);
router.get('/', getVehicles);
router.patch('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);

module.exports = router;
