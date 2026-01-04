// No backend validation - all validation handled on frontend
const noValidation = (req, res, next) => {
  next();
};

module.exports = {
  validateUserCreation: noValidation,
  validateLogin: noValidation,
  validatePasswordResetRequest: noValidation,
  validateOTPVerification: noValidation,
  validatePasswordReset: noValidation,
  validateUserUpdate: noValidation
};