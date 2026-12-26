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
import { errorMessage, toReservation, type ReservationRow } from '../lib/db';
import { expireStaleReservations } from '../lib/reservations';
import type { PaymentMethod, Reservation } from '../types';
import { useAuth } from './AuthContext';

interface NewReservationInput {
  listingId: string;
  method: PaymentMethod;
  buyer: { name: string; email: string; phone: string };
}

interface ReservationsContextValue {
  reservations: Reservation[];
  agentReservations: Reservation[];
  activeCount: number;
  loading: boolean;
  loadError: boolean;
  refresh: () => Promise<void>;
  createReservation: (input: NewReservationInput) => Promise<Reservation>;
  cancelReservation: (reference: string) => Promise<Reservation>;
  advanceReservation: (reference: string) => Promise<Reservation>;
  reservationByReference: (reference: string) => Reservation | undefined;
}

const ReservationsContext = createContext<ReservationsContextValue | null>(null);

export function reservationErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/RESERVATION_ALREADY_ACTIVE/.test(message) || /RESERVATION_ACTIVE/.test(message)) {
    return 'This parcel already has an active reservation.';
  }
  if (/CANNOT_RESERVE_OWN_LISTING/.test(message)) {
    return 'You cannot reserve your own listing.';
  }
  if (/LISTING_RESERVED/.test(message)) {
    return 'This parcel is currently reserved by another buyer.';
  }
  if (/LISTING_UNDER_OFFER/.test(message)) {
    return 'This parcel is under an accepted offer from another buyer.';
  }
  if (/ADVISOR_ONLY/.test(message)) {
    return 'Only the listing’s advisor can advance a reservation.';
  }
  if (/INVALID_STATE/.test(message)) {
    return 'This reservation can no longer be changed.';
  }
  if (/INVALID_METHOD/.test(message)) return 'Choose a payment method.';
  if (/INVALID_NAME/.test(message)) return 'Enter the name for this reservation.';
  if (/INVALID_EMAIL/.test(message)) return 'Enter a valid email address.';
  if (/INVALID_PHONE/.test(message)) return 'Enter a valid phone number.';
  if (/RESERVATION_NOT_FOUND/.test(message)) return 'We could not find that reservation.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'This listing is no longer available.';
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage reservations.';
  return message || 'Something went wrong with your reservation. Please try again.';
}

async function fetchReservations(): Promise<Reservation[]> {
  await expireStaleReservations();
  const { data, error } = await supabase
    .from('reservations')
    .select('*')
    .order('reserved_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as ReservationRow[]).map(toReservation);
}

function notifyNotificationsChanged() {
  window.dispatchEvent(new Event('ksn:notifications-changed'));
}

export function ReservationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setAllReservations(await fetchReservations());
      setLoadError(false);
    } catch {
      // Keep the last loaded reservations if a background refresh fails.
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setAllReservations([]);
      setLoading(false);
      setLoadError(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(false);
    fetchReservations()
      .then((next) => {
        if (!cancelled) {
          setAllReservations(next);
          setLoadError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAllReservations([]);
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const refreshOnChange = () => {
      void refresh();
    };
    const channel = supabase
      .channel(`reservations-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations', filter: `buyer_id=eq.${user.id}` },
        refreshOnChange,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations', filter: `agent_id=eq.${user.id}` },
        refreshOnChange,
      )
      .subscribe();
    window.addEventListener('ksn:reservations-changed', refreshOnChange);

    return () => {
      cancelled = true;
      window.removeEventListener('ksn:reservations-changed', refreshOnChange);
      void supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  const syncReservation = useCallback((row: ReservationRow): Reservation => {
    const reservation = toReservation(row);
    setAllReservations((current) =>
      current.some((item) => item.id === reservation.id)
        ? current.map((item) => (item.id === reservation.id ? reservation : item))
        : [reservation, ...current],
    );
    return reservation;
  }, []);

  const reservations = useMemo(
    () => allReservations.filter((reservation) => reservation.buyerId === userId),
    [allReservations, userId],
  );
  const agentReservations = useMemo(
    () => allReservations.filter((reservation) => reservation.agentId === userId),
    [allReservations, userId],
  );

  const createReservation = useCallback(
    async (input: NewReservationInput) => {
      if (!user) throw new Error('Please sign in to reserve a parcel.');
      const { data, error } = await supabase.rpc('create_reservation', {
        p_listing_id: input.listingId,
        p_method: input.method,
        p_name: input.buyer.name,
        p_email: input.buyer.email,
        p_phone: input.buyer.phone,
      });
      if (error) throw new Error(reservationErrorMessage(error));
      notifyNotificationsChanged();
      return syncReservation(data as ReservationRow);
    },
    [user, syncReservation],
  );

  const cancelReservation = useCallback(
    async (reference: string) => {
      if (!user) throw new Error('Please sign in to manage reservations.');
      const { data, error } = await supabase.rpc('cancel_reservation', {
        p_reference: reference,
      });
      if (error) throw new Error(reservationErrorMessage(error));
      notifyNotificationsChanged();
      return syncReservation(data as ReservationRow);
    },
    [user, syncReservation],
  );

  /** Agent-only: advances a reservation one stage (the listing's advisor). */
  const advanceReservation = useCallback(
    async (reference: string) => {
      if (!user) throw new Error('Please sign in to manage reservations.');
      const { data, error } = await supabase.rpc('advance_reservation', {
        p_reference: reference,
      });
      if (error) throw new Error(reservationErrorMessage(error));
      notifyNotificationsChanged();
      return syncReservation(data as ReservationRow);
    },
    [user, syncReservation],
  );

  const reservationByReference = useCallback(
    (reference: string) => reservations.find((reservation) => reservation.reference === reference),
    [reservations],
  );

  const activeCount = useMemo(
    () =>
      reservations.filter(
        (reservation) => reservation.status !== 'cancelled' && reservation.status !== 'completed',
      ).length,
    [reservations],
  );

  const value = useMemo(
    () => ({
      reservations,
      agentReservations,
      activeCount,
      loading,
      loadError,
      refresh,
      createReservation,
      cancelReservation,
      advanceReservation,
      reservationByReference,
    }),
    [
      reservations,
      agentReservations,
      activeCount,
      loading,
      loadError,
      refresh,
      createReservation,
      cancelReservation,
      advanceReservation,
      reservationByReference,
    ],
  );

  return <ReservationsContext.Provider value={value}>{children}</ReservationsContext.Provider>;
}

export function useReservations() {
  const context = useContext(ReservationsContext);
  if (!context) throw new Error('useReservations must be used within ReservationsProvider');
  return context;
}
