const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

const generateAppointmentNo = () => {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
};

const createAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType } = req.body;
    const date = req.normalizedDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (!doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor is currently unavailable for bookings.',
      });
    }

    const existing = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor and date.',
      });
    }

    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointmentNo = generateAppointmentNo();

    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: date.toISOString().slice(0, 10),
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This time slot was just booked by another patient. Please choose another slot.',
      });
    }
    return next(error);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization consultationFee')
      .sort({ date: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

const getAllAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find()
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone')
      .sort({ date: -1, timeSlot: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (error) {
    return next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this appointment.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled.',
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization consultationFee');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status: nextStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID.',
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const expectedNext = NEXT_STATUS[appointment.status];
    if (!expectedNext || nextStatus !== expectedNext) {
      return res.status(400).json({
        success: false,
        message: expectedNext
          ? `Invalid status transition. '${appointment.status}' can only move to '${expectedNext}'.`
          : `Appointment with status '${appointment.status}' cannot be updated further.`,
      });
    }

    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
