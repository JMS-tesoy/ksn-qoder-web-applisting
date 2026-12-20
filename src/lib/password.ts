export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_HINT = '10+ characters with upper, lower, number, and symbol';

export interface PasswordContext {
  email?: string;
  name?: string;
}

export type PasswordCheckId =
  | 'length'
  | 'lowercase'
  | 'uppercase'
  | 'number'
  | 'symbol'
  | 'personal'
  | 'predictable';

export interface PasswordCheck {
  id: PasswordCheckId;
  label: string;
  met: boolean;
}

const COMMON_FRAGMENTS = [
  'password',
  'qwerty',
  'asdfgh',
  'letmein',
  'welcome',
  'admin',
  'iloveyou',
  'changeme',
  'abc123',
  '123456',
  '654321',
  '111111',
  '000000',
  'ksn123',
  'ksnproperty',
];

const byteLength = (value: string) => new TextEncoder().encode(value).length;

function leetToLetters(value: string) {
  return value
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/0/g, 'o')
    .replace(/[1!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[5$]/g, 's')
    .replace(/[^a-z]/g, '');
}

function isPredictable(value: string) {
  const lowered = value.toLowerCase();
  if (new Set(lowered).size < 5) return true;
  const compact = lowered.replace(/[^a-z0-9]/g, '');
  const leet = leetToLetters(value);
  return COMMON_FRAGMENTS.some(
    (fragment) => compact.includes(fragment) || leet.includes(fragment),
  );
}

function personalTokens(context: PasswordContext) {
  const tokens: string[] = [];
  const email = context.email?.trim().toLowerCase() ?? '';
  const local = email.split('@')[0];
  if (email.includes('@') && local.length >= 4) tokens.push(local);
  const nameParts = (context.name ?? '').toLowerCase().split(/[^a-z0-9]+/);
  for (const part of nameParts) {
    if (part.length >= 4) tokens.push(part);
  }
  return tokens;
}

function containsPersonalInfo(value: string, context: PasswordContext) {
  const lowered = value.toLowerCase();
  return personalTokens(context).some((token) => lowered.includes(token));
}

export function passwordChecks(value: string, context: PasswordContext = {}): PasswordCheck[] {
  return [
    {
      id: 'length',
      label: `At least ${PASSWORD_MIN_LENGTH} characters`,
      met: value.length >= PASSWORD_MIN_LENGTH && byteLength(value) <= PASSWORD_MAX_LENGTH,
    },
    { id: 'lowercase', label: 'One lowercase letter', met: /[a-z]/.test(value) },
    { id: 'uppercase', label: 'One uppercase letter', met: /[A-Z]/.test(value) },
    { id: 'number', label: 'One number', met: /\d/.test(value) },
    { id: 'symbol', label: 'One symbol (e.g. ! @ # $ %)', met: /[^A-Za-z0-9\s]/.test(value) },
    {
      id: 'personal',
      label: "Doesn't include your name or email",
      met: !containsPersonalInfo(value, context),
    },
    {
      id: 'predictable',
      label: 'Not a common or repetitive password',
      met: !isPredictable(value),
    },
  ];
}

export function newPasswordError(value: string, context: PasswordContext = {}) {
  if (!value) return 'Enter a password.';
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Use at least ${PASSWORD_MIN_LENGTH} characters for your password.`;
  }
  if (byteLength(value) > PASSWORD_MAX_LENGTH) {
    return `Use ${PASSWORD_MAX_LENGTH} characters or fewer for your password.`;
  }
  if (
    !/[a-z]/.test(value) ||
    !/[A-Z]/.test(value) ||
    !/\d/.test(value) ||
    !/[^A-Za-z0-9\s]/.test(value)
  ) {
    return 'Add an uppercase letter, a lowercase letter, a number, and a symbol.';
  }
  if (containsPersonalInfo(value, context)) {
    return 'Avoid using your name or email in your password.';
  }
  if (isPredictable(value)) {
    return 'That password is too predictable. Avoid repeated characters or common words.';
  }
  return null;
}

export function getPasswordStrength(value: string, context: PasswordContext = {}) {
  if (!value) return { score: 0, label: `Use ${PASSWORD_MIN_LENGTH}+ characters`, color: 'bg-surface-container' };

  const checks = passwordChecks(value, context);
  const met = (id: PasswordCheckId) => checks.find((check) => check.id === id)?.met ?? false;
  let score = 0;
  if (met('length')) score += 1;
  if (met('lowercase') && met('uppercase')) score += 1;
  if (met('number') && met('symbol')) score += 1;
  if (met('personal') && met('predictable') && byteLength(value) <= PASSWORD_MAX_LENGTH) score += 1;

  if (score <= 1) return { score, label: 'Too weak — keep going', color: 'bg-secondary' };
  if (score === 2) return { score, label: 'Fair — add variety', color: 'bg-warm-sand' };
  if (score === 3) return { score, label: 'Good password', color: 'bg-primary/70' };
  return { score, label: 'Strong password', color: 'bg-primary' };
}
