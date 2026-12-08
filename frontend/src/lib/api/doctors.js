/**
 * DoctorsAPI — Doctor listing and availability toggle client functions
 * Owner: M02 | Used by: useDoctors, DoctorPanel
 */
import { request, USE_MOCKS } from './request';
import { delay, mockDoctors } from './mockDb';

export async function listDoctors() {
  if (USE_MOCKS) { await delay(); return { success: true, data: mockDoctors.map((d) => ({ ...d })) }; }
  return request('/api/v1/doctors', { auth: false });
}

export async function toggleAvailability(id) {
  if (USE_MOCKS) {
    await delay();
    const d = mockDoctors.find((x) => x._id === id);
    d.isAvailable = !d.isAvailable;
    return { success: true, data: { ...d } };
  }
  return request(`/api/v1/doctors/${id}`, { method: 'PATCH' });
}
