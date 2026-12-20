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
import { DEMO_BUYER_EMAIL } from '../lib/demoAccounts';
import { useAuth } from './AuthContext';
import { nextReservationStatus, RESERVATION_FEE } from '../lib/reservations';
import type { PaymentMethod, Reservation } from '../types';

interface NewReservationInput {
  listingId: string;
  method: PaymentMethod;
  buyer: { name: string; email: string; phone: string };
}

interface ReservationsContextValue {
  reservations: Reservation[];
  activeCount: number;
  createReservation: (input: NewReservationInput) => Reservation;
  cancelReservation: (reference: string) => void;
  advanceReservation: (reference: string) => Reservation | null;
  reservationByReference: (reference: string) => Reservation | undefined;
}

const ReservationsContext = createContext<ReservationsContextValue | null>(null);

const SEED_BUYER = {
  name: 'Isabel Santos',
  email: 'isabel.santos@example.com',
  phone: '+63 917 555 0134',
};

function createSeedReservations(): Reservation[] {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'res-seed-1',
      reference: 'KSN-R-2481',
      listingId: 'KSNC1',
      fee: RESERVATION_FEE,
      method: 'bank',
      status: 'due-diligence',
      reservedAt: daysAgo(6),
      buyer: SEED_BUYER,
    },
    {
      id: 'res-seed-2',
      reference: 'KSN-R-2464',
      listingId: 'KSNA',
      fee: RESERVATION_FEE,
      method: 'gcash',
      status: 'completed',
      reservedAt: daysAgo(26),
      buyer: SEED_BUYER,
    },
  ];
}

export function ReservationsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isDemoBuyer = user?.email === DEMO_BUYER_EMAIL;
  const [reservations, setReservations] = useState<Reservation[]>(() =>
    isDemoBuyer ? createSeedReservations() : [],
  );
  const sequence = useRef(2482);

  useEffect(() => {
    setReservations(isDemoBuyer ? createSeedReservations() : []);
    sequence.current = 2482;
  }, [user?.id, isDemoBuyer]);

  const createReservation = useCallback(
    (input: NewReservationInput) => {
      const existing = reservations.find(
        (reservation) =>
          reservation.listingId === input.listingId &&
          reservation.status !== 'cancelled' &&
          reservation.status !== 'completed',
      );
      if (existing) return existing;

      sequence.current += 1;
      const reference = `KSN-R-${sequence.current}`;
      const reservation: Reservation = {
        id: `res-${Date.now()}`,
        reference,
        listingId: input.listingId,
        fee: RESERVATION_FEE,
        method: input.method,
        status: 'reserved',
        reservedAt: new Date().toISOString(),
        buyer: input.buyer,
      };

      setReservations((current) => [reservation, ...current]);
      return reservation;
    },
    [reservations],
  );

  const cancelReservation = useCallback((reference: string) => {
    setReservations((current) =>
      current.map((reservation) =>
        reservation.reference === reference ? { ...reservation, status: 'cancelled' } : reservation,
      ),
    );
  }, []);

  const advanceReservation = useCallback(
    (reference: string) => {
      const reservation = reservations.find((item) => item.reference === reference);
      if (!reservation) return null;
      const next = nextReservationStatus(reservation.status);
      if (!next) return null;

      const advanced: Reservation = { ...reservation, status: next };
      setReservations((current) =>
        current.map((item) => (item.reference === reference ? advanced : item)),
      );
      return advanced;
    },
    [reservations],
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
      activeCount,
      createReservation,
      cancelReservation,
      advanceReservation,
      reservationByReference,
    }),
    [
      reservations,
      activeCount,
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
