export const PHONE_HINT = '+63 917 000 0000';

const INVALID_PHONE = 'Enter a valid mobile number, like +63 917 000 0000.';
const ALLOWED_CHARS = /^[\d+().\s-]+$/;
const SEPARATORS = /[\s().-]/g;

export function normalizePhone(value: string): string | null {
  const raw = value.trim();
  if (!raw || !ALLOWED_CHARS.test(raw)) return null;
  if ((raw.match(/\+/g) ?? []).length > 1) return null;

  const cleaned = raw.replace(SEPARATORS, '');
  if (!cleaned) return null;

  if (cleaned.startsWith('+')) {
    const digits = cleaned.slice(1);
    if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
    return `+${digits}`;
  }

  if (/^09\d{9}$/.test(cleaned)) return `+63${cleaned.slice(1)}`;
  if (/^639\d{9}$/.test(cleaned)) return `+${cleaned}`;

  return null;
}

export function phoneError(value: string) {
  if (!value.trim()) return 'Enter your mobile number.';
  if (!normalizePhone(value)) return INVALID_PHONE;
  return null;
}
