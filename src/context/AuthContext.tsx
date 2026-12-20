import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User as AuthUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import {
  errorMessage,
  profileUpdatesToRow,
  toUserProfile,
  type ProfileRow,
} from '../lib/db';
import type { AccountIntent, UserPreferences, UserProfile } from '../types';

export interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  intent: AccountIntent;
}

export type ProfileUpdates = Partial<
  Pick<UserProfile, 'name' | 'phone' | 'location' | 'bio' | 'avatarTone' | 'intent'>
>;

interface AuthContextValue {
  user: UserProfile | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (input: SignUpInput) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateProfile: (updates: ProfileUpdates) => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

function authErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/invalid login credentials/i.test(message)) return 'Incorrect email or password.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email before signing in.';
  if (/already registered|already been registered/i.test(message)) {
    return 'An account already exists for this email. Try signing in instead.';
  }
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Please wait a moment and try again.';
  if (/demo_account_protected/i.test(message)) return 'Demo accounts cannot be deleted.';
  if (/unauthenticated|account_not_found/i.test(message)) {
    return 'Please sign in again to delete your account.';
  }
  return message || 'Something went wrong. Please try again.';
}

function isAdminUser(authUser: AuthUser | null) {
  return authUser?.app_metadata?.ksn_role === 'admin';
}

async function fetchProfile(authUser: AuthUser): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .single();
  if (error) throw error;
  return toUserProfile(data as ProfileRow, authUser.email ?? '');
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const hydrate = (authUser: AuthUser) => {
      setIsAdmin(isAdminUser(authUser));
      fetchProfile(authUser)
        .then((profile) => {
          if (!cancelled) setUser(profile);
        })
        .catch(() => {
          if (!cancelled) setUser(null);
        });
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        const authUser = data.session?.user ?? null;
        if (!authUser) {
          setUser(null);
          setIsAdmin(false);
          setReady(true);
          return;
        }
        setIsAdmin(isAdminUser(authUser));
        fetchProfile(authUser)
          .then((profile) => {
            if (!cancelled) setUser(profile);
          })
          .catch(() => {
            if (!cancelled) setUser(null);
          })
          .finally(() => {
            if (!cancelled) setReady(true);
          });
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        setUser(null);
        setIsAdmin(false);
        return;
      }
      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const authUser = session?.user ?? null;
        if (authUser) setTimeout(() => hydrate(authUser), 0);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = useCallback(async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    const authUser = data.session?.user ?? null;
    if (!authUser) {
      setUser(null);
      setIsAdmin(false);
      return;
    }
    setIsAdmin(isAdminUser(authUser));
    const profile = await fetchProfile(authUser);
    setUser(profile);
  }, []);

  useEffect(() => {
    if (!user) return;

    let lastRefresh = 0;
    const refresh = () => {
      const now = Date.now();
      if (now - lastRefresh < 1500) return;
      lastRefresh = now;
      void refreshProfile().catch(() => {});
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, refreshProfile]);

  const signIn = useCallback(async (emailInput: string, password: string) => {
    const email = emailInput.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(authErrorMessage(error));
    if (!data.user) throw new Error('Unable to sign in. Please try again.');
    const profile = await fetchProfile(data.user);
    setUser(profile);
    setIsAdmin(isAdminUser(data.user));
    return profile;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const email = input.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          name: input.name.trim(),
          phone: input.phone.trim(),
          intent: input.intent,
        },
      },
    });
    if (error) throw new Error(authErrorMessage(error));
    if (!data.user) throw new Error('Unable to create your account. Please try again.');
    if (!data.session) {
      throw new Error('Account created, but sign-in needs email confirmation. Please sign in.');
    }
    const profile = await fetchProfile(data.user);
    setUser(profile);
    setIsAdmin(isAdminUser(data.user));
    return profile;
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(authErrorMessage(error));
    setUser(null);
    setIsAdmin(false);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('You need to be signed in to delete your account.');
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw new Error(authErrorMessage(error));
    await supabase.auth.signOut({ scope: 'local' });
    setUser(null);
    setIsAdmin(false);
  }, [user]);

  const updateProfile = useCallback(
    async (updates: ProfileUpdates) => {
      if (!user) throw new Error('You need to be signed in to update your profile.');
      const row = profileUpdatesToRow(updates);
      if (Object.keys(row).length === 0) return;
      const { data, error } = await supabase
        .from('profiles')
        .update(row)
        .eq('id', user.id)
        .select('*')
        .single();
      if (error) throw error;
      setUser(toUserProfile(data as ProfileRow, user.email));
    },
    [user],
  );

  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>) => {
      if (!user) throw new Error('You need to be signed in to update your preferences.');
      const nextPreferences = { ...user.preferences, ...updates };
      const { data, error } = await supabase
        .from('profiles')
        .update({ preferences: nextPreferences })
        .eq('id', user.id)
        .select('*')
        .single();
      if (error) throw error;
      setUser(toUserProfile(data as ProfileRow, user.email));
    },
    [user],
  );

  const value = useMemo(
    () => ({
      user,
      isAdmin,
      isAuthenticated: Boolean(user),
      signIn,
      signUp,
      signOut,
      deleteAccount,
      updateProfile,
      updatePreferences,
      refreshProfile,
    }),
    [
      user,
      isAdmin,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      updateProfile,
      updatePreferences,
      refreshProfile,
    ],
  );

  if (!ready) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
