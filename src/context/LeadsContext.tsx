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
import { supabase } from '../lib/supabase';
import {
  errorMessage,
  toAgentLead,
  type AgentLeadOverrideRow,
  type AgentLeadRow,
} from '../lib/db';
import { hasActiveAgentAccess } from '../lib/account';
import { LEAD_STATUS_ORDER } from '../lib/leads';
import { offerTermsLabel } from '../lib/offers';
import { formatPeso } from '../lib/utils';
import { formatViewingDate } from '../lib/schedule';
import type { Lead, LeadSource, LeadStatus, Offer, Viewing } from '../types';
import { useAuth } from './AuthContext';
import { useOffers } from './OffersContext';
import { useViewings } from './ViewingsContext';

interface LeadsContextValue {
  leads: Lead[];
  statusCounts: Record<LeadStatus, number>;
  newCount: number;
  loading: boolean;
  updateLeadStatus: (id: string, status: LeadStatus) => Promise<void>;
  simulateLead: () => Promise<Lead>;
}

const LeadsContext = createContext<LeadsContextValue | null>(null);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function leadErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage leads.';
  if (/AGENT_ACCESS_REQUIRED/.test(message)) {
    return 'Only active KSN advisors can manage leads.';
  }
  if (/LEAD_NOT_FOUND/.test(message)) return 'We could not find that lead.';
  if (/LEAD_STATUS_REGRESSION/.test(message)) return 'Leads move forward only — choose a later stage.';
  if (/INVALID_LEAD_KEY|INVALID_STATUS/.test(message)) return 'That lead status is not allowed.';
  if (/INVALID_NAME/.test(message)) return 'Enter the lead’s name.';
  if (/INVALID_EMAIL/.test(message)) return 'Enter a valid email address.';
  if (/INVALID_PHONE/.test(message)) return 'Enter a valid phone number.';
  if (/INVALID_SOURCE/.test(message)) return 'Choose a lead source.';
  if (/INVALID_NOTE/.test(message)) return 'Keep the lead note under 500 characters.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'That listing is not one of yours.';
  return message || 'Something went wrong with that lead. Please try again.';
}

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
  const { user } = useAuth();
  const { agentViewings } = useViewings();
  const { agentOffers } = useOffers();
  const isAgent = hasActiveAgentAccess(user);
  const userId = user?.id;
  const [storedLeads, setStoredLeads] = useState<Lead[]>([]);
  const [overrides, setOverrides] = useState<
    Record<string, { status: LeadStatus; lastTouchAt: string }>
  >({});
  const [loading, setLoading] = useState(false);
  const simulateCounter = useRef(0);

  useEffect(() => {
    if (!userId || !isAgent) {
      setStoredLeads([]);
      setOverrides({});
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([
      supabase.from('agent_leads').select('*').order('created_at', { ascending: false }),
      supabase.from('agent_lead_overrides').select('*'),
    ])
      .then(([leadsResult, overridesResult]) => {
        if (cancelled) return;
        if (!leadsResult.error) {
          setStoredLeads(((leadsResult.data ?? []) as AgentLeadRow[]).map(toAgentLead));
        }
        if (!overridesResult.error) {
          const next: Record<string, { status: LeadStatus; lastTouchAt: string }> = {};
          for (const row of (overridesResult.data ?? []) as AgentLeadOverrideRow[]) {
            next[row.lead_key] = { status: row.status, lastTouchAt: row.last_touch_at };
          }
          setOverrides(next);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, isAgent]);

  const leads = useMemo(() => {
    if (!isAgent) return [];
    const derived = [
      ...agentViewings
        .filter((viewing) => viewing.status !== 'cancelled' && viewing.agentId === userId)
        .map(viewingToLead),
      ...agentOffers
        .filter((offer) => offer.status !== 'withdrawn')
        .map(offerToLead),
    ];

    return [...storedLeads, ...derived].map((lead) => {
      const override = overrides[lead.id];
      if (!override) return lead;
      const status =
        LEAD_STATUS_ORDER[override.status] >= LEAD_STATUS_ORDER[lead.status]
          ? override.status
          : lead.status;
      return { ...lead, status, lastTouchAt: override.lastTouchAt };
    });
  }, [isAgent, userId, agentViewings, agentOffers, storedLeads, overrides]);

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

  const updateLeadStatus = useCallback(
    async (id: string, status: LeadStatus) => {
      if (!userId || !isAgent) throw new Error('Only active KSN advisors can manage leads.');
      if (UUID_RE.test(id)) {
        const { data, error } = await supabase.rpc('update_agent_lead_status', {
          p_lead_id: id,
          p_status: status,
        });
        if (error) throw new Error(leadErrorMessage(error));
        const updated = toAgentLead(data as AgentLeadRow);
        setStoredLeads((current) =>
          current.map((lead) => (lead.id === updated.id ? updated : lead)),
        );
        return;
      }
      const { data, error } = await supabase.rpc('set_lead_override', {
        p_lead_key: id,
        p_status: status,
      });
      if (error) throw new Error(leadErrorMessage(error));
      const row = data as AgentLeadOverrideRow;
      setOverrides((current) => ({
        ...current,
        [row.lead_key]: { status: row.status, lastTouchAt: row.last_touch_at },
      }));
    },
    [userId, isAgent],
  );

  const simulateLead = useCallback(async () => {
    if (!userId || !isAgent) throw new Error('Only active KSN advisors can manage leads.');
    const sample = SAMPLE_LEADS[simulateCounter.current % SAMPLE_LEADS.length];
    simulateCounter.current += 1;
    const { data: owned } = await supabase
      .from('listings')
      .select('id')
      .eq('agent_id', userId)
      .order('listed_at', { ascending: false })
      .limit(1);
    const listingId = ((owned ?? []) as Array<{ id?: string }>)[0]?.id ?? '';
    const { data, error } = await supabase.rpc('add_agent_lead', {
      p_listing_id: listingId,
      p_name: sample.name,
      p_email: `${sample.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      p_phone: '+63 917 555 0100',
      p_source: sample.source,
      p_note: sample.note,
    });
    if (error) throw new Error(leadErrorMessage(error));
    const lead = toAgentLead(data as AgentLeadRow);
    setStoredLeads((current) => [lead, ...current.filter((item) => item.id !== lead.id)]);
    return lead;
  }, [userId, isAgent]);

  const value = useMemo(
    () => ({
      leads,
      statusCounts,
      newCount: statusCounts.new,
      loading,
      updateLeadStatus,
      simulateLead,
    }),
    [leads, statusCounts, loading, updateLeadStatus, simulateLead],
  );

  return <LeadsContext.Provider value={value}>{children}</LeadsContext.Provider>;
}

export function useLeads() {
  const context = useContext(LeadsContext);
  if (!context) throw new Error('useLeads must be used within LeadsProvider');
  return context;
}
