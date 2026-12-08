/**
 * DoctorService — Doctor listing with node-cache and availability toggle
 * Owner: M02, M06 | Used by: routes/doctors
 */
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const AppError = require('../utils/AppError');
const { cache, DOCTORS_CACHE_KEY, DOCTORS_TTL_SECONDS } = require('../config/cache');

/**
 * List all doctors sorted by name, using in-memory cache with 60s TTL.
 * @returns {Promise<{ doctors: Array<object>, cacheStatus: 'HIT'|'MISS' }>}
 */
exports.list = async () => {
  const cached = cache.get(DOCTORS_CACHE_KEY);
  if (cached) {
    return { doctors: cached, cacheStatus: 'HIT' };
  }
  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_CACHE_KEY, doctors, DOCTORS_TTL_SECONDS);
  return { doctors, cacheStatus: 'MISS' };
};

/**
 * Toggle a doctor's availability and invalidate the doctors cache.
 * @param {string} id - Doctor MongoDB ObjectId
 * @returns {Promise<object>} Updated doctor document
 * @throws {AppError} 400 on invalid id, 404 if doctor not found
 */
exports.toggle = async (id, user) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, 'Invalid doctor id');
  const d = await Doctor.findById(id);
  if (!d) throw new AppError(404, 'Doctor not found');
  if (d.userId && user && user.role !== 'admin' && String(d.userId) !== String(user.id)) {
    throw new AppError(403, 'Forbidden');
  }
  d.isAvailable = !d.isAvailable;
  await d.save();
  cache.del(DOCTORS_CACHE_KEY);
  return d;
};
