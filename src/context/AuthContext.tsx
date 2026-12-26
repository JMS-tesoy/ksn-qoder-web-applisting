import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User as AuthUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Button } from '../components/Button';
import { profileUpdatesToRow, toUserProfile, type ProfileRow } from '../lib/db';
import { accountSwitchMessage, authErrorMessage } from '../lib/authErrors';
import { authRedirectUrl, clearRecoverySession, markRecoverySession } from '../lib/authFlow';
import {
  AvatarError,
  removeAvatarObject,
  setAvatarPointer,
  uploadAvatar,
  type PreparedAvatar,
} from '../lib/avatars';
import type { AccountIntent, UserPreferences, UserProfile } from '../types';

export interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  password: string;
  intent: AccountIntent;
}

export type SignUpResult =
  | { status: 'signed-in'; profile: UserProfile }
  | { status: 'confirmation-required'; email: string };

export type ProfileUpdates = Partial<
  Pick<UserProfile, 'name' | 'phone' | 'location' | 'bio' | 'avatarTone' | 'intent'>
>;

interface AuthContextValue {
  user: UserProfile | null;
  isAdmin: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  updatePasswordAfterReset: (password: string) => Promise<void>;
  cancelPasswordReset: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateProfile: (updates: ProfileUpdates) => Promise<void>;
  changeAvatar: (prepared: PreparedAvatar) => Promise<void>;
  removeAvatar: () => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  refreshProfile: () => Promise<void>;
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

async function assertNoOtherAccount(email: string) {
  const { data } = await supabase.auth.getSession();
  const activeEmail = data.session?.user.email?.trim().toLowerCase() ?? null;
  if (activeEmail && activeEmail !== email) {
    throw new Error(accountSwitchMessage(activeEmail));
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [ready, setReady] = useState(false);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const sessionEpoch = useRef(0);
  const avatarOperation = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async (authUser: AuthUser, epoch: number) => {
      try {
        const profile = await fetchProfile(authUser);
        if (cancelled || epoch !== sessionEpoch.current) return;
        setUser(profile);
        setIsAdmin(isAdminUser(authUser));
        setProfileLoadFailed(false);
      } catch {
        if (cancelled || epoch !== sessionEpoch.current) return;
        setUser(null);
        setIsAdmin(false);
        setProfileLoadFailed(true);
      }
    };

    const hydrate = (authUser: AuthUser) => {
      void loadProfile(authUser, sessionEpoch.current);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        const authUser = data.session?.user ?? null;
        if (!authUser) {
          setUser(null);
          setIsAdmin(false);
          setProfileLoadFailed(false);
          setReady(true);
          return;
        }
        void loadProfile(authUser, sessionEpoch.current).finally(() => {
          if (!cancelled) setReady(true);
        });
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        sessionEpoch.current += 1;
        setUser(null);
        setIsAdmin(false);
        setProfileLoadFailed(false);
        return;
      }
      if (event === 'PASSWORD_RECOVERY') {
        markRecoverySession();
        const authUser = session?.user ?? null;
        if (authUser) setTimeout(() => hydrate(authUser), 0);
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
      setProfileLoadFailed(false);
      return;
    }
    const profile = await fetchProfile(authUser);
    setUser(profile);
    setIsAdmin(isAdminUser(authUser));
    setProfileLoadFailed(false);
  }, []);

