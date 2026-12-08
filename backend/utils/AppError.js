/**
 * AppError — Operational HTTP error with status code and optional validation message list
 * Owner: M01 | Used by: services/*, middleware/errorHandler
 */
class AppError extends Error {
  constructor(status, message, messages) {
    super(message);
    this.status = status;
    this.messages = messages;
  }
}
module.exports = AppError;
