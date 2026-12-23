import { errorMessage } from './db';

export interface AuthNoticeData {
  tone: 'success' | 'error' | 'info';
  message: string;
}

export type AuthErrorContext =
  | 'signin'
  | 'signup'
  | 'reset-request'
  | 'resend'
  | 'password-update'
  | 'current-password'
  | 'account';

const FALLBACKS: Record<AuthErrorContext, string> = {
  signin: 'Unable to sign in. Please try again.',
  signup: 'Unable to create your account. Please try again.',
  'reset-request': 'We could not send the reset email. Please try again.',
  resend: 'We could not resend the confirmation email. Please try again.',
  'password-update': 'We could not update your password. Please try again.',
  'current-password': 'We could not verify your current password. Please try again.',
  account: 'Something went wrong. Please try again.',
};

const STRONG_PASSWORD_MESSAGE =
  'Choose a stronger password with at least 10 characters, including upper- and lowercase letters, a number, and a symbol.';

export function accountSwitchMessage(signedInEmail: string | null) {
  return signedInEmail
    ? `You're already signed in as ${signedInEmail} in this browser. Sign out first to switch accounts.`
    : "You're already signed in to another account in this browser. Sign out first to switch accounts.";
}

export function authErrorMessage(error: unknown, context: AuthErrorContext = 'signin') {
  const message = errorMessage(error, '').trim();
  const fallback = FALLBACKS[context];

  if (/invalid login credentials/i.test(message)) {
    return context === 'current-password'
      ? 'Current password is incorrect.'
      : 'Incorrect email or password.';
  }
  if (/email not confirmed/i.test(message)) {
    return 'Please confirm your email before signing in.';
  }
  if (/already registered|already been registered/i.test(message)) {
    return 'An account already exists for this email. Try signing in instead.';
  }
  if (/rate limit|too many|over_email_send_rate_limit/i.test(message)) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (/demo_account_protected/i.test(message)) {
    return 'Demo accounts cannot be changed or deleted.';
  }
  if (
    /weak password|password should|password is too short|known to be weak|pwned|password.*(letter|digit|character)/i.test(
      message,
    )
  ) {
    return STRONG_PASSWORD_MESSAGE;
  }
  if (
    /otp_expired|email link is invalid|link is invalid|link has expired|token has expired|invalid.*token|expired.*link/i.test(
      message,
    )
  ) {
    return 'This link is invalid or has expired. Request a new one.';
  }
  if (/should be different from the old password|same password/i.test(message)) {
    return 'Choose a password different from your current one.';
  }
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    return 'We could not reach the server. Check your connection and try again.';
  }
  if (/unauthenticated|account_not_found/i.test(message)) {
    return context === 'password-update'
      ? 'Your reset session has expired. Request a new link.'
      : 'Please sign in again and try that action.';
  }

  return fallback;
}
