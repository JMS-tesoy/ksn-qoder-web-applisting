import { Compass, MapPin, Maximize2, Navigation } from 'lucide-react';
import type { Listing } from '../types';
import { useToast } from '../context/ToastContext';

interface MapPlaceholderProps {
  listing: Listing;
}

export function MapPlaceholder({ listing }: MapPlaceholderProps) {
  const { showToast } = useToast();

  return (
    <div>
      <div
        aria-label={`Approximate location of ${listing.title} in ${listing.barangay}, ${listing.city}`}
        className="relative h-[310px] overflow-hidden rounded-[1.65rem] border border-ink/[0.08] bg-[#EDE6D7] dark:border-white/[0.08] dark:bg-[#0F1D15] sm:h-[370px]"
        role="img"
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 900 500"
        >
          <path
            className="fill-[#E7DFCE] dark:fill-[#15261C]"
            d="M-40 55C110 5 215 40 307 92c98 56 198 40 287-19 96-64 200-59 352 9v464H-40V55Z"
          />
          <path
            className="fill-[#DAE3D2] dark:fill-[#1B3022]"
            d="M-40 280c104-57 203-59 286-17 85 43 158 51 244 7 98-49 190-58 313-11 53 20 98 25 137 16v245H-40V280Z"
          />
          <path
            className="fill-[#C9D8C4]/70 dark:fill-[#203828]/60"
            d="M541 74c68-30 142-35 217-6 49 19 84 47 122 48v155c-80 26-143 21-202-10-65-34-134-31-192-62-52-28-45-95 55-125Z"
          />
          <path
            className="fill-[#C9D8C4]/60 dark:fill-[#203828]/55"
            d="M-20 420c74-38 149-35 209 5 65 44 141 50 224 12 36-17 71-24 107-20v103H-20v-100Z"
          />
          <g className="stroke-[#C5B9A4] dark:stroke-[#2A3D2F]" fill="none" strokeWidth="1">
            <path d="M12 162c79-64 163-82 246-49 65 27 119 22 180-20 80-55 181-58 288-2" />
            <path d="M-20 205c93-50 178-58 255-27 70 28 125 24 187-13 87-52 185-47 292 8 69 35 136 38 206 16" />
            <path d="M282 500c-11-88 13-160 74-217 48-45 72-96 78-168 4-56 32-99 86-131" />
            <path d="M613 500c-17-82-6-151 36-211 33-48 47-105 45-171" />
            <path d="M388 16c8 61 38 109 88 144 58 40 84 90 81 152" />
          </g>
          <path
            className="stroke-[#A8C6C3] dark:stroke-[#24443F]"
            d="M-20 344c86-14 153-7 212 28 51 30 108 37 172 17 82-26 148-17 204 20 59 39 133 45 222 12 49-18 91-22 130-13"
            fill="none"
            strokeLinecap="round"
            strokeWidth="13"
          />
          <path
            className="stroke-[#FAF7EF] dark:stroke-[#2A3D2F]"
            d="M-20 393c77-28 146-25 207 8 65 35 130 37 195 5 82-41 161-36 236 14 61 40 134 48 218 25 37-10 69-12 96-7"
            fill="none"
            strokeLinecap="round"
            strokeWidth="4"
          />
          <path
            className="stroke-[#FAF7EF] dark:stroke-[#2A3D2F]"
            d="M125 500c27-92 79-153 156-184 65-26 106-74 123-144"
            fill="none"
            strokeLinecap="round"
            strokeWidth="3.5"
          />
          <path
            className="stroke-[#BC6745]/35 dark:stroke-[#DFB35F]/25"
            d="M790 500c-60-91-83-169-69-235 12-56-16-109-84-160-53-39-75-89-66-150"
            fill="none"
            strokeDasharray="7 8"
            strokeLinecap="round"
            strokeWidth="2"
          />
          <g className="fill-[#6F8368] dark:fill-[#5D795E]">
            <circle cx="92" cy="118" r="3" />
            <circle cx="118" cy="104" r="2" />
            <circle cx="782" cy="327" r="3" />
            <circle cx="807" cy="338" r="2" />
            <circle cx="760" cy="349" r="2.5" />
            <circle cx="172" cy="414" r="2.5" />
          </g>
        </svg>

        <div className="absolute inset-0 bg-gradient-to-t from-[#EDE6D7]/20 via-transparent to-white/10 dark:from-[#0F1D15]/20 dark:to-black/10" />

        <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/80 px-2.5 py-1.5 text-[9.5px] font-semibold text-ink/60 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-night-card/80 dark:text-canvas/60">
          <Navigation className="size-3" strokeWidth={1.9} />
          Approximate location
        </div>

        <div className="absolute right-3.5 top-3.5 grid size-9 place-items-center rounded-full border border-white/60 bg-white/80 text-ink/45 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-night-card/80 dark:text-canvas/40">
          <Compass className="size-4" strokeWidth={1.6} />
        </div>

        <span className="absolute left-[27%] top-[62%] text-[8px] font-bold uppercase tracking-[0.16em] text-ink/30 dark:text-canvas/20">
          {listing.city.replace(' City', '')} proper
        </span>
        <span className="absolute right-[16%] top-[36%] rotate-[-18deg] text-[8px] font-bold uppercase tracking-[0.16em] text-ink/25 dark:text-canvas/15">
          National road
        </span>
        <span className="absolute left-[66%] top-[73%] -rotate-6 text-[8px] font-medium italic text-[#6F8E8B]/80 dark:text-[#77958E]/60">
          Seasonal creek
        </span>

        <div className="absolute left-[54%] top-[46%] h-32 w-40 -translate-x-1/2 -translate-y-1/2 rotate-[-7deg] rounded-md border-2 border-dashed border-clay/60 dark:border-sun/50" />

        <div className="absolute left-[54%] top-[46%] -translate-x-1/2 -translate-y-1/2">
          <span className="absolute -inset-7 animate-ping rounded-full bg-clay/10 dark:bg-sun/10" />
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-forest text-canvas shadow-lift dark:border-night dark:bg-sun dark:text-forest-950">
            <MapPin className="size-4" strokeWidth={2} />
          </span>
          <span className="absolute left-1/2 top-[46px] -translate-x-1/2 whitespace-nowrap rounded-full bg-forest px-2.5 py-1 text-[8.5px] font-bold tracking-[0.08em] text-canvas shadow-md dark:bg-canvas dark:text-forest-950">
            {listing.id}
          </span>
        </div>

        <div className="absolute inset-x-3.5 bottom-3.5 flex items-end justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/60 bg-white/85 px-3 py-2 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-night-card/85">
            <MapPin className="size-3.5 text-clay" strokeWidth={1.9} />
            <div>
              <p className="text-[9px] font-bold tracking-[-0.01em] text-ink dark:text-canvas">
                {listing.barangay}, {listing.city}
              </p>
              <p className="mt-0.5 text-[8px] text-ink/40 dark:text-canvas/35">
                {listing.province}
              </p>
            </div>
          </div>
          <button
            aria-label="Expand map"
            className="grid size-9 place-items-center rounded-full border border-white/60 bg-white/85 text-ink/55 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-ink dark:border-white/10 dark:bg-night-card/85 dark:text-canvas/55 dark:hover:bg-night-raised dark:hover:text-canvas"
            onClick={() => showToast('The interactive map is a visual placeholder in this prototype.', 'info')}
            type="button"
          >
            <Maximize2 className="size-3.5" strokeWidth={1.9} />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-ink/35 dark:text-canvas/30">
        <p>
          {listing.city}, {listing.province}
        </p>
        <p className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-clay" />
          Boundaries indicative only
        </p>
      </div>
    </div>
  );
}
