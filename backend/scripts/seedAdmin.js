/**
 * SeedAdmin — Idempotent admin account seed and optional doctor-user linking
 * Owner: A01, A04 | Used by: npm run seed:admin
 */
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { mongoUri } = require('../config');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

(async () => {
  const email = (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;
  if (!email || !password) {
    console.error('Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD in .env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  const existing = await User.findOne({ email });
  if (!existing) {
    await User.create({
      name: 'Clinic Admin',
      email,
      password: await bcrypt.hash(password, 10),
      phone: '9800000000',
      role: 'admin',
      isActive: true,
    });
    console.log(`[SEED-ADMIN] Created admin user: ${email}`);
  } else {
    console.log(`[SEED-ADMIN] Admin user already exists: ${email}`);
  }

  // Link seeded doctor user to first unlinked doctor if not already linked
  const doctorEmail = (process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.test').toLowerCase();
  const doctorUser = await User.findOne({ email: doctorEmail, role: 'doctor' });
  if (doctorUser) {
    const alreadyLinked = await Doctor.findOne({ userId: doctorUser._id });
    if (!alreadyLinked) {
      const targetDoc = await Doctor.findOne({ userId: { $exists: false } }).sort({ name: 1 });
      if (targetDoc) {
        targetDoc.userId = doctorUser._id;
        await targetDoc.save();
        console.log(`[SEED-ADMIN] Linked ${doctorEmail} -> ${targetDoc.name}`);
      }
    }
  }

  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
