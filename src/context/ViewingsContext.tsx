import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { listings } from '../data';
import { addDays, getAvailableSlots, toDateKey } from '../lib/schedule';
import type { Viewing } from '../types';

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
  activeCount: number;
  addViewing: (input: ViewingInput) => Viewing;
  rescheduleViewing: (id: string, request: ViewingRequest) => void;
  cancelViewing: (id: string) => void;
}

const ViewingsContext = createContext<ViewingsContextValue | null>(null);

function findSeedDate() {
  let candidate = addDays(new Date(), 5);

  for (let attempt = 0; attempt < 21; attempt += 1) {
    const key = toDateKey(candidate);
    if (getAvailableSlots(key).includes('10:30')) return key;
    candidate = addDays(candidate, 1);
  }

  return toDateKey(addDays(new Date(), 5));
}

function createSeedViewings(): Viewing[] {
  const listingId = listings.some((listing) => listing.id === 'KSN01')
    ? 'KSN01'
    : listings[0].id;

  return [
    {
      id: 'viewing-seed-confirmed',
      reference: 'KSN-V-2048',
      listingId,
      dateKey: findSeedDate(),
      time: '10:30',
      status: 'confirmed',
      contactName: 'Guest visitor',
      contactEmail: 'guest@ksnland.ph',
      contactPhone: '+63 917 000 0000',
      note: 'Meet in Bunga. Boundaries will be walked with the sellers — bring a copy of the tax declaration.',
      createdAt: new Date().toISOString(),
    },
  ];
}

export function ViewingsProvider({ children }: { children: ReactNode }) {
  const [viewings, setViewings] = useState<Viewing[]>(createSeedViewings);
  const referenceCounter = useRef(2049);

  const addViewing = useCallback((input: ViewingInput) => {
    const reference = `KSN-V-${referenceCounter.current}`;
    referenceCounter.current += 1;

    const viewing: Viewing = {
      id: `viewing-${Date.now()}-${referenceCounter.current}`,
      reference,
      ...input,
      status: 'requested',
      createdAt: new Date().toISOString(),
    };

    setViewings((current) => [viewing, ...current]);
    return viewing;
  }, []);

  const rescheduleViewing = useCallback((id: string, request: ViewingRequest) => {
    setViewings((current) =>
      current.map((viewing) => {
        if (viewing.id !== id) return viewing;
        if (viewing.status !== 'requested' && viewing.status !== 'confirmed') return viewing;
        return { ...viewing, ...request, status: 'requested' };
      }),
    );
  }, []);

  const cancelViewing = useCallback((id: string) => {
    setViewings((current) =>
      current.map((viewing) => {
        if (viewing.id !== id) return viewing;
        if (viewing.status === 'completed' || viewing.status === 'cancelled') return viewing;
        return { ...viewing, status: 'cancelled' };
      }),
    );
  }, []);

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
      activeCount,
      addViewing,
      rescheduleViewing,
      cancelViewing,
    }),
    [viewings, activeCount, addViewing, rescheduleViewing, cancelViewing],
  );

  return <ViewingsContext.Provider value={value}>{children}</ViewingsContext.Provider>;
}

export function useViewings() {
  const context = useContext(ViewingsContext);
  if (!context) throw new Error('useViewings must be used within ViewingsProvider');
  return context;
}
