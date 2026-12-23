function authStorageKey() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!url) return '';
  try {
    return `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
  } catch {
    return '';
  }
}

export const AUTH_STORAGE_KEY = authStorageKey();
