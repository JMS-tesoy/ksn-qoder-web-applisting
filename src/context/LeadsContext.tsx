import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useListings } from './ListingsContext';
import { LEAD_STATUS_ORDER } from '../lib/leads';
import { offerTermsLabel } from '../lib/offers';
import { formatPeso } from '../lib/utils';
import { formatViewingDate } from '../lib/schedule';
import type { Lead, LeadSource, LeadStatus, Offer, Viewing } from '../types';
import { useOffers } from './OffersContext';
import { useViewings } from './ViewingsContext';

interface LeadsContextValue {
  leads: Lead[];
  statusCounts: Record<LeadStatus, number>;
  newCount: number;
  updateLeadStatus: (id: string, status: LeadStatus) => void;
  simulateLead: () => Lead;
}

const LeadsContext = createContext<LeadsContextValue | null>(null);

function createSeedLeads(): Lead[] {
  const now = Date.now();
  const hoursAgo = (hours: number) => new Date(now - hours * 60 * 60 * 1000).toISOString();

  return [
    {
      id: 'lead-seed-3012',
      name: 'Marisol Tan',
      email: 'marisol.tan@example.com',
      phone: '+63 917 555 0182',
      listingId: 'KSN01',
      source: 'direct',
      status: 'new',
      note: 'Called about installment terms — wants the 35/35/30 schedule confirmed in writing.',
      createdAt: hoursAgo(3),
      reference: 'KSN-L-3012',
    },
    {
      id: 'lead-seed-3008',
      name: 'Daniel & Ria Lim',
      email: 'daniel.lim@example.com',
      phone: '+63 918 555 0147',
      listingId: 'KSNOAC',
      source: 'viewing',
      status: 'contacted',
      note: 'Bringing their contractor for a second walk-through before deciding.',
      createdAt: hoursAgo(26),
      lastTouchAt: hoursAgo(5),
      reference: 'KSN-L-3008',
    },
    {
      id: 'lead-seed-3003',
      name: 'Anton Villanueva',
      email: 'anton.v@example.com',
      phone: '+63 920 555 0119',
      listingId: 'KSNMTD-1',
      source: 'inquiry',
      status: 'qualified',
      note: 'Ready to move once the title processing timeline is confirmed in writing.',
      createdAt: hoursAgo(50),
      lastTouchAt: hoursAgo(4),
      reference: 'KSN-L-3003',
    },
    {
      id: 'lead-seed-2997',
      name: 'Grace Uy',
      email: 'grace.uy@example.com',
      phone: '+63 916 555 0166',
      listingId: 'KSNC1',
      source: 'offer',
      status: 'closed',
      note: 'Signed at 97% of asking — reservation deposit received.',
      createdAt: hoursAgo(12 * 24),
      lastTouchAt: hoursAgo(11 * 24),
      reference: 'KSN-L-2997',
    },
  ];
}

const SEED_LEADS = createSeedLeads();

const SAMPLE_LEADS: Array<{ name: string; source: LeadSource; note: string }> = [
  {
    name: 'Paolo Benitez',
    source: 'direct',
    note: 'Asked for the survey plan and a weekend walk-through.',
  },
  {
    name: 'Hannah Lim',
    source: 'inquiry',
    note: 'Comparing two coastal parcels — wants payment terms in writing.',
  },
  {
    name: 'Miguel & Anna Sison',
    source: 'viewing',
    note: 'Relocating from Manila; asked about school access and road conditions.',
  },
  {
    name: 'Marco Rossi',
    source: 'direct',
    note: 'Looking for farm land with a reliable water source.',
  },
];

function viewingToLead(viewing: Viewing): Lead {
  const status: LeadStatus =
    viewing.status === 'requested'
      ? 'new'
      : viewing.status === 'completed'
        ? 'qualified'
        : 'contacted';

  return {
    id: `lead-${viewing.id}`,
    name: viewing.contactName,
    email: viewing.contactEmail,
    phone: viewing.contactPhone,
    listingId: viewing.listingId,
    source: 'viewing',
    status,
    note: viewing.note.trim() || `Requested a walk-through on ${formatViewingDate(viewing.dateKey)}.`,
    createdAt: viewing.createdAt,
    reference: viewing.reference,
  };
}

