import { AUTH_STORAGE_KEY } from './authStorage';

export type AuthLandingMode = 'recovery' | 'confirm';
export type AuthHashType = AuthLandingMode | null;

export interface BlockedAccountSwitch {
  signedInEmail: string | null;
}

const RECOVERY_FLAG_KEY = 'ksn.auth.recovery';

function decodeJwtClaims(token: string): { sub: string | null; email: string | null } | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
    const claims = JSON.parse(new TextDecoder().decode(bytes)) as {
      sub?: unknown;
      email?: unknown;
    };
    return {
      sub: typeof claims.sub === 'string' ? claims.sub : null,
      email: typeof claims.email === 'string' ? claims.email : null,
    };
  } catch {
    return null;
  }
}

function readStoredSessionUser(): { id: string; email: string | null } | null {
  if (!AUTH_STORAGE_KEY) return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as {
      user?: { id?: unknown; email?: unknown };
      access_token?: unknown;
    };
    const claims =
      typeof session.access_token === 'string' ? decodeJwtClaims(session.access_token) : null;
    const id =
      typeof session.user?.id === 'string' ? session.user.id : (claims?.sub ?? null);
    if (!id) return null;
    const email =
      typeof session.user?.email === 'string' ? session.user.email : (claims?.email ?? null);
    return { id, email };
  } catch {
    return null;
  }
}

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
      accessToken: hash.get('access_token'),
    };
  } catch {
    return { hashType: null, marker: null, hasError: false, errorCode: '', accessToken: null };
  }
}

function blockAccountSwitch(accessToken: string | null): BlockedAccountSwitch | null {
  if (!accessToken) return null;
  const stored = readStoredSessionUser();
  if (!stored) return null;
  const incoming = decodeJwtClaims(accessToken);
  if (!incoming?.sub || incoming.sub === stored.id) return null;

  // Strip the tokens before the Supabase client initializes so detectSessionInUrl
  // never replaces the signed-in account with the link's account.
  try {
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  } catch {
    window.location.hash = '';
  }
  return { signedInEmail: stored.email };
}

const initialUrl = readInitialUrl();

export const authLanding = {
  hashType: initialUrl.hashType,
  marker: initialUrl.marker,
  hasError: initialUrl.hasError,
  errorCode: initialUrl.errorCode,
  blocked: blockAccountSwitch(initialUrl.accessToken),
};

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

if (authLanding.hashType === 'recovery' && !authLanding.hasError && !authLanding.blocked) {
  markRecoverySession();
}
