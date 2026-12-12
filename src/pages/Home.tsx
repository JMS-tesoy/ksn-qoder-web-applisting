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
  ShieldCheck,
  Sprout,
  Star,
  Trees,
  TrendingUp,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PropertyType } from '../types';
import {
  averagePricePerSqm,
  cityCounts,
  featuredListings,
  listings,
  locations,
  totalListedHectares,
} from '../data';
import { cn, formatArea, formatNumber, formatPeso } from '../lib/utils';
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

const MARKET_STATS: Array<{
  label: string;
  value: string;
  note: string;
  icon: LucideIcon;
}> = [
  {
    label: 'Active parcels',
    value: `${listings.length}`,
    note: '6 handpicked this month',
    icon: LandPlot,
  },
  {
    label: 'Average asking',
    value: `₱${formatNumber(averagePricePerSqm)}/m²`,
    note: '+4.2% year on year',
    icon: TrendingUp,
  },
  {
    label: 'Land on market',
    value: `${totalListedHectares.toFixed(1)} ha`,
    note: 'Across farms, coast & city',
    icon: Trees,
  },
  {
    label: 'Cities covered',
    value: '8',
    note: 'One island, two provinces',
    icon: MapPin,
  },
];

const STANDARDS = [
  {
    title: 'Verified before listed',
    description: 'Title, tax declaration, and boundary markers are checked before a parcel goes live.',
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
  { id: 'residential', label: 'Residential', types: ['Residential Lot', 'Hillside Lot'] },
  { id: 'farm', label: 'Farm', types: ['Farm Lot', 'Agricultural Land'] },
  { id: 'beachfront', label: 'Beachfront', types: ['Beachfront'] },
  { id: 'commercial', label: 'Commercial', types: ['Commercial Lot'] },
];

export function Home() {
  usePageTitle('Land for sale on Negros Island');
  const navigate = useNavigate();
  const { openSellerModal } = useSellerModal();
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [budget, setBudget] = useState('');
  const [homeCategory, setHomeCategory] = useState('all');

  const showcase = useMemo(() => listings.find((listing) => listing.id === 'ISL-1034')!, []);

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
    [activeCategory, city],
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
      <section className="relative bg-canvas dark:bg-night">
        <TopographicLines className="absolute -left-48 -top-24 h-[760px] w-[760px] text-forest/[0.055] dark:text-white/[0.035]" />
        <div
          aria-hidden="true"
          className="absolute left-[47%] top-20 hidden h-[420px] w-[420px] rounded-full bg-sun/[0.13] blur-3xl lg:block dark:bg-sun/[0.07]"
        />

        <div className="container-wide relative pb-8 pt-6 sm:pt-16 lg:pb-20 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 xl:gap-20">
            <div className="animate-fade-up">
              <div className="hidden items-center gap-2.5 rounded-full border border-ink/10 bg-white/55 py-2 pl-3 pr-3.5 text-[10.5px] font-semibold text-ink/60 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas/55 lg:inline-flex">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-forest/40 dark:bg-sun/40" />
                  <span className="relative inline-flex size-2 rounded-full bg-forest dark:bg-sun" />
                </span>
                Negros Island
                <span className="h-3 w-px bg-ink/10 dark:bg-white/10" />
                <span className="font-medium text-forest dark:text-sage">8 cities · 28 parcels</span>
              </div>

              <div className="lg:hidden">
                <HomeLocationPill city={city} onChange={setCity} />
              </div>

              <h1 className="mt-5 font-display text-[2.6rem] font-normal leading-[0.93] tracking-[-0.055em] text-ink dark:text-canvas sm:mt-6 sm:text-[clamp(3.35rem,7.8vw,6.1rem)] sm:leading-[0.91]">
                Find your place
                <br />
                <span className="relative inline-block italic text-forest dark:text-sun">
                  in the sun.
                  <svg
                    aria-hidden="true"
                    className="absolute -bottom-1 left-1 h-[13px] w-[96%] text-clay/80 dark:text-sun/50 sm:-bottom-2"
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

              <p className="mt-4 max-w-[480px] text-[13.5px] leading-[1.7] text-ink/55 dark:text-canvas/50 sm:mt-7 sm:text-base sm:leading-[1.75]">
                Quiet homesites, working farms, and shoreline retreats across Negros — curated with
                verified titles, local ground knowledge, and no pressure.
              </p>

              <form className="mt-5 max-w-[620px] sm:mt-8" onSubmit={handleSearch}>
                <div className="rounded-[1.4rem] border border-ink/[0.09] bg-white p-2 shadow-card dark:border-white/[0.09] dark:bg-night-card">
                  <div className="divide-y divide-ink/[0.07] sm:grid sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-white/[0.07]">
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
                      <option value="Farm Lot">Farm lot</option>
                      <option value="Beachfront">Beachfront</option>
                      <option value="Commercial Lot">Commercial lot</option>
                      <option value="Hillside Lot">Hillside lot</option>
                      <option value="Agricultural Land">Agricultural land</option>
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
                    className="mt-1.5 flex h-12 w-full items-center justify-between gap-3 rounded-[1rem] bg-forest px-4 text-[12.5px] font-semibold text-canvas transition-colors hover:bg-forest-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 dark:bg-forest-100 dark:text-forest-950 dark:hover:bg-white dark:focus-visible:ring-sun dark:focus-visible:ring-offset-night-card"
                    type="submit"
                  >
                    <span className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-full bg-white/10 dark:bg-forest-950/10">
                        <MapPin className="size-3" strokeWidth={1.9} />
                      </span>
                      Search available land
                    </span>
                    <ArrowRight className="size-4" strokeWidth={1.9} />
                  </button>
                </div>
              </form>

              <div className="mt-4 hidden flex-wrap items-center gap-2 text-[11px] text-ink/45 dark:text-canvas/40 lg:flex">
                <span className="font-medium">Popular:</span>
                {['Beachfront', 'Farm Lot', 'Hillside Lot'].map((item) => (
                  <button
                    className="rounded-full border border-ink/10 px-2.5 py-1.5 font-semibold transition hover:border-forest/30 hover:text-forest dark:border-white/10 dark:hover:border-sun/30 dark:hover:text-sun"
                    key={item}
                    onClick={() => setQuickFilter(item)}
                    type="button"
                  >
                    {item === 'Farm Lot' ? 'Farm lots' : item === 'Hillside Lot' ? 'Hillside views' : 'Beachfront'}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-4 sm:mt-9">
                <div className="flex -space-x-2.5">
                  {['maya', 'rafael', 'sofia'].map((agent) => (
                    <img
                      alt=""
                      className="size-9 rounded-full border-2 border-canvas object-cover dark:border-night"
                      key={agent}
                      src={`/images/agents/${agent}.jpg`}
                    />
                  ))}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex gap-0.5 text-sun">
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star className="size-3 fill-current" key={index} strokeWidth={0} />
                      ))}
                    </div>
                    <span className="text-[11px] font-bold text-ink dark:text-canvas">4.9</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] font-medium text-ink/45 dark:text-canvas/40">
                    Local advisors · 180+ island buyers guided
                  </p>
                </div>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[540px] animate-fade-up lg:max-w-none [animation-delay:120ms]">
              <div
                aria-hidden="true"
                className="absolute -right-5 -top-5 hidden size-28 rounded-full border border-forest/10 dark:border-white/10 sm:block lg:-right-9 lg:-top-8 lg:size-36"
              />
              <div className="relative aspect-[4/4.65] overflow-hidden rounded-[2rem] bg-sand shadow-lift sm:rounded-[2.75rem] lg:aspect-[4/4.9]">
                <PropertyImage
                  alt={`${showcase.title} in ${showcase.city}`}
                  imgClassName="scale-[1.01]"
                  priority
                  src={showcase.images[0]}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-950/15 to-forest-950/15" />

                <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-forest-950/25 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur-md">
                    <span className="size-1.5 rounded-full bg-sun" />
                    Featured land
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-forest-950/25 px-2.5 py-1.5 text-[9.5px] font-semibold text-white/85 backdrop-blur-md">
                    <Images className="size-3" strokeWidth={2} />
                    {showcase.images.length}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
                  <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-white/60">
                    {showcase.barangay} · {showcase.city}
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-4">
                    <h2 className="max-w-[290px] font-display text-[2rem] leading-[0.96] tracking-[-0.04em] sm:text-[2.4rem]">
                      {showcase.title}
                    </h2>
                    <Link
                      aria-label={`View ${showcase.title}`}
                      className="mb-1 grid size-11 shrink-0 place-items-center rounded-full bg-white text-forest transition-transform duration-300 hover:rotate-6 hover:scale-105"
                      to={`/listings/${showcase.slug}`}
                    >
                      <ArrowUpRight className="size-[18px]" strokeWidth={1.8} />
                    </Link>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/20 pt-4">
                    <p className="text-[15px] font-bold">
                      {formatPeso(showcase.price)}
                      <span className="ml-2 text-[11px] font-medium text-white/55">
                        {formatArea(showcase.areaSqm)}
                      </span>
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-white/65">
                      <ShieldCheck className="size-3.5" strokeWidth={1.9} />
                      Title verified
                    </span>
                  </div>
                </div>
              </div>

              <div className="absolute -left-3 top-[24%] z-20 hidden items-center gap-3 rounded-2xl border border-white/70 bg-white/95 p-3 shadow-card backdrop-blur-xl sm:flex lg:-left-8 lg:rounded-[1.15rem] lg:p-3.5 dark:border-white/10 dark:bg-night-raised/95">
                <span className="grid size-9 place-items-center rounded-xl bg-forest/[0.07] text-forest dark:bg-sun/10 dark:text-sun">
                  <ShieldCheck className="size-4" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[10.5px] font-bold text-ink dark:text-canvas">Verified before listing</p>
                  <p className="mt-0.5 text-[9.5px] font-medium text-ink/45 dark:text-canvas/40">
                    Clean TCT · boundaries walked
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
            <div className="grid divide-y divide-ink/[0.07] overflow-hidden rounded-[1.75rem] border border-ink/[0.07] bg-white/75 shadow-soft backdrop-blur-md dark:divide-white/[0.07] dark:border-white/[0.07] dark:bg-night-card/80 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
              {MARKET_STATS.map(({ label, value, note, icon: Icon }) => (
                <div className="flex items-center gap-4 px-5 py-5 sm:px-6 lg:px-7 lg:py-6" key={label}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-forest/[0.055] text-forest dark:bg-white/[0.05] dark:text-sage">
                    <Icon className="size-[18px]" strokeWidth={1.6} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/40 dark:text-canvas/35">
                      {label}
                    </p>
                    <p className="mt-1 truncate font-display text-[1.65rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                      {value}
                    </p>
                    <p className="mt-1.5 truncate text-[10px] font-medium text-moss dark:text-sage/65">{note}</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-2 text-[9.5px] font-medium text-ink/35 dark:text-canvas/30">
            <span className="inline-flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-[#7F9D7C]" />
              Market snapshot · Q4 2026
            </span>
            <span>Indicative asking prices from active mock listings</span>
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
                    'shrink-0 rounded-full px-3.5 py-2 text-[11.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                    homeCategory === category.id
                      ? 'bg-forest text-canvas shadow-sm dark:bg-sun dark:text-forest-950'
                      : 'border border-ink/10 bg-white/60 text-ink/55 hover:text-ink dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas/55 dark:hover:text-canvas',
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
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-moss dark:text-sage">
                  The shortlist
                </p>
                <h2 className="mt-1 truncate font-display text-[1.65rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
                  {mobileHeading}
                </h2>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1 pb-0.5 text-[11.5px] font-semibold text-forest dark:text-sun"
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
              <div className="mt-4 rounded-[1.4rem] border border-dashed border-ink/15 px-5 py-8 text-center dark:border-white/15">
                <p className="text-[13px] font-semibold text-ink dark:text-canvas">
                  No parcels match this combination yet.
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-ink/50 dark:text-canvas/45">
                  Try another category, or browse every {shortCity ? `${shortCity} ` : ''}listing.
                </p>
                <Link
                  className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-forest dark:text-sun"
                  to={seeAllHref}
                >
                  Browse all listings
                  <ArrowUpRight className="size-3.5" strokeWidth={2} />
                </Link>
              </div>
            )}
          </div>

          <div className="hidden lg:block">
            <SectionHeading
              action={
                <Link className={buttonStyles('outline', 'md')} to="/listings">
                  Browse all {listings.length} parcels
                  <ArrowUpRight className="size-4" strokeWidth={1.8} />
                </Link>
              }
              description="A few parcels our advisors would happily drive you out to see this weekend."
              eyebrow="The shortlist"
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
          <div className="relative overflow-hidden rounded-[2rem] bg-forest px-5 py-9 text-canvas dark:bg-forest-900 sm:px-8 sm:py-11 lg:rounded-[2.5rem] lg:px-12 lg:py-14">
            <TopographicLines className="absolute -right-36 -top-64 h-[780px] w-[780px] text-white/[0.055]" />
            <div className="relative">
              <SectionHeading
                action={
                  <Link
                    className="group inline-flex items-center gap-2 text-[12px] font-semibold text-canvas/65 transition hover:text-canvas"
                    to="/listings"
                  >
                    Explore every city
                    <span className="grid size-8 place-items-center rounded-full border border-white/15 transition group-hover:border-white/30 group-hover:bg-white/10">
                      <ArrowUpRight className="size-3.5" strokeWidth={1.8} />
                    </span>
                  </Link>
                }
                description="Eight cities, two provinces, one island ethos. Start with the place that pulls you in."
                eyebrow="Across the island"
                title={
                  <>
                    From the highlands
                    <br className="hidden sm:block" /> to the shore.
                  </>
                }
                tone="inverted"
              />

              <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
                {locations.map((location, index) => (
                  <Reveal delay={index * 45} key={location.city}>
                    <Link
                      aria-label={`Browse land in ${location.city}`}
                      className="group relative block aspect-[4/5] overflow-hidden rounded-[1.3rem] border border-white/10 sm:aspect-[4/3] sm:rounded-[1.5rem]"
                      to={`/listings?city=${encodeURIComponent(location.city)}`}
                    >
                      <PropertyImage
                        alt={`Landscapes near ${location.city}`}
                        imgClassName="duration-[900ms] group-hover:scale-[1.055]"
                        src={location.image}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/15 to-forest-950/10" />
                      <div className="absolute inset-x-0 top-0 flex justify-end p-3">
                        <span className="grid size-8 translate-y-1 place-items-center rounded-full border border-white/20 bg-white/10 text-white opacity-0 backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                          <ArrowUpRight className="size-3.5" strokeWidth={1.9} />
                        </span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <p className="text-[8.5px] font-bold uppercase tracking-[0.18em] text-white/50">
                          {cityCounts[location.city]} {cityCounts[location.city] === 1 ? 'parcel' : 'parcels'}
                        </p>
                        <h3 className="mt-1.5 font-display text-[1.2rem] leading-[1.05] tracking-[-0.025em] text-white sm:text-[1.45rem]">
                          {location.city.replace(' City', '')}
                        </h3>
                        <p className="mt-1 hidden text-[10px] font-medium text-white/50 sm:block">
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
                <div className="relative aspect-[4/4.4] overflow-hidden rounded-[2rem] sm:aspect-[4/3.6] lg:aspect-[4/4.8] lg:rounded-[2.5rem]">
                  <PropertyImage
                    alt="A quiet farm field in the Negros highlands"
                    imgClassName="transition-transform duration-[1200ms] hover:scale-[1.03]"
                    src="/images/rice-terraces.jpg"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/85 via-forest-950/5 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
                    <div className="rounded-[1.25rem] border border-white/15 bg-forest-950/25 p-4 backdrop-blur-lg sm:p-5">
                      <p className="font-display text-[1.25rem] leading-[1.25] tracking-[-0.02em] text-white/95 sm:text-[1.45rem]">
                        “They knew the road, the soil, and the family selling it. That changed
                        everything.”
                      </p>
                      <div className="mt-4 flex items-center gap-2.5">
                        <div className="flex -space-x-2">
                          {['/images/agents/rafael.jpg', '/images/agents/sofia.jpg'].map((avatar) => (
                            <img
                              alt=""
                              className="size-7 rounded-full border-2 border-forest-950/40 object-cover"
                              key={avatar}
                              src={avatar}
                            />
                          ))}
                        </div>
                        <p className="text-[10px] font-medium text-white/55">
                          Elena &amp; Marco · moved from Manila to Bago
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="absolute -right-3 -top-5 hidden rounded-2xl border border-ink/[0.06] bg-white px-4 py-3 shadow-card dark:border-white/10 dark:bg-night-card sm:block lg:-right-6">
                  <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-moss dark:text-sage">
                    On the ground
                  </p>
                  <p className="mt-1 font-display text-[1.25rem] leading-none text-ink dark:text-canvas">
                    Bacolod to Sipalay
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal className="order-1 lg:order-2" delay={80}>
              <div className="mb-4 flex items-center gap-3">
                <span className="h-px w-7 bg-clay/70" />
                <p className="eyebrow text-moss dark:text-sage">The KSN standard</p>
              </div>
              <h2 className="text-balance font-display text-[2.5rem] leading-[1.01] tracking-[-0.042em] text-ink dark:text-canvas sm:text-[3.15rem]">
                Land is personal.
                <br />
                <span className="italic">We treat it that way.</span>
              </h2>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink/55 dark:text-canvas/50">
                Buying land is not like buying a house. It is slower, more consequential, and full of
                details you cannot see from the road. We built KSN around that truth.
              </p>

              <div className="mt-8 divide-y divide-ink/[0.08] border-y border-ink/[0.08] dark:divide-white/[0.08] dark:border-white/[0.08]">
                {STANDARDS.map(({ title, description, icon: Icon }, index) => (
                  <div className="group flex gap-4 py-5" key={title}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-canvas text-forest transition-colors duration-300 group-hover:bg-forest group-hover:text-canvas dark:bg-white/[0.05] dark:text-sage dark:group-hover:bg-sun dark:group-hover:text-forest-950">
                      <Icon className="size-[18px]" strokeWidth={1.6} />
                    </span>
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-[9px] font-bold text-clay/70 dark:text-sun/60">
                          0{index + 1}
                        </span>
                        <h3 className="text-[14px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                          {title}
                        </h3>
                      </div>
                      <p className="mt-1.5 max-w-md text-[12px] leading-relaxed text-ink/50 dark:text-canvas/45">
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
            <div className="relative overflow-hidden rounded-[2rem] bg-forest-950 text-canvas dark:bg-forest-950 lg:rounded-[2.5rem]">
              <div className="grid lg:grid-cols-[1.02fr_0.98fr]">
                <div className="relative z-10 flex flex-col justify-center p-7 sm:p-10 lg:p-14 xl:p-16">
                  <TopographicLines className="absolute -bottom-48 -left-40 h-[620px] w-[620px] text-white/[0.045]" />
                  <div className="relative">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="h-px w-7 bg-sun/60" />
                      <p className="eyebrow text-sage">For landowners</p>
                    </div>
                    <h2 className="max-w-lg text-balance font-display text-[2.65rem] leading-[0.98] tracking-[-0.045em] sm:text-[3.4rem]">
                      Your land has a <span className="italic text-sun">next chapter.</span>
                    </h2>
                    <p className="mt-5 max-w-md text-[14px] leading-relaxed text-canvas/50">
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
                        className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full border border-white/20 px-7 text-sm font-semibold text-canvas transition hover:border-white/40 hover:bg-white/[0.06]"
                        to="/listings"
                      >
                        Browse the market
                      </Link>
                    </div>
                    <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[10px] font-medium text-canvas/40">
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> Complimentary valuation
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> No upfront fee
                      </span>
                      <span className="flex items-center gap-1.5">
                        <ShieldCheck className="size-3" /> 400+ local buyers
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative min-h-[300px] overflow-hidden lg:min-h-[520px]">
                  <PropertyImage
                    alt="Golden farmland at sunset"
                    imgClassName="transition-transform duration-[1400ms] hover:scale-[1.03]"
                    src="/images/field-sunset.jpg"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-950/75 via-transparent to-transparent lg:bg-gradient-to-r lg:from-forest-950 lg:via-forest-950/10 lg:to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/20 bg-forest-950/35 p-4 backdrop-blur-xl sm:bottom-7 sm:left-7 sm:right-auto sm:max-w-[260px]">
                    <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-sun/80">
                      A considered sale
                    </p>
                    <p className="mt-2 font-display text-[1.35rem] leading-[1.1] tracking-[-0.025em] text-white">
                      “They brought us three quiet, serious offers in a month.”
                    </p>
                    <p className="mt-3 text-[10px] text-white/45">The Lim family · Ma-ao, Bago City</p>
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
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-forest/[0.055] text-forest dark:bg-white/[0.05] dark:text-sage">
        <Icon className="size-3.5" strokeWidth={1.8} />
      </span>
      <div className="relative min-w-0 flex-1">
        <label
          className="block text-[8px] font-bold uppercase tracking-[0.16em] text-ink/35 dark:text-canvas/35"
          htmlFor={id}
        >
          {label}
        </label>
        <select
          className="mt-0.5 w-full cursor-pointer appearance-none truncate bg-transparent pr-5 text-[12px] font-semibold text-ink outline-none dark:text-canvas [&>option]:bg-white [&>option]:text-ink dark:[&>option]:bg-night-card dark:[&>option]:text-canvas"
          id={id}
          onChange={(event) => onChange(event.target.value)}
          value={value}
        >
          {children}
        </select>
      </div>
      <ChevronDown className="pointer-events-none absolute bottom-4 right-2.5 size-3.5 text-ink/25 dark:text-canvas/25" />
    </div>
  );
}