function offerToLead(offer: Offer): Lead {
  const status: LeadStatus =
    offer.status === 'submitted' || offer.status === 'countered'
      ? 'new'
      : offer.status === 'accepted'
        ? 'qualified'
        : 'closed';

  const note =
    offer.status === 'accepted'
      ? `Offer accepted · ${formatPeso(offer.amount)} · ${offerTermsLabel(offer.terms)}`
      : offer.status === 'countered' && offer.counterAmount
        ? `Offer ${formatPeso(offer.amount)} · ${offerTermsLabel(offer.terms)} · seller countered at ${formatPeso(offer.counterAmount)}`
        : offer.status === 'declined'
          ? `Offer ${formatPeso(offer.amount)} · ${offerTermsLabel(offer.terms)} · declined`
          : offer.status === 'submitted'
            ? `Offer ${formatPeso(offer.amount)} · ${offerTermsLabel(offer.terms)} · awaiting your response`
            : `Offer ${formatPeso(offer.amount)} · ${offerTermsLabel(offer.terms)}`;

  return {
    id: `lead-${offer.id}`,
    name: offer.buyer.name,
    email: offer.buyer.email,
    phone: offer.buyer.phone,
    listingId: offer.listingId,
    source: 'offer',
    status,
    note,
    createdAt: offer.createdAt,
    reference: offer.reference,
  };
}

export function LeadsProvider({ children }: { children: ReactNode }) {
  const { listings } = useListings();
  const { viewings } = useViewings();
  const { offers } = useOffers();
  const [extraLeads, setExtraLeads] = useState<Lead[]>([]);
  const [overrides, setOverrides] = useState<
    Record<string, { status: LeadStatus; lastTouchAt: string }>
  >({});
  const sequence = useRef(3101);

  const leads = useMemo(() => {
    const derived = [
      ...viewings.filter((viewing) => viewing.status !== 'cancelled').map(viewingToLead),
      ...offers.filter((offer) => offer.status !== 'withdrawn').map(offerToLead),
    ];

    return [...extraLeads, ...SEED_LEADS, ...derived].map((lead) => {
      const override = overrides[lead.id];
      if (!override) return lead;
      const status =
        LEAD_STATUS_ORDER[override.status] >= LEAD_STATUS_ORDER[lead.status]
          ? override.status
          : lead.status;
      return { ...lead, ...override, status };
    });
  }, [viewings, offers, extraLeads, overrides]);

  const statusCounts = useMemo(
    () =>
      leads.reduce<Record<LeadStatus, number>>(
        (counts, lead) => {
          counts[lead.status] += 1;
          return counts;
        },
        { new: 0, contacted: 0, qualified: 0, closed: 0 },
      ),
    [leads],
  );

  const updateLeadStatus = useCallback((id: string, status: LeadStatus) => {
    setOverrides((current) => ({
      ...current,
      [id]: { status, lastTouchAt: new Date().toISOString() },
    }));
  }, []);

  const simulateLead = useCallback(() => {
    sequence.current += 1;
    const reference = `KSN-L-${sequence.current}`;
    const sample = SAMPLE_LEADS[sequence.current % SAMPLE_LEADS.length];
    const listing = listings[sequence.current % Math.max(listings.length, 1)];
    const lead: Lead = {
      id: `lead-sim-${sequence.current}`,
      name: sample.name,
      email: `${sample.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      phone: '+63 917 555 0100',
      listingId: listing?.id ?? 'KSN01',
      source: sample.source,
      status: 'new',
      note: sample.note,
      createdAt: new Date().toISOString(),
      reference,
    };

    setExtraLeads((current) => [lead, ...current]);
    return lead;
  }, [listings]);

  const value = useMemo(
    () => ({
      leads,
      statusCounts,
      newCount: statusCounts.new,
      updateLeadStatus,
      simulateLead,
    }),
    [leads, statusCounts, updateLeadStatus, simulateLead],
  );

  return <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>;
}

export function useLeads() {
  const context = useContext(LeadsContext);
  if (!context) throw new Error('useLeads must be used within LeadsProvider');
  return context;
}
