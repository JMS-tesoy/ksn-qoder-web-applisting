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
import { useListings } from './ListingsContext';
import type { Offer, OfferTerms } from '../types';

interface NewOfferInput {
  listingId: string;
  amount: number;
  terms: OfferTerms;
  message: string;
  buyer: { name: string; email: string; phone: string };
}

interface OffersContextValue {
  offers: Offer[];
  activeCount: number;
  createOffer: (input: NewOfferInput) => Offer;
  withdrawOffer: (reference: string) => void;
  simulateAdvisorReview: (reference: string) => Offer | null;
  respondToCounter: (reference: string, accept: boolean) => Offer | null;
  offerByReference: (reference: string) => Offer | undefined;
  activeOfferForListing: (listingId: string) => Offer | undefined;
}

const OffersContext = createContext<OffersContextValue | null>(null);

const SEED_BUYER = {
  name: 'Isabel Santos',
  email: 'isabel.santos@example.com',
  phone: '+63 917 555 0134',
};

function roundToTenThousand(value: number) {
  return Math.round(value / 10000) * 10000;
}

function createSeedOffers(): Offer[] {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'offer-seed-1',
      reference: 'KSN-O-1039',
      listingId: 'KSNOAC',
      amount: 8_900_000,
      terms: 'bank',
      message: 'We like the ocean outlook. Happy to move quickly with a bank loan pre-approved.',
      status: 'countered',
      createdAt: daysAgo(2),
      counterAmount: 9_100_000,
      history: [
        { at: daysAgo(2), label: 'Offer submitted' },
        {
          at: daysAgo(1),
          label: 'Advisor countered at ₱9,100,000',
          note: 'Seller can settle at this figure with the standard 90-day closing.',
        },
      ],
      buyer: SEED_BUYER,
    },
    {
      id: 'offer-seed-2',
      reference: 'KSN-O-1021',
      listingId: 'KSN02',
      amount: 6_780_000,
      terms: 'cash',
      message: 'Cash purchase for the titled farmland, flexible on the turnover date.',
      status: 'accepted',
      createdAt: daysAgo(21),
      respondedAt: daysAgo(19),
      history: [
        { at: daysAgo(21), label: 'Offer submitted' },
        { at: daysAgo(20), label: 'Advisor countered at ₱6,900,000' },
        { at: daysAgo(19), label: 'Counteroffer accepted' },
      ],
      buyer: SEED_BUYER,
    },
  ];
}

export function OffersProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { listings } = useListings();
  const isDemoBuyer = user?.email === DEMO_BUYER_EMAIL;
  const [offers, setOffers] = useState<Offer[]>(() =>
    isDemoBuyer ? createSeedOffers() : [],
  );
  const sequence = useRef(1040);

  useEffect(() => {
    setOffers(isDemoBuyer ? createSeedOffers() : []);
    sequence.current = 1040;
  }, [user?.id, isDemoBuyer]);

  const createOffer = useCallback(
    (input: NewOfferInput) => {
      const existing = offers.find(
        (offer) =>
          offer.listingId === input.listingId &&
          (offer.status === 'submitted' || offer.status === 'countered'),
      );
      if (existing) return existing;

      sequence.current += 1;
      const offer: Offer = {
        id: `offer-${Date.now()}`,
        reference: `KSN-O-${sequence.current}`,
        listingId: input.listingId,
        amount: input.amount,
        terms: input.terms,
        message: input.message.trim(),
        status: 'submitted',
        createdAt: new Date().toISOString(),
        history: [{ at: new Date().toISOString(), label: 'Offer submitted' }],
        buyer: input.buyer,
      };

      setOffers((current) => [offer, ...current]);
      return offer;
    },
    [offers],
  );

  const withdrawOffer = useCallback((reference: string) => {
    const now = new Date().toISOString();
    setOffers((current) =>
      current.map((offer) =>
        offer.reference === reference && offer.status !== 'accepted'
          ? {
              ...offer,
              status: 'withdrawn',
              respondedAt: now,
              history: [...offer.history, { at: now, label: 'Offer withdrawn' }],
            }
          : offer,
      ),
    );
  }, []);

  const simulateAdvisorReview = useCallback(
    (reference: string) => {
      const offer = offers.find((item) => item.reference === reference);
      if (!offer || offer.status !== 'submitted') return null;

      const listing = listings.find((item) => item.id === offer.listingId);
      const asking = listing?.price ?? offer.amount * 1.05;
      const counter = roundToTenThousand((offer.amount + asking) / 2);
      const now = new Date().toISOString();
      const countered: Offer = {
        ...offer,
        status: 'countered',
        counterAmount: counter,
        history: [
          ...offer.history,
          {
            at: now,
            label: `Advisor countered at ₱${counter.toLocaleString('en-PH')}`,
            note: 'Seller is open to this figure. Accept to lock the price.',
          },
        ],
      };

      setOffers((current) =>
        current.map((item) => (item.reference === reference ? countered : item)),
      );
      return countered;
    },
    [offers, listings],
  );

  const respondToCounter = useCallback(
    (reference: string, accept: boolean) => {
      const offer = offers.find((item) => item.reference === reference);
      if (!offer || offer.status !== 'countered') return null;

      const now = new Date().toISOString();
      const responded: Offer = {
        ...offer,
        status: accept ? 'accepted' : 'declined',
        respondedAt: now,
        amount: accept && offer.counterAmount ? offer.counterAmount : offer.amount,
        history: [
          ...offer.history,
          { at: now, label: accept ? 'Counteroffer accepted' : 'Counteroffer declined' },
        ],
      };

      setOffers((current) =>
        current.map((item) => (item.reference === reference ? responded : item)),
      );
      return responded;
    },
    [offers],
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
      activeCount,
      createOffer,
      withdrawOffer,
      simulateAdvisorReview,
      respondToCounter,
      offerByReference,
      activeOfferForListing,
    }),
    [
      offers,
      activeCount,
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
