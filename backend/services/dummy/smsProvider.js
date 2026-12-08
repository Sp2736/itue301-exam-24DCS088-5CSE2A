/**
 * SmsProvider — Simulated SMS gateway logging masked phone numbers
 * Owner: A06 | Used by: reminderListener, notificationListener
 */
const crypto = require('crypto');
const { dummySmsDelayMs } = require('../../config');

function maskPhone(phone) {
  const s = String(phone || '');
  return s.length >= 4 ? `******${s.slice(-4)}` : '******';
}

/**
 * Simulate sending an SMS. Numbers ending in '0000' fail so retry/dead-letter can be tested.
 * @param {{ to: string, message: string, delayMs?: number }} input
 * @returns {Promise<{ id: string }>}
 */
exports.send = async ({ to, message, delayMs = dummySmsDelayMs }) => {
  await new Promise((r) => setTimeout(r, delayMs));
  const masked = maskPhone(to);
  if (String(to || '').endsWith('0000')) {
    console.log(`[DUMMY-SMS] FAILED to=${masked} msg="${message}"`);
    throw new Error('SMS delivery failed (simulated)');
  }
  const id = `DUMMY-SMS-${crypto.randomUUID().slice(0, 8)}`;
  console.log(`[DUMMY-SMS] id=${id} to=${masked} msg="${message}"`);
  return { id };
};

exports.maskPhone = maskPhone;
