export type AuthLandingMode = 'recovery' | 'confirm';
export type AuthHashType = AuthLandingMode | null;

const RECOVERY_FLAG_KEY = 'ksn.auth.recovery';

function readInitialUrl() {
  try {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    const search = url.searchParams;
    const rawType = hash.get('type') ?? search.get('type');
    const hashType: AuthHashType =
      rawType === 'recovery' ? 'recovery' : rawType === 'signup' ? 'confirm' : null;
    const markerValue = search.get('auth');
    const marker: AuthLandingMode | null =
      markerValue === 'recovery' || markerValue === 'confirm' ? markerValue : null;
    const errorCode = hash.get('error_code') ?? search.get('error_code') ?? '';
    const error = hash.get('error') ?? search.get('error') ?? '';
    return {
      hashType,
      marker,
      hasError: Boolean(errorCode || error),
      errorCode,
    };
  } catch {
    return { hashType: null, marker: null, hasError: false, errorCode: '' };
  }
}

export const authLanding = readInitialUrl();

export function authRedirectUrl(mode: AuthLandingMode) {
  return `${window.location.origin}/?auth=${mode}`;
}

export function markRecoverySession() {
  try {
    window.sessionStorage.setItem(RECOVERY_FLAG_KEY, '1');
  } catch {
    // sessionStorage can be unavailable in privacy modes; the reset guard fails closed.
  }
}

export function hasRecoverySession() {
  try {
    return window.sessionStorage.getItem(RECOVERY_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearRecoverySession() {
  try {
    window.sessionStorage.removeItem(RECOVERY_FLAG_KEY);
  } catch {
    // ignore
  }
}

if (authLanding.hashType === 'recovery' && !authLanding.hasError) {
  markRecoverySession();
}
