const Vehicle = require('../models/Vehicle');

// Adds a new vehicle owned by the currently logged-in user
async function createVehicle(req, res, next) {
  try {
    const { make, model, plateNumber, year } = req.body;
    if (!make || !model || !plateNumber || !year) {
      return res.status(400).json({ message: 'Make, model, plateNumber, and year are required' });
    }
    const vehicle = await Vehicle.create({ owner: req.user._id, make, model, plateNumber, year });
    res.status(201).json(vehicle);
  } catch (err) {
    next(err);
  }
}

// Lists the user's own vehicles, or all vehicles if the user is an admin
async function getVehicles(req, res, next) {
  try {
    const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
    const vehicles = await Vehicle.find(filter).populate('owner', 'name email role');
    res.status(200).json(vehicles);
  } catch (err) {
    next(err);
  }
}

// Updates a vehicle if the requester is its owner or an admin
async function updateVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (vehicle.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { make, model, plateNumber, year } = req.body;
    if (make !== undefined) vehicle.make = make;
    if (model !== undefined) vehicle.model = model;
    if (plateNumber !== undefined) vehicle.plateNumber = plateNumber;
    if (year !== undefined) vehicle.year = year;
    await vehicle.save();
    res.status(200).json(vehicle);
  } catch (err) {
    next(err);
  }
}

// Deletes a vehicle if the requester is its owner or an admin
async function deleteVehicle(req, res, next) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (vehicle.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    await vehicle.deleteOne();
    res.status(200).json({ message: 'Vehicle deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { createVehicle, getVehicles, updateVehicle, deleteVehicle };
