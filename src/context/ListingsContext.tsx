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
import { toListing, type ListingRow } from '../lib/db';
import type { Listing } from '../types';

export type ListingsStatus = 'loading' | 'ready' | 'error';

interface ListingsContextValue {
  listings: Listing[];
  status: ListingsStatus;
  error: string | null;
  retry: () => void;
  listingBySlug: (slug: string) => Listing | undefined;
  featuredListings: Listing[];
  cityCounts: Record<string, number>;
  averagePricePerSqm: number;
  totalListedHectares: number;
}

const ListingsContext = createContext<ListingsContextValue | null>(null);

export function ListingsProvider({ children }: { children: ReactNode }) {
  const [listings, setListings] = useState<Listing[]>([]);
  const [status, setStatus] = useState<ListingsStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError(null);

    supabase
      .from('listings')
      .select('*')
      .eq('status', 'active')
      .order('id', { ascending: true })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setError(queryError.message);
          setStatus('error');
          return;
        }
        setListings(((data ?? []) as ListingRow[]).map(toListing));
        setStatus('ready');
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const refreshListings = useCallback(async () => {
    try {
      const { data, error: queryError } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active')
        .order('id', { ascending: true });
      if (queryError) return;
      setListings(((data ?? []) as ListingRow[]).map(toListing));
      setStatus('ready');
      setError(null);
    } catch {
      // Keep the current catalog if a background refresh fails.
    }
  }, []);

  useEffect(() => {
    const handle = () => {
      void refreshListings();
    };
    const topic = `catalog-listings-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const channel = supabase
      .channel(topic)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, handle)
      .subscribe();
    window.addEventListener('ksn:listings-changed', handle);
    return () => {
      window.removeEventListener('ksn:listings-changed', handle);
      void supabase.removeChannel(channel);
    };
  }, [refreshListings]);

  const value = useMemo<ListingsContextValue>(() => {
    const featuredListings = listings.filter((listing) => listing.featured);
    const cityCounts = listings.reduce<Record<string, number>>((counts, listing) => {
      counts[listing.city] = (counts[listing.city] ?? 0) + 1;
      return counts;
    }, {});
    const totalArea = listings.reduce((total, listing) => total + listing.areaSqm, 0);
    const pricedListings = listings.filter(
      (listing): listing is Listing & { price: number } => listing.price !== null,
    );
    const pricedArea = pricedListings.reduce((total, listing) => total + listing.areaSqm, 0);
    const averagePricePerSqm = pricedArea
      ? Math.round(
          pricedListings.reduce((total, listing) => total + listing.price, 0) / pricedArea,
        )
      : 0;

    return {
      listings,
      status,
      error,
      retry,
      listingBySlug: (slug: string) => listings.find((listing) => listing.slug === slug),
      featuredListings,
      cityCounts,
      averagePricePerSqm,
      totalListedHectares: totalArea / 10_000,
    };
  }, [listings, status, error, retry]);

  return <ListingsContext.Provider value={value}>{children}</ListingsContext.Provider>;
}

export function useListings() {
  const context = useContext(ListingsContext);
  if (!context) throw new Error('useListings must be used within ListingsProvider');
  return context;
}
