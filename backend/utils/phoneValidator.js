/**
 * Validates an Indian mobile number: 10 digits starting with 6-9, optional +91 prefix.
 * Accepts formats like "+91 98765 43210", "+919876543210", or "9876543210".
 */
function validateIndianPhone(phone) {
  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    return {
      valid: false,
      message: 'Please enter a 10-digit Indian mobile number (e.g. +91 98765 43210).',
    };
  }
  const cleaned = phone.replace(/[\s-]/g, '');
  const regex = /^(\+91)?[6-9]\d{9}$/;
  if (!regex.test(cleaned)) {
    return {
      valid: false,
      message:
        'Please enter a valid 10-digit Indian mobile number starting with 6-9 (optional +91).',
    };
  }
  return { valid: true, message: '' };
}

module.exports = { validateIndianPhone };
