/**
 * Seed — Populates 4 Indian doctors (2M/2F), 35 patients, 1 doctor user, and 150 appointments
 * Owner: M02, M07 | Used by: npm run seed
 */
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { mongoUri } = require('../config');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

const DOCTORS = [
  { name: 'Dr. Rohan Shah', specialization: 'Cardiologist', consultationFee: 1500, isAvailable: true },
  { name: 'Dr. Vikram Deshmukh', specialization: 'Orthopedic Surgeon', consultationFee: 1200, isAvailable: true },
  { name: 'Dr. Asha Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Neha Patel', specialization: 'Dermatologist', consultationFee: 900, isAvailable: false },
];

const PATIENT_NAMES = [
  'Aarav Sharma', 'Vivaan Verma', 'Aditya Kulkarni', 'Vihaan Joshi', 'Arjun Nair',
  'Sai Iyer', 'Reyansh Reddy', 'Krishna Rao', 'Ishaan Menon', 'Kabir Malhotra',
  'Ananya Gupta', 'Diya Kapoor', 'Saanvi Chatterjee', 'Myra Banerjee', 'Aadhya Deshpande',
  'Ira Sengupta', 'Meera Pillai', 'Kavya Subramanian', 'Riya Choudhary', 'Navya Agarwal',
  'Rohan Bhatia', 'Karan Saxena', 'Siddharth Tiwari', 'Manish Mishra', 'Pranav Kulkarni',
  'Tanvi Hegde', 'Nisha Gokhale', 'Pooja Shetty', 'Shruti Bansal', 'Sneha Trivedi',
  'Devansh Parekh', 'Harshvardhan Parmar', 'Yash Chauhan', 'Nikhil Solanki', 'Zoya Khan',
];

function utcMidnightOffset(dayOffset) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset));
}

function buildScenarioPlan() {
  // Total = 150 appointments: 98 past history, 12 today active clinic, 40 upcoming (incl. 5 rebooked-over-cancelled pairs)
  const scenarios = [];

  // 1) Past history: 83 completed + 15 cancelled across -60..-1 days
  for (let i = 0; i < 98; i++) {
    const dayOffset = -60 + (i % 60);
    const status = i % 7 === 0 && scenarios.filter((s) => s.status === 'cancelled').length < 15
      ? 'cancelled'
      : 'completed';
    scenarios.push({ dayOffset, status, rebookPair: false });
  }

  // 2) Today (dayOffset = 0): mix of all 5 statuses across the clinic
  const todayStatuses = [
    'completed', 'completed', 'checked-in', 'checked-in', 'checked-in',
    'in-consultation', 'in-consultation', 'in-consultation',
    'booked', 'booked', 'booked', 'cancelled',
  ];
  for (const status of todayStatuses) {
    scenarios.push({ dayOffset: 0, status, rebookPair: false });
  }

  // 3) Future (+1..+21 days): 5 cancelled+rebooked pairs (10 records) + 25 booked + 5 cancelled = 40 records
  for (let i = 0; i < 5; i++) {
    const dayOffset = 2 + i * 3;
    scenarios.push({ dayOffset, status: 'cancelled', rebookPair: true, pairId: i });
    scenarios.push({ dayOffset, status: 'booked', rebookPair: true, pairId: i });
  }
  for (let i = 0; i < 30; i++) {
    const dayOffset = 1 + (i % 21);
    const status = i % 6 === 0 ? 'cancelled' : 'booked';
    scenarios.push({ dayOffset, status, rebookPair: false });
  }

  return scenarios; // 98 + 12 + 40 = 150
}

