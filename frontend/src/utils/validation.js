const STRICT_EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

const COMMON_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'icloud.com',
  'proton.me',
  'foreverhome.com',
];

const KNOWN_TYPOS = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gnail.com': 'gmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmal.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outllok.com': 'outlook.com',
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'proton.cm': 'proton.me',
  'foreverhom.com': 'foreverhome.com',
};

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function getDomainSuggestion(domain) {
  if (COMMON_DOMAINS.includes(domain)) return null;
  if (KNOWN_TYPOS[domain]) return KNOWN_TYPOS[domain];

  let best = null;
  let bestDist = 3;
  for (const candidate of COMMON_DOMAINS) {
    const dist = levenshtein(domain, candidate);
    if (dist > 0 && dist <= 2 && dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

/**
 * Validates email syntax strictly and checks for common domain typos.
 * Returns { valid, message, suggestion }.
 */
export function validateEmail(rawEmail) {
  if (!rawEmail || typeof rawEmail !== 'string' || !rawEmail.trim()) {
    return { valid: false, message: 'Email address is required.', suggestion: '' };
  }

  const trimmed = rawEmail.trim().toLowerCase();
  if (trimmed.includes('..') || /\s/.test(trimmed) || !STRICT_EMAIL_REGEX.test(trimmed)) {
    return {
      valid: false,
      message: 'Please enter a valid email address (e.g. ananya@gmail.com).',
      suggestion: '',
    };
  }

  const [localPart, domain] = trimmed.split('@');
  const suggestedDomain = getDomainSuggestion(domain);
  if (suggestedDomain) {
    const suggestion = `${localPart}@${suggestedDomain}`;
    return {
      valid: false,
      message: `Did you mean ${suggestion}?`,
      suggestion,
    };
  }

  return { valid: true, message: '', suggestion: '' };
}

/**
 * Validates an Indian phone number: 10 digits starting with 6-9, optional +91 prefix.
 * Accepts formats like "+91 98765 43210", "+919876543210", or "9876543210".
 */
export function validateIndianPhone(phone) {
  if (!phone || !phone.trim()) {
    return {
      valid: false,
      message: 'Please enter a 10-digit Indian phone number (e.g. +91 98765 43210).',
    };
  }
  const cleaned = phone.replace(/[\s-]/g, '');
  const regex = /^(\+91)?[6-9]\d{9}$/;
  if (!regex.test(cleaned)) {
    return {
      valid: false,
      message:
        'Please enter a valid 10-digit Indian mobile number starting with 6-9 (optional +91, e.g. +91 98765 43210).',
    };
  }
  return { valid: true, message: '' };
}
