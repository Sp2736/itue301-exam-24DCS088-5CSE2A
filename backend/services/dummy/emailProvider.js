/**
 * EmailProvider — Simulated email provider logging [DUMMY-EMAIL] messages
 * Owner: A02, A06 | Used by: passwordResetService
 */
const crypto = require('crypto');

/**
 * Simulate sending an email without external network calls.
 * @param {{ to: string, subject: string, text: string }} input
 * @returns {Promise<{ id: string }>}
 */
exports.send = async ({ to, subject, text }) => {
  const id = `DUMMY-MAIL-${crypto.randomUUID().slice(0, 8)}`;
  console.log(`[DUMMY-EMAIL] id=${id} to=${to} subject="${subject}" body="${text}"`);
  return { id };
};
