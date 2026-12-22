require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

const getPrefix = (role) => {
  if (role === 'donor') return 'DON';
  if (role === 'ngo') return 'NGO';
  if (role === 'admin') return 'ADM';
  return 'USR';
};

const migrateRegistrationIds = async () => {
  try {
    await connectDB();

    const year = new Date().getFullYear();

    const users = await User.find({
      $or: [
        { registrationId: { $exists: false } },
        { registrationId: null },
        { registrationId: '' },
      ],
    }).sort({ createdAt: 1 });

    if (users.length === 0) {
      console.log('✅ All users already have registration IDs.');
      process.exit(0);
    }

    const counters = {
      donor: await User.countDocuments({
        role: 'donor',
        registrationId: { $exists: true, $ne: null, $ne: '' },
      }),
      ngo: await User.countDocuments({
        role: 'ngo',
        registrationId: { $exists: true, $ne: null, $ne: '' },
      }),
      admin: await User.countDocuments({
        role: 'admin',
        registrationId: { $exists: true, $ne: null, $ne: '' },
      }),
    };

    for (const user of users) {
      const role = user.role;
      counters[role] = (counters[role] || 0) + 1;

      const prefix = getPrefix(role);
      const registrationId = `${prefix}-${year}-${String(counters[role]).padStart(6, '0')}`;

      user.registrationId = registrationId;

      if (role === 'ngo') {
        if (!user.ngoDetails) user.ngoDetails = {};
        user.ngoDetails.registrationNumber = registrationId;
      }

      await user.save();

      console.log(`✅ ${user.name} (${role}) → ${registrationId}`);
    }

    console.log('🎉 Registration ID migration completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
};

migrateRegistrationIds();