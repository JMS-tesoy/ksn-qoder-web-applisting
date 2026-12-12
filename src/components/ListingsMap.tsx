import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Compass,
  Heart,
  MapPin,
  Minus,
  Plus,
  Route,
  Tag,
  type LucideIcon,
} from 'lucide-react';
import { locations } from '../data';
import type { Listing } from '../types';
import { cn, formatArea, formatCompactPeso, formatPeso } from '../lib/utils';
import { PROPERTY_DOT } from '../lib/property';
import { useFavorites } from '../context/FavoritesContext';
import { useToast } from '../context/ToastContext';
import { PropertyImage } from './PropertyImage';

interface ListingsMapProps {
  listings: Listing[];
}

type MapStyle = 'terrain' | 'minimal';

const MAP_STYLES: Array<{ value: MapStyle; label: string }> = [
  { value: 'terrain', label: 'Terrain' },
  { value: 'minimal', label: 'Minimal' },
];

const TONES = {
  terrain: {
    ocean: 'fill-[#E9E3D4] dark:fill-[#0B1711]',
    seaLine: 'stroke-[#D6D0C1] dark:stroke-[#182820]',
    island: 'fill-[#D8E2C9] dark:fill-[#17291C]',
    islandEdge: 'stroke-[#BFCBAF] dark:stroke-[#2A4030]',
    inner: 'fill-[#AFC39C] dark:fill-[#27452F]',
    contour: 'stroke-[#B8C5AA] dark:stroke-[#33503A]',
    ridge: 'stroke-[#9FB28E] dark:stroke-[#3C5A41]',
    river: 'stroke-[#9FC4BE] dark:stroke-[#2D4E48]',
    road: 'stroke-[#FCF8EF] dark:stroke-[#465745]',
    province: 'stroke-[#BC6745] dark:stroke-[#DFB35F]',
    cityDot: 'fill-[#61775A] dark:fill-[#94A98B]',
    cityLabel: 'fill-[#4F6149] dark:fill-[#B7C5AC]',
    region: 'fill-[#60745A] dark:fill-[#92A687]',
    seaLabel: 'fill-[#6F8580] dark:fill-[#7E9B95]',
  },
  minimal: {
    ocean: 'fill-[#F4F0E7] dark:fill-[#0B1510]',
    seaLine: 'stroke-[#E3DCCC] dark:stroke-[#19261F]',
    island: 'fill-[#E8E1D3] dark:fill-[#161F19]',
    islandEdge: 'stroke-[#D4C9B7] dark:stroke-[#2B3A2F]',
    inner: 'fill-[#DCD3C3] dark:fill-[#202D24]',
    contour: 'stroke-[#D2C7B6] dark:stroke-[#314137]',
    ridge: 'stroke-[#C6B9A5] dark:stroke-[#3A4B3F]',
    river: 'stroke-[#B8CBC7] dark:stroke-[#324A45]',
    road: 'stroke-[#FFFDF7] dark:stroke-[#425044]',
    province: 'stroke-[#B4A794] dark:stroke-[#6E7F70]',
    cityDot: 'fill-[#7B776C] dark:fill-[#ADB5A7]',
    cityLabel: 'fill-[#6E695F] dark:fill-[#C0C6B8]',
    region: 'fill-[#817C71] dark:fill-[#9BA596]',
    seaLabel: 'fill-[#958E80] dark:fill-[#7D8F86]',
  },
} as const;

const ISLAND_PATH =
  'M356 48C430 18 520 30 596 58C676 88 742 148 768 218C794 286 776 340 802 404C826 464 806 540 770 606C732 676 654 712 588 688C528 666 500 616 466 564C430 512 380 478 320 460C252 440 212 396 204 334C196 278 216 232 240 190C260 150 304 102 356 48Z';

const CITY_POINTS = new Map(locations.map((location) => [location.city, location.coordinates]));

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function pointForListing(listing: Listing) {
  const base = CITY_POINTS.get(listing.city) ?? { x: 50, y: 50 };
  const seed = hashString(listing.id);
  const angle = ((seed % 360) * Math.PI) / 180;
  const radius = 1.6 + ((seed >>> 9) % 23) / 10;

  return {
    x: clamp(base.x + Math.cos(angle) * radius, 7, 93),
    y: clamp(base.y + Math.sin(angle) * radius, 8, 92),
  };
}

