/**
 * EscapeRegex — Safe search string sanitizer capped at 50 characters
 * Owner: A01 | Used by: admin search controllers
 */

/**
 * Trim, cap to 50 chars, and escape regex special characters.
 * @param {unknown} raw
 * @returns {string}
 */
function escapeRegex(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 50);
  return trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = escapeRegex;
