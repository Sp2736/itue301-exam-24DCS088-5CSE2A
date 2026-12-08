/**
 * Seed — Populates 12 doctors (3 linked), 80 patients, 400 appointments, payments, and notifications
 * Owner: M02, M07, A01-A08 | Used by: npm run seed
 */
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { mongoUri } = require('../config');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const { makeSlotLock } = require('../services/appointmentService');

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

// Alphabetically Dr. Asha Mehta is first available doctor (linked to SEED_DOCTOR_EMAIL)
const DOCTORS = [
  { name: 'Dr. Asha Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true, linkKey: 'mainDoctor' },
  { name: 'Dr. Bhavesh Rana', specialization: 'Pediatrician', consultationFee: 700, isAvailable: true },
  { name: 'Dr. Devika Menon', specialization: 'Gynecologist', consultationFee: 1100, isAvailable: true },
  { name: 'Dr. Harshita Nair', specialization: 'Ophthalmologist', consultationFee: 850, isAvailable: true },
  { name: 'Dr. Ishan Kulkarni', specialization: 'ENT Specialist', consultationFee: 750, isAvailable: true },
  { name: 'Dr. Kavita Iyer', specialization: 'Neurologist', consultationFee: 1600, isAvailable: true },
  { name: 'Dr. Manan Chawla', specialization: 'Dentist', consultationFee: 600, isAvailable: true },
  { name: 'Dr. Neha Patel', specialization: 'Dermatologist', consultationFee: 900, isAvailable: false },
  { name: 'Dr. Pallavi Deshpande', specialization: 'Endocrinologist', consultationFee: 1300, isAvailable: true },
  { name: 'Dr. Rohan Shah', specialization: 'Cardiologist', consultationFee: 1500, isAvailable: true, linkKey: 'rohan' },
  { name: 'Dr. Siddharth Bose', specialization: 'Psychiatrist', consultationFee: 1400, isAvailable: false },
  { name: 'Dr. Vikram Deshmukh', specialization: 'Orthopedic Surgeon', consultationFee: 1200, isAvailable: true, linkKey: 'vikram' },
];

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Krishna', 'Ishaan', 'Kabir',
  'Ananya', 'Diya', 'Saanvi', 'Myra', 'Aadhya', 'Ira', 'Meera', 'Kavya', 'Riya', 'Navya',
  'Rohan', 'Karan', 'Siddharth', 'Manish', 'Pranav', 'Tanvi', 'Nisha', 'Pooja', 'Shruti', 'Sneha',
  'Devansh', 'Harshvardhan', 'Yash', 'Nikhil', 'Zoya', 'Kunal', 'Aditi', 'Nandini', 'Gaurav', 'Tanya',
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Kulkarni', 'Joshi', 'Nair', 'Iyer', 'Reddy', 'Rao', 'Menon', 'Malhotra',
  'Gupta', 'Kapoor', 'Chatterjee', 'Banerjee', 'Deshpande', 'Sengupta', 'Pillai', 'Subramanian', 'Choudhary', 'Agarwal',
  'Bhatia', 'Saxena', 'Tiwari', 'Mishra', 'Hegde', 'Gokhale', 'Shetty', 'Bansal', 'Trivedi', 'Parekh',
  'Parmar', 'Chauhan', 'Solanki', 'Khan', 'Mehta', 'Patel', 'Bhatt', 'Desai', 'Sinha', 'Kamat',
];

function utcMidnightOffset(dayOffset) {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + dayOffset));
}

