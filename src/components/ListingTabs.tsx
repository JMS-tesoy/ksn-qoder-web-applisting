import { useRef, useState, type KeyboardEvent } from 'react';
import {
  Calculator,
  Check,
  FileText,
  FolderOpen,
  MapPin,
  Mountain,
  Route,
  ShieldCheck,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Listing } from '../types';
import { cn, formatArea, formatDate, formatPricePerSqm } from '../lib/utils';
import { LoanCalculator } from './LoanCalculator';
import { MapPlaceholder } from './MapPlaceholder';

type TabValue = 'overview' | 'location' | 'financing' | 'documents';

const TABS: Array<{ value: TabValue; label: string; icon: LucideIcon }> = [
  { value: 'overview', label: 'Overview', icon: FileText },
  { value: 'location', label: 'Location', icon: MapPin },
  { value: 'financing', label: 'Financing', icon: Calculator },
  { value: 'documents', label: 'Documents', icon: FolderOpen },
];

function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-outline-variant py-3.5 last:border-0 ">
      <dt className="shrink-0 text-body-md font-medium text-on-surface-variant ">{label}</dt>
      <dd className="text-right text-body-md font-semibold leading-relaxed text-on-surface ">
        {value}
      </dd>
    </div>
  );
}

function PanelHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="eyebrow text-on-surface-variant ">{eyebrow}</p>
      <h2 className="mt-2.5 font-display text-headline-lg leading-none  text-on-surface ">
        {title}
      </h2>
    </div>
  );
}

function OverviewPanel({ listing }: { listing: Listing }) {
  return (
    <div>
      <PanelHeading eyebrow="About this land" title="What you are buying" />
      <p className="mt-4 text-body-md  text-on-surface-variant ">
        {listing.description}
      </p>
      <div className="mt-7 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {listing.features.map((feature) => (
          <div className="flex items-start gap-2.5" key={feature}>
            <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
              <Check className="size-2.5" strokeWidth={2.6} />
            </span>
            <p className="text-body-md leading-relaxed text-on-surface-variant ">{feature}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 border-t border-outline-variant pt-7 ">
        <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
          The finer details
        </p>
        <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
          <FactRow label="Property ID" value={listing.id} />
          <FactRow label="Property type" value={listing.propertyType} />
          <FactRow label="Lot area" value={formatArea(listing.areaSqm)} />
          <FactRow label="Price per m²" value={formatPricePerSqm(listing.price, listing.areaSqm)} />
          <FactRow label="Title status" value={listing.titleStatus} />
          <FactRow label="Zoning" value={listing.zoning} />
          <FactRow label="Terrain" value={listing.terrain} />
          <FactRow label="Road access" value={listing.roadAccess} />
          <FactRow label="Utilities" value={listing.utilities} />
          <FactRow label="Outlook" value={listing.view} />
          <FactRow label="Listed on" value={formatDate(listing.listedAt)} />
          <FactRow label="Advisor" value={listing.agent.name} />
        </dl>
      </div>
    </div>
  );
}

