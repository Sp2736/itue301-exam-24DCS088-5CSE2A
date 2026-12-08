class AppError extends Error {
  constructor(status, message, messages) {
    super(message);
    this.status = status;
    this.messages = messages;
  }
}
module.exports = AppError;
