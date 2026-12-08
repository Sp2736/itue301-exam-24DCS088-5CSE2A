/**
 * MockDB — In-memory doctors and appointments used when VITE_USE_MOCKS=true
 * Owner: M01 | Used by: lib/api/*
 */
export const delay = (ms = 400) => new Promise((r) => setTimeout(r, ms));

export const mockDoctors = [
  { _id: 'd1', name: 'Dr. Asha Mehta', specialization: 'General Physician', consultationFee: 500, isAvailable: true },
  { _id: 'd2', name: 'Dr. Rohan Shah', specialization: 'Dermatologist', consultationFee: 800, isAvailable: true },
  { _id: 'd3', name: 'Dr. Neha Patel', specialization: 'Paediatrician', consultationFee: 650, isAvailable: false },
];

export const mockAppointments = [
  { _id: 'a1', appointmentNo: 'MS1700000000001', doctorId: { _id: 'd1', name: 'Dr. Asha Mehta', specialization: 'General Physician' }, date: '2026-12-15T00:00:00.000Z', timeSlot: '10:00', visitType: 'in-person', fee: 500, status: 'booked' },
  { _id: 'a2', appointmentNo: 'MS1700000000002', doctorId: { _id: 'd2', name: 'Dr. Rohan Shah', specialization: 'Dermatologist' }, date: '2026-12-10T00:00:00.000Z', timeSlot: '11:30', visitType: 'video', fee: 640, status: 'checked-in' },
  { _id: 'a3', appointmentNo: 'MS1700000000003', doctorId: { _id: 'd1', name: 'Dr. Asha Mehta', specialization: 'General Physician' }, date: '2026-11-20T00:00:00.000Z', timeSlot: '09:30', visitType: 'in-person', fee: 500, status: 'completed' },
  { _id: 'a4', appointmentNo: 'MS1700000000004', doctorId: { _id: 'd2', name: 'Dr. Rohan Shah', specialization: 'Dermatologist' }, date: '2026-11-05T00:00:00.000Z', timeSlot: '12:00', visitType: 'in-person', fee: 800, status: 'cancelled' },
];
