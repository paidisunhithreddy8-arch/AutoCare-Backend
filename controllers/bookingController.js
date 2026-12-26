const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');

const VALID_STATUSES = ['pending', 'in-progress', 'completed', 'cancelled'];

// Creates a service booking for a vehicle owned by the user (or any vehicle for admins)
async function createBooking(req, res, next) {
  try {
    const { vehicle, serviceType, date } = req.body;
    if (!vehicle || !serviceType || !date) {
      return res.status(400).json({ message: 'Vehicle, serviceType, and date are required' });
    }
    const foundVehicle = await Vehicle.findById(vehicle);
    if (!foundVehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (foundVehicle.owner.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only book service for your own vehicle' });
    }
    const booking = await Booking.create({ user: req.user._id, vehicle, serviceType, date });
    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
}

// Returns the user's own bookings, or all bookings if the user is an admin
async function getBookings(req, res, next) {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
    const bookings = await Booking.find(filter)
      .populate('user', 'name email')
      .populate('vehicle', 'make model plateNumber year')
      .sort({ createdAt: -1 });
    res.status(200).json(bookings);
  } catch (err) {
    next(err);
  }
}

// Returns one booking if the requester created it or is an admin
async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate('vehicle', 'make model plateNumber year');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

// Updates a booking's details or status if the requester created it or is an admin
async function updateBooking(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    const { serviceType, date, status } = req.body;
    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid status value' });
    }
    if (serviceType !== undefined) booking.serviceType = serviceType;
    if (date !== undefined) booking.date = date;
    if (status !== undefined) booking.status = status;
    await booking.save();
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

module.exports = { createBooking, getBookings, getBookingById, updateBooking };
