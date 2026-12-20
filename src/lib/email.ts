export const EMAIL_MAX_LENGTH = 254;

const INVALID_EMAIL = 'Enter a valid email address (for example, you@email.com).';
const LOCAL_PART = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/;
const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD = /^[A-Za-z]{2,}$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function emailError(value: string) {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (email.length > EMAIL_MAX_LENGTH) return 'That email address is too long.';
  if (/\s/.test(email)) return INVALID_EMAIL;

  const parts = email.split('@');
  if (parts.length !== 2) return INVALID_EMAIL;
  const [local, domain] = parts;
  if (!local) return INVALID_EMAIL;
  if (local.length > 64) return 'That email address is too long.';
  if (
    !LOCAL_PART.test(local) ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..')
  ) {
    return INVALID_EMAIL;
  }

  const labels = domain.split('.');
  if (labels.length < 2) return INVALID_EMAIL;
  if (!labels.every((label) => DOMAIN_LABEL.test(label))) return INVALID_EMAIL;
  if (!TLD.test(labels[labels.length - 1])) return INVALID_EMAIL;

  return null;
}
