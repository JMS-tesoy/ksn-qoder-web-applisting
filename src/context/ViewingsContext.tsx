import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import { errorMessage, toViewing, type ViewingRow } from '../lib/db';
import type { Viewing } from '../types';
import { useAuth } from './AuthContext';

export interface ViewingRequest {
  dateKey: string;
  time: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  note: string;
}

export interface ViewingInput extends ViewingRequest {
  listingId: string;
}

interface ViewingsContextValue {
  viewings: Viewing[];
  agentViewings: Viewing[];
  activeCount: number;
  loading: boolean;
  addViewing: (input: ViewingInput) => Promise<Viewing>;
  rescheduleViewing: (
    id: string,
    request: ViewingRequest,
    by?: 'buyer' | 'advisor',
  ) => Promise<Viewing>;
  cancelViewing: (id: string) => Promise<Viewing>;
  confirmViewing: (id: string) => Promise<Viewing>;
  completeViewing: (id: string) => Promise<Viewing>;
}

const ViewingsContext = createContext<ViewingsContextValue | null>(null);

function notifyNotificationsChanged() {
  window.dispatchEvent(new Event('ksn:notifications-changed'));
}

export function viewingErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/SLOT_TAKEN/.test(message)) return 'That time was just taken. Please pick another slot.';
  if (/INVALID_SLOT/.test(message)) return 'Pick one of the available visit times.';
  if (/DATE_OUT_OF_WINDOW/.test(message)) return 'Pick a date within the next 75 days.';
  if (/DATE_CLOSED/.test(message)) return 'Advisors do not hold visits on Sundays.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'This listing is no longer available.';
  if (/INVALID_STATE/.test(message)) return 'This visit can no longer be changed.';
  if (/VIEWING_NOT_FOUND/.test(message)) return 'We could not find that visit.';
  if (/NAME_REQUIRED/.test(message)) return 'Please enter your name.';
  if (/EMAIL_REQUIRED/.test(message)) return 'Please enter your email.';
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage visits.';
  return message || 'Something went wrong with your visit. Please try again.';
}

export function ViewingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [allViewings, setAllViewings] = useState<Viewing[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setAllViewings([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from('viewings')
      .select('*')
      .order('date_key', { ascending: true })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error) {
          setAllViewings(((data ?? []) as ViewingRow[]).map(toViewing));
        }
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const referenceFor = useCallback(
    (id: string) => {
      const viewing = allViewings.find((item) => item.id === id);
      if (!viewing) throw new Error('We could not find that visit.');
      return viewing.reference;
    },
    [allViewings],
  );

  const replaceViewing = useCallback((updated: Viewing) => {
    setAllViewings((current) =>
      current.map((viewing) => (viewing.id === updated.id ? updated : viewing)),
    );
  }, []);

  const addViewing = useCallback(
    async (input: ViewingInput) => {
      if (!user) throw new Error('Please sign in to request a visit.');
      const { data, error } = await supabase.rpc('request_viewing', {
        p_listing_id: input.listingId,
        p_date: input.dateKey,
        p_time: input.time,
        p_name: input.contactName,
        p_email: input.contactEmail,
        p_phone: input.contactPhone,
        p_note: input.note,
      });
      if (error) throw new Error(viewingErrorMessage(error));
      const viewing = toViewing(data as ViewingRow);
      setAllViewings((current) => [...current, viewing]);
      notifyNotificationsChanged();
      return viewing;
    },
    [user],
  );

  const rescheduleViewing = useCallback(
    async (id: string, request: ViewingRequest, by: 'buyer' | 'advisor' = 'buyer') => {
      if (!user) throw new Error('Please sign in to manage visits.');
      const reference = referenceFor(id);
      const { data, error } = await supabase.rpc('reschedule_viewing', {
        p_reference: reference,
        p_date: request.dateKey,
        p_time: request.time,
        p_name: request.contactName,
        p_email: request.contactEmail,
        p_phone: request.contactPhone,
        p_note: request.note,
      });
      if (error) throw new Error(viewingErrorMessage(error));
      const viewing = toViewing(data as ViewingRow);
      if (by === 'advisor') {
        replaceViewing({ ...viewing, rescheduledBy: viewing.rescheduledBy ?? 'advisor' });
      } else {
        replaceViewing({ ...viewing, rescheduledBy: viewing.rescheduledBy ?? 'buyer' });
      }
      notifyNotificationsChanged();
      return viewing;
    },
    [user, referenceFor, replaceViewing],
  );

  const cancelViewing = useCallback(
    async (id: string) => {
      if (!user) throw new Error('Please sign in to manage visits.');
      const reference = referenceFor(id);
      const { data, error } = await supabase.rpc('cancel_viewing', { p_reference: reference });
      if (error) throw new Error(viewingErrorMessage(error));
      const viewing = toViewing(data as ViewingRow);
      replaceViewing(viewing);
      notifyNotificationsChanged();
      return viewing;
    },
    [user, referenceFor, replaceViewing],
  );

  const setStatus = useCallback(
    async (id: string, status: 'confirmed' | 'completed' | 'cancelled') => {
      if (!user) throw new Error('Please sign in to manage visits.');
      const reference = referenceFor(id);
      const { data, error } = await supabase.rpc('update_viewing_status', {
        p_reference: reference,
        p_status: status,
      });
      if (error) throw new Error(viewingErrorMessage(error));
      const viewing = toViewing(data as ViewingRow);
      replaceViewing(viewing);
      notifyNotificationsChanged();
      return viewing;
    },
    [user, referenceFor, replaceViewing],
  );

  const confirmViewing = useCallback((id: string) => setStatus(id, 'confirmed'), [setStatus]);
  const completeViewing = useCallback((id: string) => setStatus(id, 'completed'), [setStatus]);

  const userId = user?.id;
  const viewings = useMemo(
    () => allViewings.filter((viewing) => viewing.buyerId === userId),
    [allViewings, userId],
  );
  const agentViewings = useMemo(
    () => allViewings.filter((viewing) => viewing.agentId === userId),
    [allViewings, userId],
  );

  const activeCount = useMemo(
    () =>
      viewings.filter(
        (viewing) => viewing.status === 'requested' || viewing.status === 'confirmed',
      ).length,
    [viewings],
  );

  const value = useMemo(
    () => ({
      viewings,
      agentViewings,
      activeCount,
      loading,
      addViewing,
      rescheduleViewing,
      cancelViewing,
      confirmViewing,
      completeViewing,
    }),
    [
      viewings,
      agentViewings,
      activeCount,
      loading,
      addViewing,
      rescheduleViewing,
      cancelViewing,
      confirmViewing,
      completeViewing,
    ],
  );

  return <ViewingsContext.Provider value={value}>{children}</ViewingsContext.Provider>;
}

export function useViewings() {
  const context = useContext(ViewingsContext);
  if (!context) throw new Error('useViewings must be used within ViewingsProvider');
  return context;
}
