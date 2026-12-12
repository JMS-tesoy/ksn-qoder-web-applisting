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
    <div className="flex items-start justify-between gap-6 border-b border-ink/[0.07] py-3.5 last:border-0 dark:border-white/[0.07]">
      <dt className="shrink-0 text-[11.5px] font-medium text-ink/45 dark:text-canvas/40">{label}</dt>
      <dd className="text-right text-[12.5px] font-semibold leading-relaxed text-ink dark:text-canvas/85">
        {value}
      </dd>
    </div>
  );
}

function PanelHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="eyebrow text-moss dark:text-sage">{eyebrow}</p>
      <h2 className="mt-2.5 font-display text-[1.9rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
        {title}
      </h2>
    </div>
  );
}

function OverviewPanel({ listing }: { listing: Listing }) {
  return (
    <div>
      <PanelHeading eyebrow="About this land" title="What you are buying" />
      <p className="mt-4 text-[14.5px] leading-[1.85] text-ink/60 dark:text-canvas/50">
        {listing.description}
      </p>
      <div className="mt-7 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {listing.features.map((feature) => (
          <div className="flex items-start gap-2.5" key={feature}>
            <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun">
              <Check className="size-2.5" strokeWidth={2.6} />
            </span>
            <p className="text-[12.5px] leading-relaxed text-ink/65 dark:text-canvas/55">{feature}</p>
          </div>
        ))}
      </div>

      <div className="mt-9 border-t border-ink/[0.07] pt-7 dark:border-white/[0.07]">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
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
        <p className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-ink/40 dark:text-canvas/35">
          <MapPin className="size-3" strokeWidth={1.9} />
          {listing.barangay}, {listing.city}
        </p>
      </div>
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
        Set in {listing.barangay}, {listing.city}, with {listing.roadAccess.toLowerCase()}. The pin
        shows the approximate area only — exact boundaries are walked with your advisor before any
        offer.
      </p>
      <div className="mt-6">
        <MapPlaceholder listing={listing} />
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {cards.map(({ icon: Icon, title, copy }) => (
          <div
            className="rounded-[1.2rem] border border-ink/[0.07] bg-white p-4 dark:border-white/[0.07] dark:bg-night-card"
            key={title}
          >
            <Icon className="size-4 text-clay dark:text-sun" strokeWidth={1.7} />
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-ink/40 dark:text-canvas/35">
              {title}
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/60 dark:text-canvas/50">{copy}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-[1.2rem] bg-canvas/70 p-4 dark:bg-white/[0.03]">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/40 dark:text-canvas/35">
          Before you visit
        </p>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink/55 dark:text-canvas/45">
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
      <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-ink/50 dark:text-canvas/45">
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
    { label: 'Approved survey plan', detail: 'Boundaries walked with your advisor' },
    { label: 'Right of way / access', detail: listing.roadAccess },
  ];

  return (
    <div>
      <PanelHeading eyebrow="Paperwork" title="Title & documents" />
      <div className="mt-5 flex items-start gap-3 rounded-[1.2rem] border border-forest/15 bg-forest/[0.04] p-4 dark:border-sun/20 dark:bg-sun/[0.06]">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-forest dark:text-sun" strokeWidth={1.8} />
        <div>
          <p className="text-[12px] font-bold text-ink dark:text-canvas">Title pre-checked</p>
          <p className="mt-1 text-[11px] leading-relaxed text-ink/55 dark:text-canvas/45">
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

      <div className="mt-7 border-t border-ink/[0.07] pt-6 dark:border-white/[0.07]">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink/40 dark:text-canvas/35">
          Prototype document checklist
        </p>
        <ul className="mt-3 space-y-3">
          {checklist.map((item) => (
            <li className="flex items-start gap-2.5" key={item.label}>
              <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun">
                <Check className="size-2.5" strokeWidth={2.6} />
              </span>
              <div>
                <p className="text-[12px] font-semibold text-ink dark:text-canvas/85">{item.label}</p>
                <p className="mt-0.5 text-[10.5px] text-ink/45 dark:text-canvas/40">{item.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25">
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
        className="grid grid-cols-4 gap-1 rounded-2xl border border-ink/[0.08] bg-white p-1.5 shadow-soft dark:border-white/[0.08] dark:bg-night-card"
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
                'inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[10.5px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun sm:text-[11.5px]',
                selected
                  ? 'bg-forest text-canvas shadow-sm dark:bg-sun dark:text-forest-950'
                  : 'text-ink/55 hover:bg-canvas hover:text-forest dark:text-canvas/50 dark:hover:bg-white/[0.05] dark:hover:text-sun',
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

      <div className="mt-4 rounded-[1.7rem] border border-ink/[0.08] bg-white p-5 shadow-soft dark:border-white/[0.08] dark:bg-night-card sm:p-7">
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
