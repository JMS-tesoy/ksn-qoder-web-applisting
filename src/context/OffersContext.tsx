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
import { errorMessage, toOffer, type OfferEventRow, type OfferRow } from '../lib/db';
import type { Offer, OfferTerms } from '../types';
import { useAuth } from './AuthContext';

interface NewOfferInput {
  listingId: string;
  amount: number;
  terms: OfferTerms;
  message: string;
  buyer: { name: string; email: string; phone: string };
}

interface OffersContextValue {
  offers: Offer[];
  agentOffers: Offer[];
  activeCount: number;
  loading: boolean;
  createOffer: (input: NewOfferInput) => Promise<Offer>;
  withdrawOffer: (reference: string) => Promise<Offer>;
  simulateAdvisorReview: (reference: string) => Promise<Offer>;
  respondToCounter: (reference: string, accept: boolean) => Promise<Offer>;
  offerByReference: (reference: string) => Offer | undefined;
  activeOfferForListing: (listingId: string) => Offer | undefined;
}

const OffersContext = createContext<OffersContextValue | null>(null);

export function offerErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/OFFER_ALREADY_ACTIVE/.test(message)) {
    return 'This parcel already has an active offer from another buyer.';
  }
  if (/OFFER_TOO_HIGH/.test(message)) return 'Your offer cannot exceed 120% of the asking price.';
  if (/CANNOT_OFFER_OWN_LISTING/.test(message)) return 'You cannot make an offer on your own listing.';
  if (/INVALID_AMOUNT/.test(message)) return 'Enter an offer of at least ₱100,000.';
  if (/INVALID_TERMS/.test(message)) return 'Choose how you plan to pay.';
  if (/INVALID_MESSAGE/.test(message)) return 'Keep your note to the seller under 400 characters.';
  if (/INVALID_NAME/.test(message)) return 'Enter the name for this offer.';
  if (/INVALID_EMAIL/.test(message)) return 'Enter a valid email address.';
  if (/INVALID_PHONE/.test(message)) return 'Enter a valid phone number.';
  if (/OFFER_NOT_FOUND/.test(message)) return 'We could not find that offer.';
  if (/OFFER_NOT_SUBMITTED/.test(message)) return 'This offer has already been reviewed.';
  if (/OFFER_NOT_COUNTERED/.test(message)) return 'This offer is not awaiting a response.';
  if (/OFFER_ALREADY_ACCEPTED/.test(message)) {
    return 'This offer was already accepted and cannot be withdrawn.';
  }
  if (/INVALID_RESPONSE/.test(message)) return 'Choose whether to accept or decline the counteroffer.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'This listing is no longer available.';
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage offers.';
  return message || 'Something went wrong with your offer. Please try again.';
}

type OfferWithEventsRow = OfferRow & { offer_events: OfferEventRow[] };

async function fetchOffers(): Promise<Offer[]> {
  const { data, error } = await supabase
    .from('offers')
    .select('*, offer_events(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return ((data ?? []) as OfferWithEventsRow[]).map((row) =>
    toOffer(row, row.offer_events ?? []),
  );
}

async function fetchOffer(reference: string): Promise<Offer | null> {
  const { data, error } = await supabase
    .from('offers')
    .select('*, offer_events(*)')
    .eq('reference', reference)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as OfferWithEventsRow;
  return toOffer(row, row.offer_events ?? []);
}

function notifyNotificationsChanged() {
  window.dispatchEvent(new Event('ksn:notifications-changed'));
}

