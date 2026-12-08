/**
 * AppointmentsAPI — Booking, patient listing, cancellation, and status advance clients
 * Owner: M03, M04, M05 | Used by: BookAppointmentPage, useMyAppointments, DoctorPanel
 */
import { request, USE_MOCKS } from './request';
import { delay, mockAppointments, mockDoctors } from './mockDb';

const NEXT = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' };

export async function bookAppointment({ doctorId, date, timeSlot, visitType }) {
  if (USE_MOCKS) {
    await delay();
    const doc = mockDoctors.find((d) => d._id === doctorId);
    const fee = visitType === 'video' ? Math.round(doc.consultationFee * 0.8) : doc.consultationFee;
    const appt = { _id: `a${Date.now()}`, appointmentNo: `MS${Date.now()}${Math.floor(Math.random() * 1000)}`,
      doctorId: { _id: doc._id, name: doc.name, specialization: doc.specialization },
      date: `${date}T00:00:00.000Z`, timeSlot, visitType, fee, status: 'booked' };
    mockAppointments.unshift(appt);
    return { success: true, data: appt };
  }
  return request('/api/v1/appointments', { method: 'POST', body: { doctorId, date, timeSlot, visitType } });
}

export async function getMyAppointments() {
  if (USE_MOCKS) { await delay(); return { success: true, data: mockAppointments.map((a) => ({ ...a })) }; }
  return request('/api/v1/appointments/my');
}

// :id is the appointment _id.
export async function cancelAppointment(id) {
  if (USE_MOCKS) {
    await delay();
    const a = mockAppointments.find((x) => x._id === id);
    a.status = 'cancelled';
    return { success: true, data: { ...a } };
  }
  return request(`/api/v1/appointments/${id}/cancel`, { method: 'PATCH' });
}

export async function advanceStatus(id) {
  if (USE_MOCKS) {
    await delay();
    const a = mockAppointments.find((x) => x._id === id);
    a.status = NEXT[a.status] || a.status;
    return { success: true, data: { ...a } };
  }
  return request(`/api/v1/appointments/${id}/status`, { method: 'PATCH' });
}
