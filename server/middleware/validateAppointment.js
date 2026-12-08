const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS } = require('../models/Appointment');

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

const normalizeToMidnightUTC = (dateInput) => {
  if (!dateInput) return null;
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
};

const validateAppointment = (req, res, next) => {
  const { doctorId, date, timeSlot, visitType } = req.body;

  if (!doctorId || !mongoose.Types.ObjectId.isValid(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required.',
    });
  }

  const normalizedDate = normalizeToMidnightUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid appointment date is required.',
    });
  }

  const now = new Date();
  const todayMidnightUTC = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );

  if (normalizedDate < todayMidnightUTC) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past.',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `Invalid timeSlot. Allowed slots: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (!visitType || !ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid visitType. Allowed values: in-person, video.',
    });
  }

  req.normalizedDate = normalizedDate;
  return next();
};

module.exports = validateAppointment;