(async () => {
  const doctorEmail = (process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.test').toLowerCase();
  const doctorPassword = process.env.SEED_DOCTOR_PASSWORD;
  const patientPassword = process.env.SEED_PATIENT_PASSWORD || doctorPassword;
  if (!doctorPassword) {
    console.error('Set SEED_DOCTOR_PASSWORD in .env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  await Appointment.syncIndexes();

  // Reset doctors, seeded doctor user, seeded patients, and appointments cleanly
  await Promise.all([
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({ role: 'patient' }),
    User.deleteOne({ email: doctorEmail }),
  ]);

  const doctors = await Doctor.insertMany(DOCTORS);
  const [doctorHash, patientHash] = await Promise.all([
    bcrypt.hash(doctorPassword, 10),
    bcrypt.hash(patientPassword, 10),
  ]);

  await User.create({
    name: 'Seed Doctor',
    email: doctorEmail,
    password: doctorHash,
    phone: '9800000001',
    role: 'doctor',
  });

  const patientDocs = PATIENT_NAMES.map((rawName, idx) => {
    const cleanName = rawName.replace(/([a-z])([A-Z])/g, '$1 $2');
    const slug = cleanName.toLowerCase().replace(/\s+/g, '.');
    return {
      name: cleanName,
      email: `${slug}${idx + 1}@medislot.test`,
      password: patientHash,
      phone: `98765432${String(idx + 1).padStart(2, '0')}`,
      role: 'patient',
    };
  });
  const patients = await User.insertMany(patientDocs);

  // Distribute 150 appointments across 35 patients (first 10 get 5, next 25 get 4 => 50 + 100 = 150)
  const patientOrder = [];
  patients.forEach((p, idx) => {
    const count = idx < 10 ? 5 : 4;
    for (let k = 0; k < count; k++) patientOrder.push(p);
  });

  const scenarios = buildScenarioPlan();
  const occupiedSlots = new Set(); // tracks active (non-cancelled) doctor+date+timeSlot keys
  const pairSlotMap = new Map();
  const baseTs = Date.now();
  const appointments = [];

  for (let i = 0; i < scenarios.length; i++) {
    const sc = scenarios[i];
    const patient = patientOrder[i];
    const doctorIdx = sc.rebookPair ? sc.pairId % doctors.length : i % doctors.length;
    const doctor = doctors[doctorIdx];
    const visitType = i % 3 === 0 ? 'video' : 'in-person';
    const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;

    let dayOffset = sc.dayOffset;
    let date = utcMidnightOffset(dayOffset);
    let slotIdx = i % TIME_SLOTS.length;
    let timeSlot = TIME_SLOTS[slotIdx];

    if (sc.rebookPair && pairSlotMap.has(sc.pairId)) {
      const shared = pairSlotMap.get(sc.pairId);
      date = shared.date;
      timeSlot = shared.timeSlot;
    } else {
      // Find a free slot for active bookings so there are zero unintended active clashes
      let attempts = 0;
      while (occupiedSlots.has(`${doctor._id}|${date.toISOString()}|${timeSlot}`) && attempts < 200) {
        slotIdx = (slotIdx + 1) % TIME_SLOTS.length;
        if (slotIdx === 0) {
          dayOffset += dayOffset < 0 ? -1 : 1;
          date = utcMidnightOffset(dayOffset);
        }
        timeSlot = TIME_SLOTS[slotIdx];
        attempts++;
      }
      if (sc.rebookPair) {
        pairSlotMap.set(sc.pairId, { date, timeSlot });
      }
    }

    if (sc.status !== 'cancelled') {
      occupiedSlots.add(`${doctor._id}|${date.toISOString()}|${timeSlot}`);
    }

    appointments.push({
      appointmentNo: `MS${baseTs + i}${String(1000 + (i * 37) % 9000)}`,
      patientId: patient._id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
      status: sc.status,
    });
  }

  const inserted = await Appointment.insertMany(appointments);

  const byStatus = inserted.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {});
  const byDoctor = inserted.reduce((acc, a) => {
    const d = doctors.find((x) => String(x._id) === String(a.doctorId));
    acc[d.name] = (acc[d.name] || 0) + 1;
    return acc;
  }, {});
  const byVisit = inserted.reduce((acc, a) => { acc[a.visitType] = (acc[a.visitType] || 0) + 1; return acc; }, {});

  console.log(`[SEED] Doctors: ${doctors.length} | Patients: ${patients.length} | Appointments: ${inserted.length}`);
  console.log('[SEED] By doctor:', byDoctor);
  console.log('[SEED] By status:', byStatus);
  console.log('[SEED] By visitType:', byVisit);
  console.log(`[SEED] Sample patient login: ${patients[0].email}`);
  console.log(`[SEED] Sample doctor login: ${doctorEmail}`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