function buildScenarioPlan() {
  const scenarios = [];
  // 1) Patient #0 showcase: 14 appointments covering all 5 statuses & both visit types
  const showcase = [
    { dayOffset: 5, status: 'booked', forcePatient0: true, unpaidShowcase: true, visitType: 'in-person' },
    { dayOffset: 3, status: 'booked', forcePatient0: true, unpaidShowcase: true, visitType: 'video' },
    { dayOffset: 2, status: 'booked', forcePatient0: true, visitType: 'in-person' },
    { dayOffset: 0, status: 'booked', forcePatient0: true, forceDocIdx: 0, visitType: 'video' },
    { dayOffset: 0, status: 'checked-in', forcePatient0: true, forceDocIdx: 0, visitType: 'in-person' },
    { dayOffset: 0, status: 'checked-in', forcePatient0: true, visitType: 'video' },
    { dayOffset: 0, status: 'in-consultation', forcePatient0: true, forceDocIdx: 0, visitType: 'in-person' },
    { dayOffset: -1, status: 'in-consultation', forcePatient0: true, visitType: 'video' },
    { dayOffset: -2, status: 'in-consultation', forcePatient0: true, visitType: 'in-person' },
    { dayOffset: -4, status: 'completed', forcePatient0: true, visitType: 'video' },
    { dayOffset: -9, status: 'completed', forcePatient0: true, visitType: 'in-person' },
    { dayOffset: -15, status: 'completed', forcePatient0: true, visitType: 'video' },
    { dayOffset: -3, status: 'cancelled', forcePatient0: true, visitType: 'in-person' },
    { dayOffset: 4, status: 'cancelled', forcePatient0: true, visitType: 'video' },
  ];
  scenarios.push(...showcase);

  // 2) Today's clinic queue (24 more -> ~28 total today across all doctors, 9 on Dr. Asha Mehta)
  const todayStatuses = ['booked', 'checked-in', 'in-consultation', 'completed', 'booked', 'checked-in', 'in-consultation', 'cancelled'];
  for (let i = 0; i < 24; i++) {
    scenarios.push({ dayOffset: 0, status: todayStatuses[i % todayStatuses.length], forceDocIdx: i < 7 ? 0 : undefined });
  }

  // 3) Last 7 days daily trend (days -6..-1) so Admin 7-day chart is rich
  for (let d = -6; d <= -1; d++) {
    const perDay = 8 + Math.abs(d);
    for (let k = 0; k < perDay; k++) {
      scenarios.push({ dayOffset: d, status: k % 7 === 0 ? 'cancelled' : 'completed' });
    }
  }

  // 4) Deeper past history (-60..-7): 190 records
  for (let i = 0; i < 190; i++) {
    const dayOffset = -60 + (i % 54);
    scenarios.push({ dayOffset, status: i % 8 === 0 ? 'cancelled' : 'completed' });
  }

  // 5) Cancelled + rebooked slot pairs (6 pairs = 12 records)
  for (let i = 0; i < 6; i++) {
    const dayOffset = 2 + i * 2;
    scenarios.push({ dayOffset, status: 'cancelled', rebookPair: true, pairId: i });
    scenarios.push({ dayOffset, status: 'booked', rebookPair: true, pairId: i });
  }

  // 6) Upcoming future bookings (+1..+25): fill cleanly up to 400 total
  const remaining = Math.max(0, 400 - scenarios.length);
  for (let i = 0; i < remaining; i++) {
    scenarios.push({ dayOffset: 1 + (i % 25), status: i % 6 === 0 ? 'cancelled' : 'booked' });
  }
  return scenarios;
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
  await Promise.all([Appointment.syncIndexes(), Payment.syncIndexes()]);

  await Promise.all([
    Notification.deleteMany({}),
    Payment.deleteMany({}),
    Appointment.deleteMany({}),
    Doctor.deleteMany({}),
    User.deleteMany({ role: { $in: ['patient', 'doctor'] } }),
  ]);

  const [doctorHash, patientHash] = await Promise.all([
    bcrypt.hash(doctorPassword, 10),
    bcrypt.hash(patientPassword, 10),
  ]);

  const doctorUsers = await User.insertMany([
    { name: 'Dr. Asha Mehta (Account)', email: doctorEmail, password: doctorHash, phone: '9800000001', role: 'doctor' },
    { name: 'Dr. Rohan Shah (Account)', email: 'rohan.shah@medislot.test', password: doctorHash, phone: '9800000002', role: 'doctor' },
    { name: 'Dr. Vikram Deshmukh (Account)', email: 'vikram.deshmukh@medislot.test', password: doctorHash, phone: '9800000003', role: 'doctor' },
  ]);
  const linkMap = { mainDoctor: doctorUsers[0]._id, rohan: doctorUsers[1]._id, vikram: doctorUsers[2]._id };

  const doctors = await Doctor.insertMany(DOCTORS.map(({ linkKey, ...rest }) => (
    linkKey ? { ...rest, userId: linkMap[linkKey] } : rest
  )));

  const patientDocs = Array.from({ length: 80 }, (_, idx) => {
    const first = FIRST_NAMES[idx % FIRST_NAMES.length];
    const last = LAST_NAMES[(idx + Math.floor(idx / FIRST_NAMES.length) * 7) % LAST_NAMES.length];
    const name = `${first} ${last}`;
    const slug = `${first}.${last}`.toLowerCase();
    return {
      name,
      email: `${slug}${idx + 1}@medislot.test`,
      password: patientHash,
      phone: `987654${String(1000 + idx).padStart(4, '0')}`,
      role: 'patient',
    };
  });
  const patients = await User.insertMany(patientDocs);

  const scenarios = buildScenarioPlan();
  const occupiedSlots = new Set();
  const pairSlotMap = new Map();
  const baseTs = Date.now();
  const appointments = [];

  for (let i = 0; i < scenarios.length; i++) {
    const sc = scenarios[i];
    const patient = sc.forcePatient0 ? patients[0] : patients[1 + (i % (patients.length - 1))];
    const doctorIdx = sc.forceDocIdx ?? (sc.rebookPair ? sc.pairId % doctors.length : i % doctors.length);
    const doctor = doctors[doctorIdx];
    const visitType = sc.visitType || (i % 3 === 0 ? 'video' : 'in-person');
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
      let attempts = 0;
      while (occupiedSlots.has(`${doctor._id}|${date.toISOString()}|${timeSlot}`) && attempts < 240) {
        slotIdx = (slotIdx + 1) % TIME_SLOTS.length;
        if (slotIdx === 0) {
          dayOffset += dayOffset < 0 ? -1 : 1;
          date = utcMidnightOffset(dayOffset);
        }
        timeSlot = TIME_SLOTS[slotIdx];
        attempts++;
      }
      if (sc.rebookPair) pairSlotMap.set(sc.pairId, { date, timeSlot });
    }

    const active = sc.status !== 'cancelled';
    if (active) occupiedSlots.add(`${doctor._id}|${date.toISOString()}|${timeSlot}`);

    appointments.push({
      appointmentNo: `MS${baseTs + i}${String(1000 + (i * 37) % 9000)}`,
      patientId: patient._id,
      doctorId: doctor._id,
      date,
      timeSlot,
      visitType,
      fee,
      status: sc.status,
      ...(active ? { slotLock: makeSlotLock(doctor._id, date, timeSlot) } : {}),
    });
  }

  const inserted = await Appointment.insertMany(appointments);

  // Build Payment records for realistic revenue/refund metrics and patient PaymentBadges
  const methods = ['card', 'upi', 'cash-at-clinic'];
  const paymentDocs = [];
  for (let i = 0; i < inserted.length; i++) {
    const a = inserted[i];
    const sc = scenarios[i];
    if (sc.unpaidShowcase) continue;
    const method = methods[i % methods.length];
    if (['completed', 'in-consultation', 'checked-in'].includes(a.status)) {
      paymentDocs.push({
        appointmentId: a._id, patientId: a.patientId, amount: a.fee, method, status: 'paid',
        transactionId: `TXN${baseTs + i}`, last4: method === 'card' ? '4242' : undefined, paidAt: a.date,
      });
    } else if (a.status === 'cancelled' && i % 2 === 0) {
      paymentDocs.push({
        appointmentId: a._id, patientId: a.patientId, amount: a.fee, method, status: 'refunded',
        transactionId: `TXN${baseTs + i}`, refundedAt: new Date(),
      });
    } else if (a.status === 'booked' && i % 3 !== 0) {
      const status = i % 9 === 0 ? 'failed' : (method === 'cash-at-clinic' ? 'pending' : 'paid');
      paymentDocs.push({
        appointmentId: a._id, patientId: a.patientId, amount: a.fee, method, status,
        transactionId: status === 'paid' ? `TXN${baseTs + i}` : undefined,
        failureReason: status === 'failed' ? 'Simulated card declined' : undefined,
        paidAt: status === 'paid' ? new Date() : undefined,
      });
    }
  }
  const insertedPayments = await Payment.insertMany(paymentDocs);

  // Build Notification records across patients + sample patient & doctor inboxes
  const patientById = new Map(patients.map((p) => [String(p._id), p]));
  const notifDocs = [];
  for (let i = 0; i < inserted.length; i++) {
    const a = inserted[i];
    const p = patientById.get(String(a.patientId));
    const isPatient0 = String(a.patientId) === String(patients[0]._id);
    if (!isPatient0 && i % 2 !== 0) continue;
    const channel = i % 3 === 0 ? 'sms' : i % 3 === 1 ? 'email' : 'in-app';
    const isRead = isPatient0 ? i >= 5 : i % 4 !== 0;
    notifDocs.push({
      userId: a.patientId,
      channel,
      type: a.status === 'cancelled' ? 'appointment-cancelled' : 'appointment-booked',
      title: a.status === 'cancelled' ? `Cancelled ${a.appointmentNo}` : `Booked ${a.appointmentNo}`,
      body: `Visit at ${a.timeSlot} (${a.visitType}) — status: ${a.status}.`,
      to: channel === 'sms' ? `******${(p?.phone || '0000').slice(-4)}` : p?.email,
      status: 'sent',
      attempts: 1,
      isRead,
      sentAt: new Date(),
    });
  }
  for (let k = 0; k < 6; k++) {
    notifDocs.push({
      userId: doctorUsers[0]._id,
      channel: k % 2 === 0 ? 'in-app' : 'email',
      type: 'appointment-booked',
      title: `Queue update #${k + 1}`,
      body: `Patient scheduled in today's clinic queue (${TIME_SLOTS[k]}).`,
      to: doctorEmail,
      status: 'sent',
      attempts: 1,
      isRead: k >= 3,
      sentAt: new Date(),
    });
  }
  const insertedNotifications = await Notification.insertMany(notifDocs);

  console.log(`[SEED] Doctors: ${doctors.length} (3 linked) | Patients: ${patients.length} | Appointments: ${inserted.length} | Payments: ${insertedPayments.length} | Notifications: ${insertedNotifications.length}`);
  console.log(`[SEED] Sample patient login: ${patients[0].email}`);
  console.log(`[SEED] Sample doctor login: ${doctorEmail}`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
