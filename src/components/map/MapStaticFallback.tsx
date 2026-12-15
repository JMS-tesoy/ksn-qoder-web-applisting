import { MapPin } from 'lucide-react';
import { locations } from '../../data';
import type { Listing } from '../../types';
import { MAP_TONES } from '../../lib/mapPalette';
import { PROPERTY_DOT } from '../../lib/property';
import { cn, formatCompactPeso, formatPeso, listingLocation } from '../../lib/utils';
import { useTheme } from '../../context/ThemeContext';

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

export function ListingsMapFallback({
  listings,
  activeId,
  onSelect,
  showLabels,
  showTowns,
}: {
  listings: Listing[];
  activeId: string | null;
  onSelect: (id: string) => void;
  showLabels: boolean;
  showTowns: boolean;
}) {
  const { theme } = useTheme();
  const tones = MAP_TONES[theme].terrain;

  return (
    <div className="absolute inset-0 overflow-hidden">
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

        <g className={tones.seaLabel} fontSize="11" fontWeight="700" letterSpacing="2.6">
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

        <g className={tones.road} fill="none" opacity="0.95" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5">
          <path d="M334 168C372 242 402 320 424 398C448 484 492 568 574 640" />
          <path d="M624 166C664 242 700 318 730 396C750 448 746 508 714 564C694 600 664 628 630 646" />
          <path d="M330 314C422 326 520 352 610 372C674 386 716 402 740 438" />
          <path d="M356 544C420 516 484 492 552 486C612 480 658 490 702 520" />
        </g>

        <g className={tones.road} fill="none" opacity="0.7" strokeLinecap="round" strokeWidth="2.2">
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

        {showTowns && (
          <g>
            {locations.map((location) => {
              const x = location.coordinates.x * 10;
              const y = location.coordinates.y * 8;
              return (
                <g key={location.city}>
                  <circle className={tones.cityDot} cx={x} cy={y} opacity="0.75" r="3.6" />
                  <text
                    className={tones.cityLabel}
                    fontSize="11"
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

      {listings.map((listing) => {
        const point = pointForListing(listing);
        const selected = listing.id === activeId;
        return (
          <button
            aria-label={`${listing.title}, ${formatPeso(listing.price)}, ${listingLocation(listing)}`}
            aria-pressed={selected}
            className={cn(
              'absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2',
              showLabels ? 'px-2.5 py-1 text-label-sm' : 'grid size-7 place-items-center p-0',
              selected
                ? 'z-20 scale-110 border-warm-sand bg-primary text-on-primary'
                : 'border-white/90 bg-surface/95 text-primary hover:bg-surface-low',
            )}
            key={listing.id}
            onClick={() => onSelect(listing.id)}
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            title={`${listing.title} · ${formatPeso(listing.price)}`}
            type="button"
          >
            {showLabels ? (
              formatCompactPeso(listing.price)
            ) : (
              <span className={cn('size-2.5 rounded-full', PROPERTY_DOT[listing.propertyType])} />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function DetailMapFallback({ listing, className }: { listing: Listing; className?: string }) {
  const { theme } = useTheme();
  const tones = MAP_TONES[theme].terrain;

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-surface-container', className)}>
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 900 500"
      >
        <path
          className={tones.ocean}
          d="M-40 55C110 5 215 40 307 92c98 56 198 40 287-19 96-64 200-59 352 9v464H-40V55Z"
        />
        <path
          className={tones.island}
          d="M-40 280c104-57 203-59 286-17 85 43 158 51 244 7 98-49 190-58 313-11 53 20 98 25 137 16v245H-40V280Z"
        />
        <path
          className={`${tones.inner} opacity-70`}
          d="M541 74c68-30 142-35 217-6 49 19 84 47 122 48v155c-80 26-143 21-202-10-65-34-134-31-192-62-52-28-45-95 55-125Z"
        />
        <path
          className={`${tones.inner} opacity-60`}
          d="M-20 420c74-38 149-35 209 5 65 44 141 50 224 12 36-17 71-24 107-20v103H-20v-100Z"
        />
        <g className={tones.contour} fill="none" strokeWidth="1">
          <path d="M12 162c79-64 163-82 246-49 65 27 119 22 180-20 80-55 181-58 288-2" />
          <path d="M-20 205c93-50 178-58 255-27 70 28 125 24 187-13 87-52 185-47 292 8 69 35 136 38 206 16" />
          <path d="M282 500c-11-88 13-160 74-217 48-45 72-96 78-168 4-56 32-99 86-131" />
          <path d="M613 500c-17-82-6-151 36-211 33-48 47-105 45-171" />
          <path d="M388 16c8 61 38 109 88 144 58 40 84 90 81 152" />
        </g>
        <path
          className={tones.river}
          d="M-20 344c86-14 153-7 212 28 51 30 108 37 172 17 82-26 148-17 204 20 59 39 133 45 222 12 49-18 91-22 130-13"
          fill="none"
          strokeLinecap="round"
          strokeWidth="13"
        />
        <path
          className={tones.road}
          d="M-20 393c77-28 146-25 207 8 65 35 130 37 195 5 82-41 161-36 236 14 61 40 134 48 218 25 37-10 69-12 96-7"
          fill="none"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <path
          className={tones.road}
          d="M125 500c27-92 79-153 156-184 65-26 106-74 123-144"
          fill="none"
          strokeLinecap="round"
          strokeWidth="3.5"
        />
        <path
          className={`${tones.province} opacity-40`}
          d="M790 500c-60-91-83-169-69-235 12-56-16-109-84-160-53-39-75-89-66-150"
          fill="none"
          strokeDasharray="7 8"
          strokeLinecap="round"
          strokeWidth="2"
        />
        <g className={tones.cityDot}>
          <circle cx="92" cy="118" r="3" />
          <circle cx="118" cy="104" r="2" />
          <circle cx="782" cy="327" r="3" />
          <circle cx="807" cy="338" r="2" />
          <circle cx="760" cy="349" r="2.5" />
          <circle cx="172" cy="414" r="2.5" />
        </g>
      </svg>

      <div className="absolute inset-0 bg-deep/10" />

      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-primary text-on-primary">
          <MapPin className="size-4" strokeWidth={2} />
        </span>
        <span className="absolute left-1/2 top-[46px] -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-label-sm font-bold text-on-primary">
          {listing.id}
        </span>
      </div>
    </div>
  );
}
