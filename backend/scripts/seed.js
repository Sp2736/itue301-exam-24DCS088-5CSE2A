const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { mongoUri } = require('../config');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
(async () => {
  await mongoose.connect(mongoUri);
  await Doctor.deleteMany({});
  await Doctor.insertMany([
    { name: 'Dr. Asha Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Rohan Shah', specialization: 'Cardiologist', consultationFee: 1500, isAvailable: true },
    { name: 'Dr. Neha Patel', specialization: 'Dermatologist', consultationFee: 900, isAvailable: false },
  ]);
  const email = (process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.test').toLowerCase();
  const password = process.env.SEED_DOCTOR_PASSWORD;
  if (!password) { console.error('Set SEED_DOCTOR_PASSWORD in .env'); process.exit(1); }
  await User.deleteOne({ email });
  await User.create({ name: 'Seed Doctor', email, password: await bcrypt.hash(password, 10), role: 'doctor' });
  console.log('[SEED] 3 doctors + 1 doctor user created');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
