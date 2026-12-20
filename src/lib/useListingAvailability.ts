import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { errorMessage } from './db';
import { maxBookableDate, minBookableDate, toDateKey } from './schedule';

export interface ListingAvailability {
  slotsByDate: Record<string, string[]>;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useListingAvailability(listingId: string | undefined, active: boolean): ListingAvailability {
  const [slotsByDate, setSlotsByDate] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!listingId || !active) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);

    supabase
      .rpc('available_slots', {
        p_listing_id: listingId,
        p_from: toDateKey(minBookableDate()),
        p_to: toDateKey(maxBookableDate()),
      })
      .then(({ data, error: queryError }) => {
        if (cancelled) return;
        if (queryError) {
          setSlotsByDate({});
          setError(errorMessage(queryError, 'Unable to load available times.'));
          setLoading(false);
          return;
        }
        const grouped: Record<string, string[]> = {};
        for (const row of (data ?? []) as { date_key: string; time_slot: string }[]) {
          (grouped[row.date_key] ??= []).push(row.time_slot);
        }
        setSlotsByDate(grouped);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listingId, active, attempt]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { slotsByDate, loading, error, reload };
}
