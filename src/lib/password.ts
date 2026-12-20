export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_HINT = '8+ characters, with a letter and a number';

export function newPasswordError(value: string) {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`;
  }
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Include at least one letter and one number in your password.';
  }
  return null;
}

export function getPasswordStrength(value: string) {
  if (!value) return { score: 0, label: 'Use 8 or more characters', color: 'bg-surface-container ' };

  let score = 0;
  if (value.length >= 8) score += 1;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) return { score, label: 'A little more length', color: 'bg-secondary' };
  if (score === 2) return { score, label: 'Fair — add a number or symbol', color: 'bg-warm-sand' };
  if (score === 3) return { score, label: 'Good password', color: 'bg-primary/70' };
  return { score, label: 'Strong password', color: 'bg-primary' };
}