function zoomPoint(point: { x: number; y: number }, zoom: number) {
  return {
    x: clamp(50 + (point.x - 50) * zoom, 3, 97),
    y: clamp(50 + (point.y - 50) * zoom, 4, 96),
  };
}

function MapToggle({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[9.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
        active
          ? 'border-forest/20 bg-forest/[0.06] text-forest dark:border-sun/25 dark:bg-sun/[0.08] dark:text-sun'
          : 'border-ink/10 bg-white/50 text-ink/40 hover:border-ink/20 hover:text-ink dark:border-white/10 dark:bg-white/[0.03] dark:text-canvas/35 dark:hover:border-white/20 dark:hover:text-canvas',
      )}
      onClick={onClick}
      type="button"
    >
      <Icon className="size-3" strokeWidth={1.9} />
      {label}
    </button>
  );
}

export function ListingsMap({ listings }: ListingsMapProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>('terrain');
  const [showPrices, setShowPrices] = useState(true);
  const [showRoads, setShowRoads] = useState(true);
  const [showCities, setShowCities] = useState(true);
  const [zoom, setZoom] = useState(1);
  const { isFavorite, toggleFavorite } = useFavorites();
  const { showToast } = useToast();

  const points = useMemo(() => {
    const next = new Map<string, { x: number; y: number }>();
    listings.forEach((listing) => next.set(listing.id, pointForListing(listing)));
    return next;
  }, [listings]);

  const active = listings.find((listing) => listing.id === activeId) ?? listings[0];
  const tones = TONES[mapStyle];
  if (!active) return null;

  const saved = isFavorite(active.id);

  const zoomIn = () => setZoom((value) => Math.min(1.6, Math.round((value + 0.2) * 10) / 10));
  const zoomOut = () => setZoom((value) => Math.max(1, Math.round((value - 0.2) * 10) / 10));

  const handleSave = () => {
    toggleFavorite(active.id);
    showToast(
      saved
        ? `${active.title} removed from your shortlist.`
        : `${active.title} saved to your shortlist.`,
    );
  };

  return (
    <div className="animate-fade-in">
      <div className="overflow-hidden rounded-[1.75rem] border border-ink/[0.08] bg-white shadow-soft dark:border-white/[0.08] dark:bg-night-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/[0.07] px-3.5 py-3 dark:border-white/[0.07] sm:px-4">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-forest/[0.07] text-forest dark:bg-sun/10 dark:text-sun">
              <Compass className="size-3.5" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[11px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                Island map
              </p>
              <p className="text-[9px] text-ink/35 dark:text-canvas/30">
                {listings.length} parcels plotted across Negros
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor="map-style">
              Map style
            </label>
            <select
              className="h-8 cursor-pointer rounded-full border border-ink/10 bg-white/50 pl-3 pr-7 text-[9.5px] font-bold text-ink/50 outline-none transition hover:border-ink/20 focus:border-forest dark:border-white/10 dark:bg-white/[0.03] dark:text-canvas/45 dark:hover:border-white/20 dark:focus:border-sun dark:[&>option]:bg-night-card"
              id="map-style"
              onChange={(event) => setMapStyle(event.target.value as MapStyle)}
              value={mapStyle}
            >
              {MAP_STYLES.map((style) => (
                <option key={style.value} value={style.value}>
                  {style.label}
                </option>
              ))}
            </select>
            <MapToggle
              active={showPrices}
              icon={Tag}
              label="Prices"
              onClick={() => setShowPrices((value) => !value)}
            />
            <MapToggle
              active={showRoads}
              icon={Route}
              label="Roads"
              onClick={() => setShowRoads((value) => !value)}
            />
            <MapToggle
              active={showCities}
              icon={MapPin}
              label="Cities"
              onClick={() => setShowCities((value) => !value)}
            />
          </div>
        </div>

        <div className="relative h-[540px] overflow-hidden sm:h-[600px] lg:h-[650px]">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="none"
            viewBox="0 0 1000 800"
          >
            <rect className={tones.ocean} height="800" width="1000" />

            <g className={tones.seaLine} fill="none" opacity="0.55" strokeWidth="1">
              <path d="M0 160H1000M0 320H1000M0 480H1000M0 640H1000" />
              <path d="M160 0V800M320 0V800M480 0V800M640 0V800M800 0V800" />
            </g>

            <g className={tones.seaLabel} fontSize="10" fontWeight="700" letterSpacing="2.6">
              <text x="92" y="224">GUIMARAS STRAIT</text>
              <text transform="rotate(90 866 390)" x="866" y="390">
                TAÑON STRAIT
              </text>
              <text x="122" y="646">SULU SEA</text>
            </g>

            <path
              className={tones.island}
              d={ISLAND_PATH}
              opacity="0.22"
              transform="translate(14 18)"
            />
            <path className={cn(tones.island, tones.islandEdge)} d={ISLAND_PATH} strokeWidth="2" />

            <g className={tones.inner} opacity="0.55">
              <path d="M330 174C382 136 458 142 504 185C548 226 548 286 510 326C468 370 386 370 332 326C290 292 290 214 330 174Z" />
              <path d="M306 416C354 376 422 384 456 430C490 476 478 540 432 576C382 616 312 594 288 540C266 492 272 446 306 416Z" />
              <path d="M592 132C654 106 724 144 744 202C764 260 730 314 674 322C614 330 568 280 572 218C575 178 580 146 592 132Z" />
              <path d="M578 470C638 438 716 470 734 528C750 580 708 630 650 628C594 626 558 586 560 530C562 506 566 488 578 470Z" />
            </g>

            <g className={tones.contour} fill="none" opacity="0.8" strokeWidth="1.2">
              <path d="M356 224C402 184 486 178 536 218C586 258 594 330 548 370C500 412 410 404 364 360C324 322 318 258 356 224Z" />
              <path d="M384 248C422 216 484 214 522 246C560 278 566 330 532 360C494 394 426 386 394 352C366 322 358 274 384 248Z" />
              <path d="M418 274C442 254 480 254 502 276C526 300 528 330 506 346C482 366 444 358 426 338C410 320 404 290 418 274Z" />
              <path d="M330 468C372 438 434 446 462 488C488 528 472 574 430 592C386 610 334 580 320 536C310 506 314 484 330 468Z" />
              <path d="M608 178C650 154 700 178 710 220C720 264 690 298 650 298C610 298 584 262 590 224C594 204 598 188 608 178Z" />
              <path d="M602 506C642 484 690 504 700 546C710 588 678 616 638 614C600 612 578 580 586 546C590 526 594 514 602 506Z" />
              <path d="M326 132C380 102 452 112 482 156M538 142C590 118 644 136 674 174" />
            </g>

            <g className={tones.ridge} fill="none" opacity="0.8" strokeLinecap="round" strokeWidth="1.4">
              <path d="M420 298l16-14 16 14M448 306l14-12 14 12M476 296l13-11 13 11" />
              <path d="M366 500l16-14 16 14M394 508l14-12 14 12M428 500l13-11 13 11" />
              <path d="M622 238l16-14 16 14M650 246l14-12 14 12M678 238l13-11 13 11" />
            </g>

            <g className={tones.river} fill="none" opacity="0.9" strokeLinecap="round" strokeWidth="2.2">
              <path d="M448 236C436 300 452 352 428 414C410 462 384 500 366 552" />
              <path d="M672 260C650 322 666 374 638 428C614 474 612 530 638 584" />
              <path d="M516 172C512 228 536 270 540 314" />
            </g>

            <g
              className={tones.road}
              fill="none"
              opacity={showRoads ? 0.95 : 0}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="5"
            >
              <path d="M334 168C372 242 402 320 424 398C448 484 492 568 574 640" />
              <path d="M624 166C664 242 700 318 730 396C750 448 746 508 714 564C694 600 664 628 630 646" />
              <path d="M330 314C422 326 520 352 610 372C674 386 716 402 740 438" />
              <path d="M356 544C420 516 484 492 552 486C612 480 658 490 702 520" />
            </g>

            <g
              className={tones.road}
              fill="none"
              opacity={showRoads ? 0.7 : 0}
              strokeLinecap="round"
              strokeWidth="2.2"
            >
              <path d="M394 240C448 236 506 244 558 272" />
              <path d="M402 406C460 392 520 404 566 436" />
              <path d="M436 562C500 548 566 552 620 584" />
              <path d="M694 278C672 322 664 362 674 408" />
            </g>

            <path
              className={tones.province}
              d="M578 60C560 150 596 238 574 326C554 406 602 500 568 630C558 666 560 694 576 720"
              fill="none"
              opacity="0.7"
              strokeDasharray="7 9"
              strokeLinecap="round"
              strokeWidth="2"
            />

            <g className={tones.region} fontSize="11" fontWeight="700" letterSpacing="3.2" opacity="0.52">
              <text transform="rotate(-69 394 338)" x="394" y="338">
                NEGROS OCCIDENTAL
              </text>
              <text transform="rotate(72 642 386)" x="642" y="386">
                NEGROS ORIENTAL
              </text>
            </g>

            {showCities && (
              <g>
                {locations.map((location) => {
                  const x = location.coordinates.x * 10;
                  const y = location.coordinates.y * 8;
                  return (
                    <g key={location.city}>
                      <circle className={tones.cityDot} cx={x} cy={y} opacity="0.75" r="3.6" />
                      <text
                        className={tones.cityLabel}
                        fontSize="10"
                        fontWeight="700"
                        letterSpacing="1.4"
                        opacity="0.7"
                        x={x + 8}
                        y={y + 3.5}
                      >
                        {location.city.replace(' City', '').toUpperCase()}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </svg>

          <div className="absolute left-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/85 px-2.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.13em] text-forest shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-night-card/85 dark:text-sun">
            <span className="size-1.5 rounded-full bg-clay" />
            Negros Island
          </div>

          <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
            <button
              aria-label="Zoom in"
              className="grid size-8 place-items-center rounded-full border border-white/60 bg-white/90 text-ink/55 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-night-card/90 dark:text-canvas/55 dark:hover:bg-night-raised dark:hover:text-canvas"
              disabled={zoom >= 1.6}
              onClick={zoomIn}
              type="button"
            >
              <Plus className="size-3.5" strokeWidth={2} />
            </button>
            <span className="grid h-6 place-items-center rounded-full border border-white/60 bg-white/80 text-[8.5px] font-bold text-ink/45 backdrop-blur-md dark:border-white/10 dark:bg-night-card/80 dark:text-canvas/40">
              {zoom.toFixed(1)}×
            </span>
            <button
              aria-label="Zoom out"
              className="grid size-8 place-items-center rounded-full border border-white/60 bg-white/90 text-ink/55 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:bg-night-card/90 dark:text-canvas/55 dark:hover:bg-night-raised dark:hover:text-canvas"
              disabled={zoom <= 1}
              onClick={zoomOut}
              type="button"
            >
              <Minus className="size-3.5" strokeWidth={2} />
            </button>
            <button
              aria-label="Reset map view"
              className="grid size-8 place-items-center rounded-full border border-white/60 bg-white/90 text-ink/55 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-ink dark:border-white/10 dark:bg-night-card/90 dark:text-canvas/55 dark:hover:bg-night-raised dark:hover:text-canvas"
              onClick={() => setZoom(1)}
              type="button"
            >
              <Compass className="size-3.5" strokeWidth={1.8} />
            </button>
          </div>

          {listings.map((listing) => {
            const point = zoomPoint(points.get(listing.id) ?? { x: 50, y: 50 }, zoom);
            const selected = listing.id === active.id;

            return (
              <button
                aria-label={`${listing.title}, ${formatPeso(listing.price)}, ${listing.barangay}, ${listing.city}`}
                aria-pressed={selected}
                className={cn(
                  'absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 font-bold shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun focus-visible:ring-offset-2',
                  showPrices ? 'px-2.5 py-1 text-[9px]' : 'grid size-7 place-items-center p-0',
                  selected
                    ? 'z-20 scale-110 border-sun bg-forest text-canvas shadow-lift dark:border-sun dark:bg-sun dark:text-forest-950'
                    : 'border-white/90 bg-white/95 text-forest hover:scale-105 hover:bg-white dark:border-white/20 dark:bg-night-card/95 dark:text-canvas dark:hover:bg-night-raised',
                )}
                key={listing.id}
                onClick={() => setActiveId(listing.id)}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                title={`${listing.title} · ${formatPeso(listing.price)}`}
                type="button"
              >
                {showPrices ? (
                  formatCompactPeso(listing.price)
                ) : (
                  <span className={cn('size-2.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
                )}
              </button>
            );
          })}

          <p className="absolute bottom-3 right-3 z-10 hidden text-[8.5px] font-medium text-ink/35 dark:text-canvas/25 sm:block">
            Approximate locations · illustrative map
          </p>

          <section
            aria-live="polite"
            className="absolute inset-x-3 bottom-3 z-30 overflow-hidden rounded-[1.2rem] border border-white/70 bg-white/95 p-2.5 shadow-lift backdrop-blur-md dark:border-white/10 dark:bg-night-card/95 sm:bottom-4 sm:left-4 sm:right-auto sm:w-[360px] sm:p-3"
          >
            <div className="flex gap-3">
              <Link
                className="relative h-[84px] w-[98px] shrink-0 overflow-hidden rounded-xl sm:h-[92px] sm:w-[112px]"
                to={`/listings/${active.slug}`}
              >
                <PropertyImage alt={active.title} src={active.images[0]} />
              </Link>
              <div className="min-w-0 flex-1 py-0.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.13em] text-moss dark:text-sage">
                      <span className={cn('size-1.5 rounded-full', PROPERTY_DOT[active.propertyType])} />
                      {active.propertyType}
                    </p>
                    <Link
                      className="mt-1 block truncate font-display text-[15px] font-medium leading-tight tracking-[-0.025em] text-ink transition hover:text-forest dark:text-canvas dark:hover:text-sun"
                      to={`/listings/${active.slug}`}
                    >
                      {active.title}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 truncate text-[9px] text-ink/40 dark:text-canvas/35">
                      <MapPin className="size-2.5 shrink-0" strokeWidth={1.8} />
                      {active.barangay}, {active.city}
                    </p>
                  </div>
                  <button
                    aria-label={saved ? `Remove ${active.title} from favorites` : `Save ${active.title} to favorites`}
                    aria-pressed={saved}
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full border transition-colors',
                      saved
                        ? 'border-clay/20 bg-clay/[0.08] text-clay'
                        : 'border-ink/10 text-ink/35 hover:border-ink/20 hover:text-ink dark:border-white/10 dark:text-canvas/35 dark:hover:text-canvas',
                    )}
                    onClick={handleSave}
                    type="button"
                  >
                    <Heart
                      className={cn('size-3.5', saved && 'fill-current')}
                      strokeWidth={1.9}
                    />
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-[13.5px] font-bold tracking-[-0.025em] text-forest dark:text-canvas">
                      {formatPeso(active.price)}
                    </p>
                    <p className="mt-0.5 text-[8.5px] font-medium text-ink/35 dark:text-canvas/30">
                      {formatArea(active.areaSqm)}
                    </p>
                  </div>
                  <Link
                    className="inline-flex items-center gap-1 text-[9.5px] font-bold text-forest transition hover:text-forest-700 dark:text-sun dark:hover:text-white"
                    to={`/listings/${active.slug}`}
                  >
                    View parcel
                    <ChevronRight className="size-3" strokeWidth={2} />
                  </Link>
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink/35 dark:text-canvas/30">
        <p>Pins are distributed near each city for demonstration only.</p>
        <p className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-clay" />
          No exact boundaries are shown
        </p>
      </div>
    </div>
  );
}