function LocationPanel({ listing }: { listing: Listing }) {
  const cards = [
    { icon: Route, title: 'Access & roads', copy: listing.roadAccess },
    { icon: Zap, title: 'Utilities', copy: listing.utilities },
    { icon: Mountain, title: 'Land & outlook', copy: `${listing.terrain} · ${listing.view}` },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PanelHeading eyebrow="On the island" title="Where it sits" />
        <p className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant ">
          <MapPin className="size-3" strokeWidth={1.9} />
          {listing.barangay}, {listing.city}
        </p>
      </div>
      <p className="mt-4 max-w-2xl text-body-md leading-relaxed text-on-surface-variant ">
        Set in {listing.barangay}, {listing.city}, with {listing.roadAccess.toLowerCase()}. The pin
        shows the approximate area only — exact boundaries are walked with your KSN advisor before any
        offer.
      </p>
      <div className="mt-6">
        <MapPlaceholder listing={listing} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {cards.map(({ icon: Icon, title, copy }) => (
          <div
            className="rounded-2xl border border-outline-variant bg-surface-low p-4 "
            key={title}
          >
            <Icon className="size-4 text-tertiary " strokeWidth={1.7} />
            <p className="mt-3 text-label-md font-bold uppercase  text-on-surface-variant ">
              {title}
            </p>
            <p className="mt-1.5 text-body-md leading-relaxed text-on-surface-variant ">{copy}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl bg-surface-container/70 p-4 ">
        <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
          Before you visit
        </p>
        <p className="mt-1.5 text-body-md leading-relaxed text-on-surface-variant ">
          Bring a valid ID and wear closed shoes. Your advisor will meet you at the barangay hall,
          walk the boundaries, and point out access roads and utilities on the ground.
        </p>
      </div>
    </div>
  );
}

function FinancingPanel({ listing, onRequestViewing }: { listing: Listing; onRequestViewing: () => void }) {
  return (
    <div>
      <PanelHeading eyebrow="Financing" title="Plan the purchase" />
      <p className="mt-4 max-w-2xl text-body-md leading-relaxed text-on-surface-variant ">
        See how the asking price could look with typical bank financing. Adjust the down payment,
        term, and rate to find a monthly figure that fits your budget.
      </p>
      <div className="mt-6">
        <LoanCalculator onRequestViewing={onRequestViewing} price={listing.price} />
      </div>
    </div>
  );
}

function DocumentsPanel({ listing }: { listing: Listing }) {
  const checklist = [
    { label: 'Transfer Certificate of Title', detail: 'Pre-checked by the KSN team' },
    { label: 'Tax declaration', detail: 'Sample copy on file for this prototype' },
    { label: 'Approved survey plan', detail: 'Boundaries walked with your KSN advisor' },
    { label: 'Right of way / access', detail: listing.roadAccess },
  ];

  return (
    <div>
      <PanelHeading eyebrow="Paperwork" title="Title & documents" />
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary-container p-4 ">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary " strokeWidth={1.8} />
        <div>
          <p className="text-body-md font-bold text-on-surface ">Title pre-checked</p>
          <p className="mt-1 text-body-md leading-relaxed text-on-surface-variant ">
            {listing.titleStatus} · Zoned {listing.zoning.toLowerCase()}. Your advisor can walk you
            through every page before an offer.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-x-10 sm:grid-cols-2">
        <FactRow label="Property ID" value={listing.id} />
        <FactRow label="Title status" value={listing.titleStatus} />
        <FactRow label="Zoning" value={listing.zoning} />
        <FactRow label="Listed on" value={formatDate(listing.listedAt)} />
        <FactRow label="Advisor" value={listing.agent.name} />
        <FactRow label="License" value={listing.agent.license} />
      </dl>

      <div className="mt-7 border-t border-outline-variant pt-6 ">
        <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
          Prototype document checklist
        </p>
        <ul className="mt-3 space-y-3">
          {checklist.map((item) => (
            <li className="flex items-start gap-2.5" key={item.label}>
              <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                <Check className="size-2.5" strokeWidth={2.6} />
              </span>
              <div>
                <p className="text-body-md font-semibold text-on-surface ">{item.label}</p>
                <p className="mt-0.5 text-label-md text-on-surface-variant ">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-label-sm leading-relaxed text-on-surface-variant ">
          Sample checklist for this UI prototype. No documents are downloadable or legally verified.
        </p>
      </div>
    </div>
  );
}

export function ListingTabs({
  listing,
  onRequestViewing,
}: {
  listing: Listing;
  onRequestViewing: () => void;
}) {
  const [activeTab, setActiveTab] = useState<TabValue>('overview');
  const tabRefs = useRef<Record<TabValue, HTMLButtonElement | null>>({
    overview: null,
    location: null,
    financing: null,
    documents: null,
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    const next = TABS[nextIndex];
    setActiveTab(next.value);
    tabRefs.current[next.value]?.focus();
  };

  return (
    <div>
      <div
        aria-label="Listing sections"
        className="grid grid-cols-4 gap-1 rounded-2xl border border-outline-variant bg-surface-low p-1.5 "
        role="tablist"
      >
        {TABS.map((tab, index) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.value;

          return (
            <button
              aria-controls={`listing-panel-${tab.value}`}
              aria-selected={selected}
              className={cn(
 'inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-label-md font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary  sm:text-body-md',
                selected
                  ? 'bg-primary text-on-primary '
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-primary ',
              )}
              id={`listing-tab-${tab.value}`}
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              ref={(node) => {
                tabRefs.current[tab.value] = node;
              }}
              role="tab"
              tabIndex={selected ? 0 : -1}
              type="button"
            >
              <Icon className="hidden size-3.5 sm:block" strokeWidth={1.9} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 rounded-3xl border border-outline-variant bg-surface-low p-5    sm:p-7">
        <div
          aria-labelledby="listing-tab-overview"
          hidden={activeTab !== 'overview'}
          id="listing-panel-overview"
          role="tabpanel"
          tabIndex={0}
        >
          <OverviewPanel listing={listing} />
        </div>
        <div
          aria-labelledby="listing-tab-location"
          hidden={activeTab !== 'location'}
          id="listing-panel-location"
          role="tabpanel"
          tabIndex={0}
        >
          <LocationPanel listing={listing} />
        </div>
        <div
          aria-labelledby="listing-tab-financing"
          hidden={activeTab !== 'financing'}
          id="listing-panel-financing"
          role="tabpanel"
          tabIndex={0}
        >
          <FinancingPanel listing={listing} onRequestViewing={onRequestViewing} />
        </div>
        <div
          aria-labelledby="listing-tab-documents"
          hidden={activeTab !== 'documents'}
          id="listing-panel-documents"
          role="tabpanel"
          tabIndex={0}
        >
          <DocumentsPanel listing={listing} />
        </div>
      </div>
    </div>
  );
}
