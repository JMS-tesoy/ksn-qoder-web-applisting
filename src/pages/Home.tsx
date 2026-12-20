import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  HeartHandshake,
  Images,
  LandPlot,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Trees,
  TrendingUp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PropertyType } from '../types';
import { locations } from '../data';
import { useListings } from '../context/ListingsContext';
import { cn, formatArea, formatNumber, formatPeso, listingLocation } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { buttonStyles } from '../components/Button';
import { ListingCard } from '../components/ListingCard';
import { PropertyImage } from '../components/PropertyImage';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { TopographicLines } from '../components/TopographicLines';
import { HomeFeaturedCard } from '../components/mobile/HomeFeaturedCard';
import { HomeLocationPill } from '../components/mobile/HomeLocationPill';
import { useSellerModal } from '../context/SellerModalContext';

const STANDARDS = [
  {
    title: 'Labels you can trust',
    description:
      'Each listing says whether details were independently checked or are seller-advertised only.',
    icon: ShieldCheck,
  },
  {
    title: 'Local by design',
    description: 'Advisors who live on the island, know the roads, and can walk the land with you.',
    icon: MapPin,
  },
  {
    title: 'Clear from the start',
    description: 'Honest guide prices, complete disclosures, and absolutely no pressure to buy.',
    icon: HeartHandshake,
  },
];

const HOME_CATEGORIES: Array<{ id: string; label: string; types: PropertyType[] }> = [
  { id: 'all', label: 'All lots', types: [] },
  { id: 'residential', label: 'Residential', types: ['Residential Lot'] },
  { id: 'farm', label: 'Farm & land', types: ['Agricultural Land', 'Vacant Land'] },
  { id: 'coastal', label: 'Coastal', types: ['Coastal Land'] },
  { id: 'commercial', label: 'Commercial', types: ['Commercial Lot'] },
];

