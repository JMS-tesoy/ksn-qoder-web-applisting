import {
  createContext,
  useEffect,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { locations } from '../data';
import type { Listing } from '../types';
import { useListings } from './ListingsContext';
import type { AgentListing, AgentListingStatus, PropertyType } from '../types';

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
  createListing: (input: AgentListingInput, status: 'active' | 'draft') => AgentListing;
  updateListing: (id: string, input: AgentListingInput) => void;
  setListingStatus: (id: string, status: AgentListingStatus) => void;
  removeListing: (id: string) => void;
}

const AgentListingsContext = createContext<AgentListingsContextValue | null>(null);

const SEED_META: Array<{
  catalogId: string;
  status: AgentListingStatus;
  views: number;
  inquiries: number;
  viewings: number;
  updatedAt: string;
}> = [
  {
    catalogId: 'KSNOAC',
    status: 'active',
    views: 482,
    inquiries: 7,
    viewings: 3,
    updatedAt: '2026-12-09',
  },
  {
    catalogId: 'KSN01',
    status: 'active',
    views: 361,
    inquiries: 5,
    viewings: 2,
    updatedAt: '2026-12-04',
  },
  {
    catalogId: 'KSNMTD-1',
    status: 'paused',
    views: 148,
    inquiries: 2,
    viewings: 1,
    updatedAt: '2026-11-28',
  },
  {
    catalogId: 'KSNA',
    status: 'sold',
    views: 904,
    inquiries: 11,
    viewings: 6,
    updatedAt: '2026-11-15',
  },
];

function provinceFor(city: string) {
  return locations.find((location) => location.city === city)?.province ?? 'Negros Occidental';
}

function createSeedListings(listings: Listing[]): AgentListing[] {
  const seeded: AgentListing[] = SEED_META.flatMap((meta): AgentListing[] => {
    const listing = listings.find((item) => item.id === meta.catalogId);
    if (!listing) return [];
    return [
      {
        id: `AGL-${listing.id}`,
        title: listing.title,
        city: listing.city,
        barangay: listing.barangay,
        province: listing.province,
        propertyType: listing.propertyType,
        price: listing.price,
        areaSqm: listing.areaSqm,
        status: meta.status,
        views: meta.views,
        inquiries: meta.inquiries,
        viewings: meta.viewings,
        listedAt: listing.listedAt,
        updatedAt: meta.updatedAt,
        image: listing.images[0],
        description: listing.description,
        titleStatus: listing.titleStatus,
        publicSlug: listing.slug,
      },
    ];
  });

  seeded.push({
    id: 'AGL-3001',
    title: 'Vista Verde Garden Lot',
    city: 'Silay City',
    barangay: 'Guinhalaran',
    province: 'Negros Occidental',
    propertyType: 'Residential Lot',
    price: 4_200_000,
    areaSqm: 1050,
    status: 'draft',
    views: 0,
    inquiries: 0,
    viewings: 0,
    listedAt: '2026-12-10',
    updatedAt: '2026-12-10',
    image: '/images/lawn-house.jpg',
    description:
      'A level garden lot on the quiet edge of Silay, shaded by narra trees and minutes from the heritage district. Ready for a family home with room for a garden studio.',
    titleStatus: 'Clean title · TCT',
  });

  return seeded;
}

export function AgentListingsProvider({ children }: { children: ReactNode }) {
  const { listings, status } = useListings();
  const [agentListings, setAgentListings] = useState<AgentListing[]>([]);
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (seeded || status !== 'ready') return;
    setAgentListings(createSeedListings(listings));
    setSeeded(true);
  }, [seeded, status, listings]);
  const sequence = useRef(3001);

  const createListing = useCallback(
    (input: AgentListingInput, status: 'active' | 'draft') => {
      sequence.current += 1;
      const now = new Date().toISOString();
      const listing: AgentListing = {
        ...input,
        id: `AGL-${sequence.current}`,
        province: provinceFor(input.city),
        status,
        views: 0,
        inquiries: 0,
        viewings: 0,
        listedAt: now.slice(0, 10),
        updatedAt: now.slice(0, 10),
      };
      setAgentListings((current) => [listing, ...current]);
      return listing;
    },
    [],
  );

  const updateListing = useCallback((id: string, input: AgentListingInput) => {
    setAgentListings((current) =>
      current.map((listing) =>
        listing.id === id
          ? {
              ...listing,
              ...input,
              province: provinceFor(input.city),
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : listing,
      ),
    );
  }, []);

  const setListingStatus = useCallback((id: string, status: AgentListingStatus) => {
    setAgentListings((current) =>
      current.map((listing) =>
        listing.id === id
          ? { ...listing, status, updatedAt: new Date().toISOString().slice(0, 10) }
          : listing,
      ),
    );
  }, []);

  const removeListing = useCallback((id: string) => {
    setAgentListings((current) => current.filter((listing) => listing.id !== id));
  }, []);

  const liveCount = useMemo(
    () => agentListings.filter((listing) => listing.status === 'active').length,
    [agentListings],
  );

  const value = useMemo(
    () => ({
      agentListings,
      liveCount,
      createListing,
      updateListing,
      setListingStatus,
      removeListing,
    }),
    [agentListings, liveCount, createListing, updateListing, setListingStatus, removeListing],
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
