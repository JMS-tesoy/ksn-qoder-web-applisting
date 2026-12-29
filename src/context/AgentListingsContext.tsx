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
import { errorMessage, type ListingRow } from '../lib/db';
import { hasActiveAgentAccess } from '../lib/account';
import type { AgentListing, AgentListingStatus, PropertyType } from '../types';
import { useAuth } from './AuthContext';
import { useMessages } from './MessagesContext';
import { useViewings } from './ViewingsContext';

export interface AgentListingInput {
  title: string;
  city: string;
  barangay: string;
  propertyType: PropertyType;
  price: number;
  areaSqm: number;
  description: string;
  titleStatus: string;
  image: string;
}

interface AgentListingsContextValue {
  agentListings: AgentListing[];
  liveCount: number;
  loading: boolean;
  createListing: (
    input: AgentListingInput,
    status: 'active' | 'draft',
  ) => Promise<AgentListing>;
  updateListing: (id: string, input: AgentListingInput) => Promise<AgentListing>;
  setListingStatus: (id: string, status: AgentListingStatus) => Promise<AgentListing>;
  removeListing: (id: string) => Promise<void>;
}

const AgentListingsContext = createContext<AgentListingsContextValue | null>(null);

export function agentListingErrorMessage(error: unknown) {
  const message = errorMessage(error, '');
  if (/UNAUTHENTICATED/.test(message)) return 'Please sign in to manage listings.';
  if (/AGENT_ACCESS_REQUIRED/.test(message)) {
    return 'Only active KSN advisors can manage listings.';
  }
  if (/INVALID_TITLE/.test(message)) return 'Titles must be 8 to 90 characters.';
  if (/INVALID_CITY/.test(message)) return 'Choose a city.';
  if (/INVALID_BARANGAY/.test(message)) return 'Enter a barangay between 2 and 40 characters.';
  if (/INVALID_PROPERTY_TYPE/.test(message)) return 'Choose a supported land type.';
  if (/INVALID_PRICE/.test(message)) return 'Enter an asking price of at least ₱500,000.';
  if (/INVALID_AREA/.test(message)) return 'Enter a lot area of at least 100 m².';
  if (/INVALID_DESCRIPTION/.test(message)) return 'Keep the description under 500 characters.';
  if (/INVALID_TITLE_STATUS/.test(message)) return 'Choose a valid title status.';
  if (/INVALID_IMAGE/.test(message)) return 'Choose a cover photo.';
  if (/INVALID_STATUS_TRANSITION/.test(message)) return 'That status change is not allowed.';
  if (/INVALID_STATUS/.test(message)) return 'That status is not allowed.';
  if (/LISTING_NOT_FOUND/.test(message)) return 'We could not find that listing.';
  if (/LISTING_CREATE_CONFLICT/.test(message)) {
    return 'We could not create your listing because of a title conflict. Please try again.';
  }
  if (/LISTING_NOT_DRAFT/.test(message)) {
    return 'Only drafts can be deleted. Pause or mark the listing sold instead.';
  }
  return message || 'Something went wrong with your listing. Please try again.';
}

function notifyListingsChanged() {
  window.dispatchEvent(new Event('ksn:listings-changed'));
}

function toAgentListing(row: ListingRow, inquiries: number, viewings: number): AgentListing {
  return {
    id: row.id,
    title: row.title,
    city: row.city,
    barangay: row.barangay,
    province: row.province,
    propertyType: row.property_type,
    price: row.price === null ? null : Number(row.price),
    areaSqm: Number(row.area_sqm),
    status: row.status,
    views: 0,
    inquiries,
    viewings,
    listedAt: row.listed_at ?? undefined,
    updatedAt: row.updated_at ?? row.listed_at ?? '',
    image: row.images?.[0],
    description: row.description,
    titleStatus: row.title_status ?? undefined,
    publicSlug: row.status === 'active' ? row.slug : undefined,
  };
}