export function Home() {
  usePageTitle('Land for sale on Negros Island');
  const navigate = useNavigate();
  const { openSellerModal } = useSellerModal();
  const {
    listings,
    featuredListings,
    cityCounts,
    averagePricePerSqm,
    totalListedHectares,
    status,
    error,
    retry,
  } = useListings();
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [budget, setBudget] = useState('');
  const [homeCategory, setHomeCategory] = useState('all');

  const showcase = listings[0];
  const showcaseNeedsVerification = showcase?.verificationStatus === 'needs_verification';

  const marketStats: Array<{
    label: string;
    value: string;
    note: string;
    icon: LucideIcon;
  }> = [
    {
      label: 'Active parcels',
      value: `${listings.length}`,
      note: 'Seller-advertised listings',
      icon: LandPlot,
    },
    {
      label: 'Average asking',
      value: `₱${formatNumber(averagePricePerSqm)}/m²`,
      note: 'Priced listings only',
      icon: TrendingUp,
    },
    {
      label: 'Land on market',
      value: `${totalListedHectares.toFixed(1)} ha`,
      note: 'Across farms, coast & town',
      icon: Trees,
    },
    {
      label: 'Towns covered',
      value: `${locations.length}`,
      note: locations.map((location) => location.city).join(' · '),
      icon: MapPin,
    },
  ];

  const activeCategory = HOME_CATEGORIES.find((category) => category.id === homeCategory) ?? HOME_CATEGORIES[0];
  const shortCity = city ? city.replace(' City', '') : '';

  const mobileListings = useMemo(
    () =>
      listings
        .filter(
          (listing) =>
            (!city || listing.city === city) &&
            (!activeCategory.types.length || activeCategory.types.includes(listing.propertyType)),
        )
        .sort(
          (a, b) =>
            Number(b.featured) - Number(a.featured) || Number(b.isNew) - Number(a.isNew),
        )
        .slice(0, 8),
    [activeCategory, city, listings],
  );

  const mobileHeading = activeCategory.types.length
    ? shortCity
      ? `${activeCategory.label} in ${shortCity}`
      : `${activeCategory.label} lots`
    : shortCity
      ? `Lots in ${shortCity}`
      : 'Featured lots';

  const seeAllHref = useMemo(() => {
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (activeCategory.types.length) params.set('type', activeCategory.types.join(','));
    return `/listings${params.size ? `?${params.toString()}` : ''}`;
  }, [activeCategory, city]);

  if (status !== 'ready' || !showcase) {
    return (
      <div className="container-wide py-20 text-center">
        {status === 'loading' ? (
          <div className="mx-auto max-w-xl">
            <div className="mx-auto h-6 w-40 animate-pulse rounded-full bg-surface-container" />
            <div className="mt-4 h-12 w-3/4 animate-pulse rounded-xl bg-surface-container mx-auto" />
            <p className="mt-5 text-body-md text-on-surface-variant">Loading listings…</p>
          </div>
        ) : status === 'error' ? (
          <div className="mx-auto max-w-md rounded-2xl border border-outline-variant bg-surface-low p-6">
            <p className="font-display text-headline-sm text-on-surface">We couldn&apos;t load listings.</p>
            <p className="mt-2 text-body-md text-on-surface-variant">{error ?? 'Please try again.'}</p>
            <button
              className="mt-4 rounded-full bg-primary px-4 py-2 text-body-md font-bold text-on-primary"
              onClick={retry}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : (
          <p className="text-body-md text-on-surface-variant">No active listings yet.</p>
        )}
      </div>
    );
  }

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set('city', city);
    if (type) params.set('type', type);
    if (budget) params.set('maxPrice', budget);
    navigate(`/listings${params.size ? `?${params.toString()}` : ''}`);
  };

  const setQuickFilter = (propertyType: string) => {
    navigate(`/listings?type=${encodeURIComponent(propertyType)}`);
  };

  return (
    <div className="overflow-hidden">
      <section className="relative bg-surface-container ">
        <TopographicLines className="absolute -left-48 -top-24 h-[760px] w-[760px] text-primary/[0.055] " />

        <div className="container-wide relative pb-8 pt-6 sm:pt-16 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 xl:gap-20">
            <div className="animate-fade-in">
              <div className="hidden items-center gap-2.5 rounded-full border border-outline-variant bg-surface-low/55 py-2 pl-3 pr-3.5 text-label-md font-semibold text-on-surface-variant      lg:inline-flex">
                <span className="relative flex size-2">
                  <span className="relative inline-flex size-2 rounded-full bg-primary " />
                </span>
                Negros Island
                <span className="h-3 w-px bg-surface-container " />
                <span className="font-medium text-primary ">
                  {locations.length} towns · {listings.length} parcels
                </span>
              </div>

              <div className="lg:hidden">
                <HomeLocationPill city={city} onChange={setCity} />
              </div>

              <h1 className="mt-5 font-display text-headline-lg font-normal   text-on-surface  sm:mt-6 sm:text-display-lg">
                Find your place
                <br />
                <span className="relative inline-block italic text-primary ">
                  in the sun.
                  <svg
                    aria-hidden="true"
                    className="absolute -bottom-1 left-1 h-[13px] w-[96%] text-secondary/80  sm:-bottom-2"
                    fill="none"
                    preserveAspectRatio="none"
                    viewBox="0 0 300 14"
                  >
                    <path
                      d="M3 10C61 3 111 4 147 7c50 4 95 1 150-4"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeWidth="2.2"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-4 max-w-[480px] text-body-md  text-on-surface-variant  sm:mt-7 sm:text-base">
                Quiet homesites, working farms, and shoreline retreats across Negros — shown with
                clear verification labels and straightforward seller-provided details.
              </p>

              <form className="mt-5 max-w-[620px] sm:mt-8" onSubmit={handleSearch}>
                <div className="rounded-2xl border border-outline-variant bg-surface-low p-2 ">
                  <div className="divide-y divide-outline-variant sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0 ">
                    <SearchField
                      icon={MapPin}
                      id="hero-location"
                      label="Where on Negros?"
                      onChange={setCity}
                      value={city}
                    >
                      <option value="">Anywhere on the island</option>
                      {locations.map((location) => (
                        <option key={location.city} value={location.city}>
                          {location.city}
                        </option>
                      ))}
                    </SearchField>
                    <SearchField
                      icon={Sprout}
                      id="hero-type"
                      label="What are you after?"
                      onChange={setType}
                      value={type}
                    >
                      <option value="">Any kind of land</option>
                      <option value="Residential Lot">Residential lot</option>
                      <option value="Agricultural Land">Agricultural land</option>
                      <option value="Vacant Land">Vacant land</option>
                      <option value="Coastal Land">Coastal land</option>
                      <option value="Commercial Lot">Commercial lot</option>
                    </SearchField>
                    <SearchField
                      icon={TrendingUp}
                      id="hero-budget"
                      label="Your budget"
                      onChange={setBudget}
                      value={budget}
                    >
                      <option value="">Any budget</option>
                      <option value="3000000">Up to ₱3M</option>
                      <option value="6000000">Up to ₱6M</option>
                      <option value="10000000">Up to ₱10M</option>
                      <option value="20000000">Up to ₱20M</option>
                    </SearchField>
                  </div>
                  <button
                    className="mt-1.5 flex h-12 w-full items-center justify-between gap-3 rounded-xl bg-primary px-4 text-body-md font-semibold text-on-primary transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 "
                    type="submit"
                  >
                    <span className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-full bg-surface-low/10 ">
                        <MapPin className="size-3" strokeWidth={1.9} />
                      </span>
                      Search available land
                    </span>
                    <ArrowRight className="size-4" strokeWidth={1.9} />
                  </button>
                </div>
              </form>

              <div className="mt-4 hidden flex-wrap items-center gap-2 text-body-md text-on-surface-variant  lg:flex">
                <span className="font-medium">Popular:</span>
                {[
                  { value: 'Residential Lot', label: 'Residential lots' },
                  { value: 'Agricultural Land', label: 'Farm land' },
                  { value: 'Coastal Land', label: 'Coastal' },
                ].map(({ value, label }) => (
                  <button
                    className="rounded-full border border-outline-variant px-2.5 py-1.5 font-semibold transition hover:border-primary/30 hover:text-primary "
                    key={value}
                    onClick={() => setQuickFilter(value)}
                    type="button"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-3 sm:mt-9">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                  <ShieldAlert className="size-4" strokeWidth={1.9} />
                </span>
                <p className="max-w-sm text-label-md font-medium leading-relaxed text-on-surface-variant ">
                  Prototype catalogue — seller-advertised parcels from the KSN demo catalog. Details
                  are not independently verified.
                </p>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[540px] animate-fade-in lg:max-w-none [animation-delay:120ms]">
              <div
                aria-hidden="true"
                className="absolute -right-5 -top-5 hidden size-28 rounded-full border border-primary/10  sm:block lg:-right-9 lg:-top-8 lg:size-36"
              />
              <div className="relative aspect-[4/4.65] overflow-hidden rounded-3xl bg-surface-container  sm:rounded-3xl lg:aspect-[4/4.9]">
                <PropertyImage
                  alt={`${showcase.title} in ${showcase.city}`}
                  imgClassName="scale-[1.01]"
                  priority
                  sizes="(min-width: 1024px) 45vw, (min-width: 640px) 540px, 100vw"
                  src={showcase.images[0]}
                />
                <div className="absolute inset-0 bg-deep/55" />

                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-deep/25 px-3 py-1.5 text-label-md font-semibold text-white ">
                    <span className="size-1.5 rounded-full bg-warm-sand" />
                    Featured land
                  </span>
                  {showcase.images.length > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-deep/25 px-2.5 py-1.5 text-label-sm font-semibold text-white/85 ">
                      <Images className="size-3" strokeWidth={2} />
                      {showcase.images.length}
                    </span>
                  )}
                </div>

                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                  <p className="text-label-sm font-bold uppercase  text-white/60">
                    {listingLocation(showcase)} · {showcase.province}
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-4">
                    <h2 className="max-w-[290px] font-display text-headline-lg   sm:text-headline-lg">
                      {showcase.title}
                    </h2>
                    <Link
                      aria-label={`View ${showcase.title}`}
                      className="mb-1 grid size-11 shrink-0 place-items-center rounded-full bg-surface-low text-primary transition-transform duration-tap hover:rotate-6 "
                      to={`/listings/${showcase.slug}`}
                    >
                      <ArrowUpRight className="size-[18px]" strokeWidth={1.8} />
                    </Link>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/20 pt-4">
                    <p className="text-label-lg font-bold">
                      {formatPeso(showcase.price)}
                      <span className="ml-2 text-body-md font-medium text-white/65">
                        {formatArea(showcase.areaSqm)}
                      </span>
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-label-md font-semibold text-white/65">
                      <ShieldAlert className="size-3.5" strokeWidth={1.9} />
                      {showcaseNeedsVerification ? 'Seller-advertised' : 'Verification not shown'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute -left-3 top-[24%] z-20 hidden items-center gap-3 rounded-2xl border border-white/70 bg-surface/95 p-3   sm:flex lg:-left-8 lg:rounded-xl lg:p-3.5 ">
                <span className="grid size-9 place-items-center rounded-xl bg-primary-container text-primary ">
                  <ShieldAlert className="size-4" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-label-md font-bold text-on-surface ">
                    {showcaseNeedsVerification ? 'Unverified listing' : 'Verification not shown'}
                  </p>
                  <p className="mt-0.5 text-label-sm font-medium text-on-surface-variant ">
                    Confirm title &amp; boundaries
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 pb-6 sm:pb-10">
        <div className="container-wide">
          <Reveal>
            <div className="grid divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low/75      sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {marketStats.map(({ label, value, note, icon: Icon }) => (
                <div className="flex items-center gap-4 px-5 py-5 sm:px-6 lg:px-7 lg:py-6" key={label}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-container text-primary ">
                    <Icon className="size-[18px]" strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                      {label}
                    </p>
                    <p className="mt-1 truncate font-display text-headline-md leading-none  text-on-surface ">
                      {value}
                    </p>
                    <p className="mt-1.5 truncate text-label-md font-medium text-on-surface-variant ">{note}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 text-label-sm font-medium text-on-surface-variant ">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              Market snapshot · Q4 2026
            </span>
            <span>Indicative asking prices from active seller-advertised listings</span>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-20 lg:py-24">
        <div className="container-wide">
          <div className="lg:hidden">
            <div
              aria-label="Browse land by category"
              className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar"
              role="tablist"
            >
              {HOME_CATEGORIES.map((category) => (
                <button
                  aria-selected={homeCategory === category.id}
                  className={cn(
 'shrink-0 rounded-full px-3.5 py-2 text-body-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                    homeCategory === category.id
                      ? 'bg-primary text-on-primary '
                      : 'border border-outline-variant bg-surface-low/60 text-on-surface-variant hover:text-on-surface ',
                  )}
                  key={category.id}
                  onClick={() => setHomeCategory(category.id)}
                  role="tab"
                  type="button"
                >
                  {category.label}
                </button>
              ))}
            </div>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                  Featured parcels
                </p>
                <h2 className="mt-1 truncate font-display text-headline-md leading-none  text-on-surface ">
                  {mobileHeading}
                </h2>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-body-md font-semibold text-primary "
                to={seeAllHref}
              >
                See all
                <ArrowUpRight className="size-3.5" strokeWidth={2} />
              </Link>
            </div>

            {mobileListings.length ? (
              <div
                aria-label="Featured lots"
                className="-mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 no-scrollbar"
                role="list"
              >
                {mobileListings.map((listing) => (
                  <div key={listing.id} role="listitem">
                    <HomeFeaturedCard listing={listing} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-outline-variant px-5 py-8 text-center ">
                <p className="text-body-md font-semibold text-on-surface ">
                  No parcels match this combination yet.
                </p>
                <p className="mt-1 text-body-md leading-relaxed text-on-surface-variant ">
                  Try another category, or browse every {shortCity ? `${shortCity} ` : ''}listing.
                </p>
                <Link
                  className="mt-3 inline-flex items-center gap-1 text-body-md font-semibold text-primary "
                  to={seeAllHref}
                >
                  Browse listings
                  <ArrowUpRight className="size-3.5" strokeWidth={2} />
                </Link>
              </div>
            )}
          </div>

          <div className="hidden lg:block">
            <SectionHeading
              action={
                <Link className={buttonStyles('outline', 'md')} to="/listings">
                  Browse listings
                  <ArrowUpRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="A few parcels our KSN advisors would happily drive you out to see this weekend."
              eyebrow="Featured parcels"
              title={
                <>
                  Land worth <span className="italic">waking up</span> to.
                </>
              }
            />

            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
              {featuredListings.slice(0, 6).map((listing, index) => (
                <Reveal delay={(index % 3) * 70} key={listing.id}>
                  <ListingCard listing={listing} priority={index < 3} />
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="pb-10 sm:pb-20 lg:pb-24">
        <div className="container-wide">
          <div className="relative overflow-hidden rounded-3xl bg-deep px-5 py-9 text-white  sm:px-8 sm:py-11 lg:rounded-3xl lg:px-12 lg:py-14">
            <TopographicLines className="absolute -right-36 -top-64 h-[780px] w-[780px] text-white/[0.055]" />
            <div className="relative">
              <SectionHeading
                action={
                  <Link
                    className="group inline-flex items-center gap-2 text-body-md font-semibold text-white/60 transition hover:text-white"
                    to="/listings"
                  >
                    Explore every city
                    <span className="grid size-8 place-items-center rounded-full border border-white/15 transition group-hover:border-white/30 group-hover:bg-surface-low/10">
                      <ArrowUpRight className="size-3.5" strokeWidth={1.8} />
                    </span>
                  </Link>
                }
                description={`${locations.length} towns on Negros's dive coast, one island ethos. Start with the place that pulls you in.`}
                eyebrow="Across the island"
                title={
                  <>
                    From the highlands
                    <br className="hidden sm:block" /> to the shore.
                  </>
                }
                tone="inverted"
              />

              <div
                className={cn(
                  'mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:mx-auto lg:max-w-4xl',
                  locations.length > 2 ? 'lg:grid-cols-4' : 'lg:grid-cols-2',
                )}
              >
                {locations.map((location, index) => (
                  <Reveal delay={index * 45} key={location.city}>
                    <Link
                      aria-label={`Browse land in ${location.city}`}
                      className="group relative block aspect-[4/5] overflow-hidden rounded-2xl border border-white/10 sm:aspect-[4/3] sm:rounded-2xl"
                      to={`/listings?city=${encodeURIComponent(location.city)}`}
                    >
                      <PropertyImage
                        alt={`Landscapes near ${location.city}`}
                        imgClassName=""
                        sizes="(min-width: 1024px) 330px, (min-width: 640px) 45vw, 50vw"
                        src={location.image}
                      />
                      <div className="absolute inset-0 bg-deep/60" />
                      <div className="absolute inset-x-0 top-0 flex justify-end p-3">
                        <span className="grid size-8 place-items-center rounded-full border border-white/20 bg-surface-low/10 text-white opacity-0 transition-opacity duration-tap group-hover:opacity-100">
                          <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
                        </span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <p className="text-label-sm font-bold uppercase  text-white/65">
                          {cityCounts[location.city]} {cityCounts[location.city] === 1 ? 'parcel' : 'parcels'}
                        </p>
                        <h3 className="mt-1.5 font-display text-headline-sm   text-white sm:text-headline-sm">
                          {location.city.replace(' City', '')}
                        </h3>
                        <p className="mt-1 hidden text-label-md font-medium text-white/65 sm:block">
                          {location.tagline}
                        </p>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pb-10 sm:pb-20 lg:pb-24">
        <div className="container-wide">
          <div className="grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
            <Reveal className="order-2 lg:order-1">
              <div className="relative">
                <div className="relative aspect-[4/4.4] overflow-hidden rounded-3xl sm:aspect-[4/3.6] lg:aspect-[4/4.8] lg:rounded-3xl">
                  <PropertyImage
                    alt="A quiet farm field in the Negros highlands"
                    imgClassName=""
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    src="/images/rice-terraces.jpg"
                  />
                  <div className="absolute inset-0 bg-deep/55" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                    <div className="rounded-2xl border border-white/15 bg-deep/25 p-4  sm:p-5">
                      <p className="font-display text-headline-sm   text-white/95 sm:text-headline-sm">
                        “They knew the road, the soil, and the family selling it. That changed
                        everything.”
                      </p>
                      <div className="mt-4 flex items-center gap-2.5">
                        <div className="flex -space-x-2">
                          {['/images/agents/rafael.jpg', '/images/agents/sofia.jpg'].map((avatar) => (
                            <img
                              alt=""
                              className="size-7 rounded-full border-2 border-white/40 object-cover"
                              key={avatar}
                              src={avatar}
                            />
                          ))}
                        </div>
                        <p className="text-label-md font-medium text-white/65">
                          Elena &amp; Marco · moved from Manila to Bago
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute -right-3 -top-5 hidden rounded-2xl border border-outline-variant bg-surface-low px-4 py-3    sm:block lg:-right-6">
                  <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                    On the ground
                  </p>
                  <p className="mt-1 font-display text-headline-sm leading-none text-on-surface ">
                    Bacolod to Sipalay
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal className="order-1 lg:order-2" delay={80}>
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-7 bg-secondary/70" />
                <p className="eyebrow text-on-surface-variant ">The KSN standard</p>
              </div>
              <h2 className="text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
                Land is personal.
                <br />
                <span className="italic">We treat it that way.</span>
              </h2>
              <p className="mt-5 max-w-lg text-label-lg leading-relaxed text-on-surface-variant ">
                Buying land is not like buying a house. It is slower, more consequential, and full of
                details you cannot see from the road. We built KSN around that truth.
              </p>

              <div className="mt-8 divide-y divide-outline-variant border-y border-outline-variant ">
                {STANDARDS.map(({ title, description, icon: Icon }, index) => (
                  <div className="group flex gap-4 py-5" key={title}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-container text-primary transition-colors duration-tap group-hover:bg-primary group-hover:text-on-primary ">
                      <Icon className="size-[18px]" strokeWidth={1.6} />
                    </span>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-label-sm font-bold text-secondary/70 ">
                          0{index + 1}
                        </span>
                        <h3 className="text-body-md font-bold  text-on-surface ">
                          {title}
                        </h3>
                      </div>
                      <p className="mt-1.5 max-w-md text-body-md leading-relaxed text-on-surface-variant ">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="pb-10 sm:pb-20 lg:pb-24">
        <div className="container-wide">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-deep text-white  lg:rounded-3xl">
              <div className="grid lg:grid-cols-[1.02fr_0.98fr]">
                <div className="relative z-10 flex flex-col justify-center p-7 sm:p-10 lg:p-14 xl:p-16">
                  <TopographicLines className="absolute -bottom-48 -left-40 h-[620px] w-[620px] text-white/[0.045]" />
                  <div className="relative">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="h-px w-7 bg-warm-sand/60" />
                      <p className="eyebrow text-warm-sand">For landowners</p>
                    </div>
                    <h2 className="max-w-lg text-balance font-display text-headline-lg   sm:text-display-lg">
                      Your land has a <span className="italic text-warm-sand">next chapter.</span>
                    </h2>
                    <p className="mt-5 max-w-md text-body-md leading-relaxed text-white/60">
                      Whether it has been in the family for generations or you are ready to pass it
                      on, we will help you find the right steward — quietly, carefully, and on your terms.
                    </p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                      <button
                        className={buttonStyles('white', 'lg')}
                        onClick={openSellerModal}
                        type="button"
                      >
                        List your land
                        <ArrowUpRight className="size-4" strokeWidth={1.9} />
                      </button>
                      <Link
                        className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl border border-white/20 px-7 text-body-md font-semibold text-white transition hover:border-white/40 hover:bg-surface-low/[0.06]"
                        to="/listings"
                      >
                        Browse listings
                      </Link>
                    </div>
                    <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-label-md font-medium text-white/60">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> Complimentary valuation
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> No upfront fee
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> Demo listing preview
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative min-h-[300px] overflow-hidden lg:min-h-[520px]">
                  <PropertyImage
                    alt="Golden farmland at sunset"
                    imgClassName=""
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    src="/images/field-sunset.jpg"
                  />
                  <div className="absolute inset-0 bg-deep/55 lg:bg-deep/60" />
                  <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-deep/35 p-4  sm:bottom-7 sm:left-7 sm:right-auto sm:max-w-[260px]">
                    <p className="text-label-sm font-bold uppercase  text-warm-sand/80">
                      A considered sale
                    </p>
                    <p className="mt-2 font-display text-headline-sm   text-white">
                      “They brought us three quiet, serious offers in a month.”
                    </p>
                    <p className="mt-3 text-label-md text-white/65">
                      Sample scenario — illustrative, not a real client
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

function SearchField({
  icon: Icon,
  id,
  label,
  value,
  onChange,
  children,
}: {
  icon: LucideIcon;
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative flex items-center gap-3 px-3 py-3 sm:px-3.5">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-container text-primary ">
        <Icon className="size-3.5" strokeWidth={1.8} />
      </span>
      <div className="relative min-w-0 flex-1">
        <label
          className="block text-label-sm font-bold uppercase  text-on-surface-variant "
          htmlFor={id}
        >
          {label}
        </label>
        <select
          className="mt-0.5 w-full cursor-pointer appearance-none truncate bg-transparent pr-5 text-body-md font-semibold text-on-surface outline-none  [&>option]:bg-surface-low [&>option]:text-on-surface "
          id={id}
          onChange={(event) => onChange(event.target.value)}
          value={value}
        >
          {children}
        </select>
      </div>
      <ChevronDown className="pointer-events-none absolute bottom-4 right-2.5 size-3.5 text-on-surface-variant " />
    </div>
  );
}
