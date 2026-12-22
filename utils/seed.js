require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin already exists:', existingAdmin.email);
      process.exit(0);
    }

    const admin = await User.create({
      name: 'SDMS Admin',
      email: 'admin@sdms.com',
      password: 'Admin@123', // change this immediately after first login in production
      role: 'admin',
      phone: '9999999999',
      location: { city: 'Chennai', state: 'Tamil Nadu' },
      isVerified: true,
      verificationStatus: 'approved',
    });

    console.log('Admin account created:');
    console.log('Email: admin@sdms.com');
    console.log('Password: Admin@123');
    console.log('IMPORTANT: Change this password after first login.');

    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