  const retryProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const authUser = data.session?.user ?? null;
    if (!authUser) {
      setUser(null);
      setIsAdmin(false);
      setProfileLoadFailed(false);
      return;
    }
    try {
      const profile = await fetchProfile(authUser);
      setUser(profile);
      setIsAdmin(isAdminUser(authUser));
      setProfileLoadFailed(false);
    } catch {
      setProfileLoadFailed(true);
    }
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
    await assertNoOtherAccount(email);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(authErrorMessage(error, 'signin'));
    if (!data.user) throw new Error('Unable to sign in. Please try again.');
    let profile: UserProfile;
    try {
      profile = await fetchProfile(data.user);
    } catch {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      throw new Error('We signed you in but could not load your profile. Please try again.');
    }
    setUser(profile);
    setIsAdmin(isAdminUser(data.user));
    setProfileLoadFailed(false);
    return profile;
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    const email = input.email.trim().toLowerCase();
    await assertNoOtherAccount(email);
    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: {
        emailRedirectTo: authRedirectUrl('confirm'),
        data: {
          name: input.name.trim(),
          phone: input.phone.trim(),
          intent: input.intent,
        },
      },
    });
    if (error) throw new Error(authErrorMessage(error, 'signup'));
    if (!data.user) throw new Error('Unable to create your account. Please try again.');
    if (!data.session) {
      return { status: 'confirmation-required', email };
    }
    let profile: UserProfile;
    try {
      profile = await fetchProfile(data.user);
    } catch {
      await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
      throw new Error('Your account was created, but we could not load your profile. Please sign in.');
    }
    setUser(profile);
    setIsAdmin(isAdminUser(data.user));
    setProfileLoadFailed(false);
    return { status: 'signed-in', profile };
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(authErrorMessage(error, 'account'));
    sessionEpoch.current += 1;
    clearRecoverySession();
    setUser(null);
    setIsAdmin(false);
    setProfileLoadFailed(false);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!user) throw new Error('You need to be signed in to delete your account.');
    const ownerId = user.id;
    const avatarPath = user.avatarPath;
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw new Error(authErrorMessage(error, 'account'));
    await removeAvatarObject(avatarPath, ownerId);
    await supabase.auth.signOut({ scope: 'local' });
    sessionEpoch.current += 1;
    clearRecoverySession();
    setUser(null);
    setIsAdmin(false);
    setProfileLoadFailed(false);
  }, [user]);

  const requestPasswordReset = useCallback(async (emailInput: string) => {
    const email = emailInput.trim().toLowerCase();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirectUrl('recovery'),
    });
    if (error) throw new Error(authErrorMessage(error, 'reset-request'));
  }, []);

  const resendConfirmation = useCallback(async (emailInput: string) => {
    const email = emailInput.trim().toLowerCase();
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: authRedirectUrl('confirm') },
    });
    if (error) throw new Error(authErrorMessage(error, 'resend'));
  }, []);

  const updatePasswordAfterReset = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error(authErrorMessage(error, 'password-update'));
    try {
      await supabase.auth.signOut({ scope: 'global' });
    } catch {
      // Fall through to local cleanup below.
    }
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Local state is cleared regardless.
    }
    sessionEpoch.current += 1;
    clearRecoverySession();
    setUser(null);
    setIsAdmin(false);
    setProfileLoadFailed(false);
  }, []);

  const cancelPasswordReset = useCallback(async () => {
    try {
      await supabase.auth.signOut({ scope: 'local' });
    } catch {
      // Local state is cleared regardless.
    }
    sessionEpoch.current += 1;
    clearRecoverySession();
    setUser(null);
    setIsAdmin(false);
    setProfileLoadFailed(false);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!user) throw new Error('You need to be signed in to change your password.');
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (reauthError) throw new Error(authErrorMessage(reauthError, 'current-password'));
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
      if (updateError) throw new Error(authErrorMessage(updateError, 'password-update'));
      try {
        await supabase.auth.signOut({ scope: 'others' });
      } catch {
        // Non-fatal: the password change itself succeeded.
      }
    },
    [user],
  );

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

  const changeAvatar = useCallback(
    async (prepared: PreparedAvatar) => {
      if (!user) throw new Error('You need to be signed in to update your profile photo.');
      if (avatarOperation.current) {
        throw new AvatarError('busy', 'Your photo is already being updated. Please wait.');
      }

      avatarOperation.current = true;
      const ownerId = user.id;
      let uploadedPath: string | null = null;

      try {
        uploadedPath = await uploadAvatar(ownerId, prepared);
        const nextPath = uploadedPath;
        const previousPath = await setAvatarPointer(nextPath);
        uploadedPath = null;
        setUser((current) =>
          current?.id === ownerId ? { ...current, avatarPath: nextPath } : current,
        );
        if (previousPath && previousPath !== nextPath) {
          void removeAvatarObject(previousPath, ownerId);
        }
      } catch (error) {
        if (uploadedPath) await removeAvatarObject(uploadedPath, ownerId);
        if (error instanceof AvatarError) throw error;
        throw new AvatarError('profile', 'We could not update your profile photo. Please try again.');
      } finally {
        avatarOperation.current = false;
      }
    },
    [user],
  );

  const removeAvatar = useCallback(async () => {
    if (!user) throw new Error('You need to be signed in to remove your profile photo.');
    if (avatarOperation.current) {
      throw new AvatarError('busy', 'Your photo is already being updated. Please wait.');
    }

    avatarOperation.current = true;
    const ownerId = user.id;

    try {
      const previousPath = await setAvatarPointer(null);
      setUser((current) => (current?.id === ownerId ? { ...current, avatarPath: null } : current));
      if (previousPath) await removeAvatarObject(previousPath, ownerId);
    } catch (error) {
      if (error instanceof AvatarError) throw error;
      throw new AvatarError('profile', 'We could not remove your profile photo. Please try again.');
    } finally {
      avatarOperation.current = false;
    }
  }, [user]);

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
      requestPasswordReset,
      resendConfirmation,
      updatePasswordAfterReset,
      cancelPasswordReset,
      changePassword,
      updateProfile,
      changeAvatar,
      removeAvatar,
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
      requestPasswordReset,
      resendConfirmation,
      updatePasswordAfterReset,
      cancelPasswordReset,
      changePassword,
      updateProfile,
      changeAvatar,
      removeAvatar,
      updatePreferences,
      refreshProfile,
    ],
  );

  if (!ready) return null;

  if (profileLoadFailed) {
    return (
      <div className="grid min-h-screen place-items-center bg-surface px-4">
        <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-low p-6 text-center sm:p-8">
          <p className="eyebrow text-on-surface-variant">Account unavailable</p>
          <h1 className="mt-3 font-display text-headline-md text-on-surface">
            We couldn&rsquo;t load your account.
          </h1>
          <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
            You&rsquo;re still signed in, but your profile didn&rsquo;t load. Check your
            connection and try again.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-center">
            <Button
              onClick={() => void signOut().catch(() => undefined)}
              variant="outline"
            >
              Sign out
            </Button>
            <Button onClick={() => void retryProfile()}>Try again</Button>
          </div>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
