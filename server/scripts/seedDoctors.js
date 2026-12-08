const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const doctorsData = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Medicine',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Cardiology',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Deshmukh',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    await Doctor.deleteMany({});
    const insertedDoctors = await Doctor.insertMany(doctorsData);
    console.log(`Seeded ${insertedDoctors.length} doctors into medslot.doctors`);

    const doctorEmail = 'doctor@medslot.com';
    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      const hashedPassword = await bcrypt.hash('Doctor@123', 10);
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: hashedPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log('Seeded demo doctor account: doctor@medslot.com / Doctor@123');
    } else {
      console.log('Demo doctor account already exists: doctor@medslot.com');
    }

    await mongoose.connection.close();
    console.log('Database seeding completed.');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exit(1);
  }
};

seedDatabase();