export function AgentListingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { agentThreads } = useMessages();
  const { agentViewings } = useViewings();
  const isAgent = hasActiveAgentAccess(user);
  const userId = user?.id;
  const [rows, setRows] = useState<ListingRow[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    try {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('agent_id', userId)
        .order('listed_at', { ascending: false });
      if (error) return;
      setRows((data ?? []) as ListingRow[]);
    } catch {
      // Keep the last loaded rows if a background refresh fails.
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || !isAgent) {
      setRows([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    supabase
      .from('listings')
      .select('*')
      .eq('agent_id', userId)
      .order('listed_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error) setRows((data ?? []) as ListingRow[]);
        setLoading(false);
      });

    const refreshOnChange = () => {
      void refresh();
    };
    const channel = supabase
      .channel(`agent-listings-${userId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'listings', filter: `agent_id=eq.${userId}` },
        refreshOnChange,
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [userId, isAgent, refresh]);

  const inquiryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const thread of agentThreads) {
      counts[thread.listingId] = (counts[thread.listingId] ?? 0) + 1;
    }
    return counts;
  }, [agentThreads]);

  const viewingCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const viewing of agentViewings) {
      if (viewing.status === 'cancelled') continue;
      counts[viewing.listingId] = (counts[viewing.listingId] ?? 0) + 1;
    }
    return counts;
  }, [agentViewings]);

  const agentListings = useMemo(
    () =>
      rows.map((row) =>
        toAgentListing(row, inquiryCounts[row.id] ?? 0, viewingCounts[row.id] ?? 0),
      ),
    [rows, inquiryCounts, viewingCounts],
  );

  const upsertRow = useCallback((row: ListingRow) => {
    setRows((current) =>
      current.some((item) => item.id === row.id)
        ? current.map((item) => (item.id === row.id ? row : item))
        : [row, ...current],
    );
  }, []);

  const createListing = useCallback(
    async (input: AgentListingInput, status: 'active' | 'draft') => {
      const { data, error } = await supabase.rpc('upsert_my_listing', {
        p_listing_id: '',
        p_title: input.title,
        p_city: input.city,
        p_barangay: input.barangay,
        p_property_type: input.propertyType,
        p_price: input.price,
        p_area_sqm: input.areaSqm,
        p_description: input.description,
        p_title_status: input.titleStatus,
        p_image: input.image,
        p_status: status,
      });
      if (error) throw new Error(agentListingErrorMessage(error));
      const row = data as ListingRow;
      upsertRow(row);
      notifyListingsChanged();
      return toAgentListing(row, inquiryCounts[row.id] ?? 0, viewingCounts[row.id] ?? 0);
    },
    [upsertRow, inquiryCounts, viewingCounts],
  );

  const updateListing = useCallback(
    async (id: string, input: AgentListingInput) => {
      const { data, error } = await supabase.rpc('upsert_my_listing', {
        p_listing_id: id,
        p_title: input.title,
        p_city: input.city,
        p_barangay: input.barangay,
        p_property_type: input.propertyType,
        p_price: input.price,
        p_area_sqm: input.areaSqm,
        p_description: input.description,
        p_title_status: input.titleStatus,
        p_image: input.image,
        p_status: '',
      });
      if (error) throw new Error(agentListingErrorMessage(error));
      const row = data as ListingRow;
      upsertRow(row);
      notifyListingsChanged();
      return toAgentListing(row, inquiryCounts[row.id] ?? 0, viewingCounts[row.id] ?? 0);
    },
    [upsertRow, inquiryCounts, viewingCounts],
  );

  const setListingStatus = useCallback(
    async (id: string, status: AgentListingStatus) => {
      const { data, error } = await supabase.rpc('set_my_listing_status', {
        p_listing_id: id,
        p_status: status,
      });
      if (error) throw new Error(agentListingErrorMessage(error));
      const row = data as ListingRow;
      upsertRow(row);
      notifyListingsChanged();
      return toAgentListing(row, inquiryCounts[row.id] ?? 0, viewingCounts[row.id] ?? 0);
    },
    [upsertRow, inquiryCounts, viewingCounts],
  );

  const removeListing = useCallback(async (id: string) => {
    const { error } = await supabase.rpc('delete_my_listing', { p_listing_id: id });
    if (error) throw new Error(agentListingErrorMessage(error));
    setRows((current) => current.filter((item) => item.id !== id));
    notifyListingsChanged();
  }, []);

  const liveCount = useMemo(
    () => agentListings.filter((listing) => listing.status === 'active').length,
    [agentListings],
  );

  const value = useMemo(
    () => ({
      agentListings,
      liveCount,
      loading,
      createListing,
      updateListing,
      setListingStatus,
      removeListing,
    }),
    [
      agentListings,
      liveCount,
      loading,
      createListing,
      updateListing,
      setListingStatus,
      removeListing,
    ],
  );

  return (
    <AgentListingsContext.Provider value={value}>{children}</AgentListingsContext.Provider>
  );
}

export function useAgentListings() {
  const context = useContext(AgentListingsContext);
  if (!context) {
    throw new Error('useAgentListings must be used within AgentListingsProvider');
  }
  return context;
}
