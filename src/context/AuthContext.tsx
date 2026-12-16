import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AccountIntent, UserPreferences, UserProfile } from '../types';

export const DEMO_EMAIL = 'maria@example.com';
export const AGENT_DEMO_EMAIL = 'maya@ksnland.ph';

export interface SignUpInput {
  name: string;
  email: string;
  phone: string;
  intent: AccountIntent;
}

export type ProfileUpdates = Partial<
  Pick<UserProfile, 'name' | 'email' | 'phone' | 'location' | 'bio' | 'avatarTone' | 'intent'>
>;

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  signIn: (email: string) => UserProfile;
  signUp: (input: SignUpInput) => UserProfile;
  signOut: () => void;
  updateProfile: (updates: ProfileUpdates) => void;
  updatePreferences: (updates: Partial<UserPreferences>) => void;
}

const defaultPreferences: UserPreferences = {
  propertyTypes: ['Residential Lot', 'Coastal Land'],
  minBudget: 2_000_000,
  maxBudget: 8_000_000,
  contactPreference: 'email',
  viewingReminders: true,
  newListings: true,
  priceDrops: false,
  advisorNotes: true,
};

function createDemoProfile(): UserProfile {
  return {
    id: 'account-demo-maria',
    name: 'Maria Santos',
    email: DEMO_EMAIL,
    phone: '+63 917 123 4567',
    location: 'Bacolod City, Negros Occidental',
    bio: 'Looking for a quiet ridge lot with room for a small garden and a long view of the island.',
    avatarTone: 'forest',
    memberSince: '2026-08-18',
    verified: false,
    role: 'buyer',
    intent: 'home',
    preferences: {
      ...defaultPreferences,
      propertyTypes: ['Residential Lot', 'Vacant Land', 'Coastal Land'],
      minBudget: 2_500_000,
      maxBudget: 9_000_000,
      contactPreference: 'either',
    },
  };
}

function createAgentDemoProfile(): UserProfile {
  return {
    id: 'account-demo-maya',
    name: 'Maya Villanueva',
    email: AGENT_DEMO_EMAIL,
    phone: '+63 917 555 0142',
    location: 'Bacolod City, Negros Occidental',
    bio: 'Senior Land Advisor at KSN Property Finder, stewarding hillside, farm, and coastal parcels across Negros Occidental.',
    avatarTone: 'clay',
    memberSince: '2024-03-02',
    verified: false,
    role: 'agent',
    intent: 'browsing',
    preferences: {
      ...defaultPreferences,
      propertyTypes: [...defaultPreferences.propertyTypes],
      contactPreference: 'either',
    },
  };
}

function createAccountFromEmail(emailInput: string): UserProfile {
  const email = emailInput.trim().toLowerCase();
  const localPart = email.split('@')[0] || 'ksn guest';
  const name =
    localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ') || 'KSN guest';

  return {
    id: `account-${email.replace(/[^a-z0-9]+/g, '-')}`,
    name,
    email,
    phone: '',
    location: '',
    bio: '',
    avatarTone: 'forest',
    memberSince: new Date().toISOString().slice(0, 10),
    verified: false,
    role: 'buyer',
    intent: 'browsing',
    preferences: {
      ...defaultPreferences,
      propertyTypes: [...defaultPreferences.propertyTypes],
    },
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const accountsRef = useRef<Map<string, UserProfile> | null>(null);

  if (!accountsRef.current) {
    accountsRef.current = new Map([
      [DEMO_EMAIL, createDemoProfile()],
      [AGENT_DEMO_EMAIL, createAgentDemoProfile()],
    ]);
  }

  const persistAccount = useCallback((profile: UserProfile, previousEmail?: string) => {
    if (!accountsRef.current) return;
    if (previousEmail && previousEmail.toLowerCase() !== profile.email.toLowerCase()) {
      accountsRef.current.delete(previousEmail.toLowerCase());
    }
    accountsRef.current.set(profile.email.toLowerCase(), profile);
  }, []);

  const signIn = useCallback(
    (emailInput: string) => {
      const email = emailInput.trim().toLowerCase();
      const existing = accountsRef.current?.get(email);
      const profile = existing ?? createAccountFromEmail(email);
      persistAccount(profile);
      setUser(profile);
      return profile;
    },
    [persistAccount],
  );

  const signUp = useCallback(
    (input: SignUpInput) => {
      const email = input.email.trim().toLowerCase();
      const profile: UserProfile = {
        id: `account-${Date.now()}`,
        name: input.name.trim(),
        email,
        phone: input.phone.trim(),
        location: '',
        bio: '',
        avatarTone: 'forest',
        memberSince: new Date().toISOString().slice(0, 10),
        verified: false,
        role: 'buyer',
        intent: input.intent,
        preferences: {
          ...defaultPreferences,
          propertyTypes: [...defaultPreferences.propertyTypes],
        },
      };

      persistAccount(profile);
      setUser(profile);
      return profile;
    },
    [persistAccount],
  );

  const signOut = useCallback(() => setUser(null), []);

  const updateProfile = useCallback(
    (updates: ProfileUpdates) => {
      setUser((current) => {
        if (!current) return current;
        const next = { ...current, ...updates };
        persistAccount(next, current.email);
        return next;
      });
    },
    [persistAccount],
  );

  const updatePreferences = useCallback(
    (updates: Partial<UserPreferences>) => {
      setUser((current) => {
        if (!current) return current;
        const next = {
          ...current,
          preferences: { ...current.preferences, ...updates },
        };
        persistAccount(next);
        return next;
      });
    },
    [persistAccount],
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      signIn,
      signUp,
      signOut,
      updateProfile,
      updatePreferences,
    }),
    [user, signIn, signUp, signOut, updateProfile, updatePreferences],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