export function OffersProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [allOffers, setAllOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const next = await fetchOffers();
      setAllOffers(next);
    } catch {
      // Keep the last loaded offers if a background refresh fails.
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setAllOffers([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchOffers()
      .then((next) => {
        if (!cancelled) setAllOffers(next);
      })
      .catch(() => {
        if (!cancelled) setAllOffers([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const refreshOnChange = () => {
      void refresh();
    };
    const channel = supabase
      .channel(`offers-${user.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'offers', filter: `buyer_id=eq.${user.id}` },
        refreshOnChange,
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'offers', filter: `agent_id=eq.${user.id}` },
        refreshOnChange,
      )
      .subscribe();
    window.addEventListener('ksn:offers-changed', refreshOnChange);

    return () => {
      cancelled = true;
      window.removeEventListener('ksn:offers-changed', refreshOnChange);
      void supabase.removeChannel(channel);
    };
  }, [user, refresh]);

  const syncOffer = useCallback(async (row: OfferRow): Promise<Offer> => {
    let offer: Offer | null = null;
    try {
      offer = await fetchOffer(row.reference);
    } catch {
      offer = null;
    }
    const fallback = toOffer(row);
    setAllOffers((current) => {
      const previous = current.find((item) => item.id === row.id);
      const next = offer ?? { ...fallback, history: previous?.history ?? [] };
      return current.some((item) => item.id === next.id)
        ? current.map((item) => (item.id === next.id ? next : item))
        : [next, ...current];
    });
    return offer ?? fallback;
  }, []);

  const offers = useMemo(
    () => allOffers.filter((offer) => offer.buyerId === userId),
    [allOffers, userId],
  );
  const agentOffers = useMemo(
    () => allOffers.filter((offer) => offer.agentId === userId),
    [allOffers, userId],
  );

  const createOffer = useCallback(
    async (input: NewOfferInput) => {
      if (!user) throw new Error('Please sign in to make an offer.');
      const { data, error } = await supabase.rpc('submit_offer', {
        p_listing_id: input.listingId,
        p_amount: input.amount,
        p_terms: input.terms,
        p_message: input.message.trim(),
        p_name: input.buyer.name,
        p_email: input.buyer.email,
        p_phone: input.buyer.phone,
      });
      if (error) throw new Error(offerErrorMessage(error));
      notifyNotificationsChanged();
      return syncOffer(data as OfferRow);
    },
    [user, syncOffer],
  );

  const withdrawOffer = useCallback(
    async (reference: string) => {
      if (!user) throw new Error('Please sign in to manage offers.');
      const { data, error } = await supabase.rpc('withdraw_offer', { p_reference: reference });
      if (error) throw new Error(offerErrorMessage(error));
      notifyNotificationsChanged();
      return syncOffer(data as OfferRow);
    },
    [user, syncOffer],
  );

  const simulateAdvisorReview = useCallback(
    async (reference: string) => {
      if (!user) throw new Error('Please sign in to manage offers.');
      const { data, error } = await supabase.rpc('simulate_offer_review', {
        p_reference: reference,
      });
      if (error) throw new Error(offerErrorMessage(error));
      return syncOffer(data as OfferRow);
    },
    [user, syncOffer],
  );

  const respondToCounter = useCallback(
    async (reference: string, accept: boolean) => {
      if (!user) throw new Error('Please sign in to manage offers.');
      const { data, error } = await supabase.rpc('respond_to_offer', {
        p_reference: reference,
        p_accept: accept,
      });
      if (error) throw new Error(offerErrorMessage(error));
      notifyNotificationsChanged();
      return syncOffer(data as OfferRow);
    },
    [user, syncOffer],
  );

  const offerByReference = useCallback(
    (reference: string) => offers.find((offer) => offer.reference === reference),
    [offers],
  );

  const activeOfferForListing = useCallback(
    (listingId: string) =>
      offers.find(
        (offer) =>
          offer.listingId === listingId &&
          (offer.status === 'submitted' || offer.status === 'countered'),
      ),
    [offers],
  );

  const activeCount = useMemo(
    () =>
      offers.filter((offer) => offer.status === 'submitted' || offer.status === 'countered')
        .length,
    [offers],
  );

  const value = useMemo(
    () => ({
      offers,
      agentOffers,
      activeCount,
      loading,
      createOffer,
      withdrawOffer,
      simulateAdvisorReview,
      respondToCounter,
      offerByReference,
      activeOfferForListing,
    }),
    [
      offers,
      agentOffers,
      activeCount,
      loading,
      createOffer,
      withdrawOffer,
      simulateAdvisorReview,
      respondToCounter,
      offerByReference,
      activeOfferForListing,
    ],
  );

  return <OffersContext.Provider value={value}>{children}</OffersContext.Provider>;
}

export function useOffers() {
  const context = useContext(OffersContext);
  if (!context) throw new Error('useOffers must be used within OffersProvider');
  return context;
}
