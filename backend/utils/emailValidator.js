const dns = require('dns');

const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

const DISPOSABLE_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
  'trashmail.com',
]);

const ALLOWLISTED_DOMAINS = new Set(['foreverhome.com']);

/**
 * Checks basic strict email format (no spaces, no consecutive dots, valid TLD >= 2 chars).
 */
function hasValidEmailSyntax(email) {
  if (!email || typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (trimmed.includes('..') || /\s/.test(trimmed)) return false;
  return STRICT_EMAIL_REGEX.test(trimmed);
}

/**
 * Helper to run a promise with a timeout in milliseconds.
 */
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      const err = new Error('DNS lookup timed out');
      err.code = 'ETIMEOUT';
      setTimeout(() => reject(err), ms);
    }),
  ]);
}

/**
 * Full email validation for registration:
 * 1. Trims and lowercases
 * 2. Checks strict syntax
 * 3. Rejects known disposable domains
 * 4. Checks DNS MX (with A-record fallback) within 3s, skipping allowlisted domains.
 *    If DNS itself is unreachable/offline, logs a warning and allows registration.
 */
async function validateEmailForRegistration(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string') {
    return { valid: false, message: 'Please enter a valid email address.' };
  }

  const email = rawEmail.trim().toLowerCase();
  if (!hasValidEmailSyntax(email)) {
    return { valid: false, message: 'Please enter a valid email address.' };
  }

  const domain = email.split('@')[1];

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      message: 'Disposable email addresses are not allowed. Please use a permanent email.',
    };
  }

  if (ALLOWLISTED_DOMAINS.has(domain)) {
    return { valid: true, email };
  }

  try {
    const mxRecords = await withTimeout(dns.promises.resolveMx(domain), 3000);
    if (Array.isArray(mxRecords) && mxRecords.length > 0) {
      return { valid: true, email };
    }
  } catch (mxErr) {
    // If DNS itself is unreachable / timed out, do not block registration
    if (['ETIMEOUT', 'EAI_AGAIN', 'ECONNREFUSED', 'SERVFAIL'].includes(mxErr.code)) {
      console.warn(`DNS lookup unreachable for ${domain} (${mxErr.code}); allowing registration.`);
      return { valid: true, email };
    }

    // Fall back to IPv4 A record if MX is missing
    if (['ENODATA', 'ENOTFOUND'].includes(mxErr.code)) {
      try {
        const aRecords = await withTimeout(dns.promises.resolve4(domain), 3000);
        if (Array.isArray(aRecords) && aRecords.length > 0) {
          return { valid: true, email };
        }
      } catch (aErr) {
        if (['ETIMEOUT', 'EAI_AGAIN', 'ECONNREFUSED', 'SERVFAIL'].includes(aErr.code)) {
          console.warn(`DNS A-record lookup unreachable for ${domain} (${aErr.code}); allowing registration.`);
          return { valid: true, email };
        }
        return { valid: false, message: 'This email domain does not appear to exist.' };
      }
    }
  }

  return { valid: false, message: 'This email domain does not appear to exist.' };
}

module.exports = {
  hasValidEmailSyntax,
  validateEmailForRegistration,
};
