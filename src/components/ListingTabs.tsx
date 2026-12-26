import { useRef, useState, type KeyboardEvent } from 'react';
import {
  Calculator,
  Check,
  FileText,
  FolderOpen,
  MapPin,
  Route,
  ShieldAlert,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import type { Listing } from '../types';
import {
  cn,
  formatArea,
  formatDate,
  formatListingRate,
  listingLocation,
} from '../lib/utils';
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
  const needsVerification = listing.verificationStatus === 'needs_verification';
  const amenityGroups = [
    { label: 'Existing', items: listing.amenities.existing },
    { label: 'Advertised or unconfirmed', items: listing.amenities.advertisedOrUnconfirmed },
    { label: 'Planned', items: listing.amenities.planned },
  ].filter((group) => group.items.length > 0);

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

      {needsVerification && (
        <div className="mt-7 flex items-start gap-3 rounded-2xl border border-secondary/40 bg-secondary-container/40 p-4 ">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-on-secondary-container" strokeWidth={1.9} />
          <div>
            <p className="text-body-md font-bold text-on-secondary-container ">
              Seller-advertised details
            </p>
            <p className="mt-1 text-body-md leading-relaxed text-on-secondary-container/80 ">
              This parcel has not been independently verified. Review the Documents tab and confirm
              every figure before paying anything.
            </p>
          </div>
        </div>
      )}

      <div className="mt-9 border-t border-outline-variant pt-7 ">
        <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
          The finer details
        </p>
        <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
          <FactRow label="Property ID" value={listing.id} />
          <FactRow label="Property type" value={listing.propertyType} />
          <FactRow label="Lot area" value={formatArea(listing.areaSqm)} />
          <FactRow label="Price per m²" value={formatListingRate(listing)} />
          <FactRow
            label="Verification"
            value={needsVerification ? 'Needs verification' : 'Not independently verified'}
          />
          {listing.accessibility[0] && (
            <FactRow label="Access" value={listing.accessibility[0]} />
          )}
          {listing.listedAt && (
            <FactRow label="Listed on" value={formatDate(listing.listedAt)} />
          )}
          {listing.agent && <FactRow label="Advisor" value={listing.agent.name} />}
        </dl>
      </div>

      {amenityGroups.length > 0 && (
        <div className="mt-7 border-t border-outline-variant pt-6 ">
          <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
            Amenities &amp; facilities
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {amenityGroups.map((group) => (
              <div
                className="rounded-2xl border border-outline-variant bg-surface p-3.5 "
                key={group.label}
              >
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  {group.label}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {group.items.map((item) => (
                    <li className="text-body-md leading-relaxed text-on-surface " key={item}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {listing.accessibility.length > 0 && (
        <div className="mt-7 border-t border-outline-variant pt-6 ">
          <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
            Access notes
          </p>
          <ul className="mt-3 space-y-2">
            {listing.accessibility.map((item) => (
              <li className="flex items-start gap-2.5" key={item}>
                <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                  <Check className="size-2.5" strokeWidth={2.6} />
                </span>
                <p className="text-body-md leading-relaxed text-on-surface-variant ">{item}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LocationPanel({ listing }: { listing: Listing }) {
  const needsVerification = listing.verificationStatus === 'needs_verification';
  const cards = [
    {
      icon: Route,
      title: 'Access & roads',
      copy: listing.accessibility.join(' · ') || 'No access notes were supplied.',
    },
    {
      icon: MapPin,
      title: 'Where it sits',
      copy: `${listingLocation(listing)} · ${listing.province}`,
    },
    {
      icon: needsVerification ? ShieldAlert : ShieldCheck,
      title: 'Verification',
      copy: needsVerification
        ? 'Exact coordinates and boundaries are unconfirmed — verify on site.'
        : 'Boundaries have not been independently verified — confirm them on site.',
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PanelHeading eyebrow="On the island" title="Where it sits" />
        <p className="inline-flex items-center gap-1.5 text-label-md font-semibold text-on-surface-variant ">
          <MapPin className="size-3" strokeWidth={1.9} />
          {listingLocation(listing)}
        </p>
      </div>
      <p className="mt-4 max-w-2xl text-body-md leading-relaxed text-on-surface-variant ">
        Set in {listingLocation(listing)}, {listing.province}.
        {listing.accessibility.length > 0
          ? ` Seller-supplied access notes: ${listing.accessibility.join('; ').toLowerCase()}.`
          : ' No access notes were supplied with this listing.'}{' '}
        The pin marks the barangay or town area from public map data — not the parcel&apos;s
        exact coordinates or boundaries, which should be confirmed with an advisor on site.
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
          Bring a valid ID and wear closed shoes. In a real visit, your advisor would meet you in
          the area, walk the boundaries, and point out access roads and utilities on the ground.
        </p>
      </div>
    </div>
  );
}

function FinancingPanel({ listing, onRequestViewing }: { listing: Listing; onRequestViewing: () => void }) {
  const needsVerification = listing.verificationStatus === 'needs_verification';

  return (
    <div>
      <PanelHeading eyebrow="Financing" title="Plan the purchase" />
      <p className="mt-4 max-w-2xl text-body-md leading-relaxed text-on-surface-variant ">
        {listing.price === null
          ? 'The seller has not confirmed a final asking price. Review the reported figures and proposed terms below before discussing an offer.'
          : 'See how the asking price could look with typical bank financing. Adjust the down payment, term, and rate to find a monthly figure that fits your budget.'}
      </p>

      {listing.price === null ? (
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-secondary/40 bg-secondary-container/40 p-4 ">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-on-secondary-container" strokeWidth={1.9} />
          <div>
            <p className="text-body-md font-bold text-on-secondary-container ">
              Asking price not confirmed
            </p>
            <p className="mt-1 text-body-md leading-relaxed text-on-secondary-container/80 ">
              This listing reports more than one price version. Ask for a written quote before
              making an offer.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <LoanCalculator onRequestViewing={onRequestViewing} price={listing.price} />
        </div>
      )}

      {listing.financialDetails.length > 0 && (
        <div className="mt-7 border-t border-outline-variant pt-6 ">
          <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
            Price &amp; cost notes
          </p>
          <ul className="mt-3 space-y-2">
            {listing.financialDetails.map((item) => (
              <li className="flex items-start gap-2.5" key={item}>
                <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                  <Check className="size-2.5" strokeWidth={2.6} />
                </span>
                <p className="text-body-md leading-relaxed text-on-surface-variant ">{item}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {listing.paymentTerms.length > 0 && (
        <div className="mt-7 border-t border-outline-variant pt-6 ">
          <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
            Proposed payment terms
          </p>
          <ul className="mt-3 space-y-2">
            {listing.paymentTerms.map((item) => (
              <li className="flex items-start gap-2.5" key={item}>
                <Calculator className="mt-0.5 size-3.5 shrink-0 text-tertiary" strokeWidth={1.9} />
                <p className="text-body-md leading-relaxed text-on-surface-variant ">{item}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {listing.alternativeReportedValues.length > 0 && (
        <div className="mt-7 rounded-2xl border border-secondary/40 bg-secondary-container/40 p-4 ">
          <p className="flex items-center gap-1.5 text-label-md font-bold uppercase  text-on-secondary-container ">
            <ShieldAlert className="size-3.5" strokeWidth={2} />
            Conflicting reported values
          </p>
          <ul className="mt-2.5 space-y-2">
            {listing.alternativeReportedValues.map((item) => (
              <li className="text-body-md leading-relaxed text-on-secondary-container " key={item}>
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-label-sm leading-relaxed text-on-secondary-container/80 ">
            Neither version has been confirmed. Request updated figures in writing.
          </p>
        </div>
      )}

      {needsVerification && (
        <p className="mt-4 text-label-sm leading-relaxed text-on-surface-variant ">
          Figures and terms are seller-advertised. Payment milestones, taxes and transfer costs must
          be confirmed before committing.
        </p>
      )}
    </div>
  );
}

function DocumentsPanel({ listing }: { listing: Listing }) {
  const needsVerification = listing.verificationStatus === 'needs_verification';

  return (
    <div>
      <PanelHeading eyebrow="Paperwork" title="Legal & documents" />
      <div
        className={cn(
          'mt-5 flex items-start gap-3 rounded-2xl border p-4 ',
          needsVerification
            ? 'border-secondary/40 bg-secondary-container/40 '
            : 'border-primary/15 bg-primary-container ',
        )}
      >
        {needsVerification ? (
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-on-secondary-container " strokeWidth={1.8} />
        ) : (
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary " strokeWidth={1.8} />
        )}
        <div>
          <p className="text-body-md font-bold text-on-surface ">
            {needsVerification ? 'Not independently verified' : 'Seller-supplied details'}
          </p>
          <p className="mt-1 text-body-md leading-relaxed text-on-surface-variant ">
            The details below are advertised by the seller. KSN has not reviewed the title or
            supporting documents — verify each item before paying.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-x-10 sm:grid-cols-2">
        <FactRow label="Property ID" value={listing.id} />
        <FactRow
          label="Verification"
          value={needsVerification ? 'Needs verification' : 'Not independently verified'}
        />
        {listing.listedAt && (
          <FactRow label="Listed on" value={formatDate(listing.listedAt)} />
        )}
        {listing.agent && <FactRow label="Advisor" value={listing.agent.name} />}
        {listing.agent?.license && <FactRow label="License" value={listing.agent.license} />}
      </dl>

      <div className="mt-7 border-t border-outline-variant pt-6 ">
        <p className="text-label-md font-bold uppercase  text-on-surface-variant ">
          Legal details provided
        </p>
        {listing.legalDetails.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {listing.legalDetails.map((item) => (
              <li className="flex items-start gap-2.5" key={item}>
                <FileText className="mt-0.5 size-3.5 shrink-0 text-tertiary" strokeWidth={1.9} />
                <p className="text-body-md leading-relaxed text-on-surface-variant ">{item}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant ">
            No legal details were supplied with this listing. Request the title or tax declaration
            before making an offer.
          </p>
        )}
      </div>

      {listing.verificationNotes.length > 0 && (
        <div className="mt-7 rounded-2xl border border-secondary/40 bg-secondary-container/40 p-4 ">
          <p className="flex items-center gap-1.5 text-label-md font-bold uppercase  text-on-secondary-container ">
            <ShieldAlert className="size-3.5" strokeWidth={2} />
            What to verify
          </p>
          <ul className="mt-2.5 space-y-2">
            {listing.verificationNotes.map((item) => (
              <li className="text-body-md leading-relaxed text-on-secondary-container " key={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-4 text-label-sm leading-relaxed text-on-surface-variant ">
        These details are supplied by the seller. Documents are not downloadable through KSN and
        have not been legally verified.
      </p>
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
        className="grid grid-cols-4 gap-1 rounded-2xl border border-outline-variant bg-surface-low p-1.5 max-lg:gap-0 max-lg:rounded-none max-lg:border-x-0 max-lg:border-t-0 max-lg:border-b max-lg:bg-transparent max-lg:p-0 "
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
 'inline-flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-label-md font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary  sm:text-body-md max-lg:relative max-lg:rounded-none max-lg:bg-transparent max-lg:px-1 max-lg:py-3 max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:bottom-0 max-lg:after:h-0.5 max-lg:after:content-[""]',
                selected
                  ? 'bg-primary text-on-primary  max-lg:bg-transparent max-lg:text-primary max-lg:after:bg-primary'
                  : 'text-on-surface-variant hover:bg-surface-container hover:text-primary  max-lg:after:bg-transparent max-lg:hover:bg-transparent max-lg:hover:text-primary',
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

      <div className="mt-4 rounded-3xl border border-outline-variant bg-surface-low p-5 max-lg:mt-3 max-lg:rounded-2xl max-lg:bg-surface max-lg:p-4    sm:p-7">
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
