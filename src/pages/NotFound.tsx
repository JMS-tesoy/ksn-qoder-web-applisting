import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, MapPin } from 'lucide-react';
import { buttonStyles } from '../components/Button';
import { TopographicLines } from '../components/TopographicLines';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFound() {
  usePageTitle('Off the map');

  return (
    <div className="container-wide py-10 sm:py-14">
      <div className="relative overflow-hidden rounded-[2rem] bg-forest-950 px-6 py-12 text-canvas shadow-lift sm:rounded-[2.5rem] sm:px-12 sm:py-16 lg:px-16 lg:py-20">
        <TopographicLines className="absolute -right-40 -top-52 h-[780px] w-[780px] text-canvas/[0.055]" />
        <div className="absolute inset-0 bg-gradient-to-br from-forest-900/40 via-transparent to-forest-950/60" />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-sun/70" />
              <p className="eyebrow text-sage">404 · Off the map</p>
            </div>
            <h1 className="mt-5 font-display text-[clamp(3rem,7vw,5.6rem)] font-normal leading-[0.92] tracking-[-0.05em] text-canvas">
              This trail ends
              <br />
              <span className="italic text-sage">before the land.</span>
            </h1>
            <p className="mt-5 max-w-md text-[13.5px] leading-relaxed text-canvas/55 sm:text-sm">
              The page you are looking for has moved, sold, or never quite existed. Head back to the
              collection and keep walking — the island is full of better corners.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link className={buttonStyles('white', 'lg')} to="/">
                <ArrowLeft className="size-4" strokeWidth={1.8} />
                Back to home
              </Link>
              <Link
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full border border-canvas/20 px-6 text-sm font-semibold text-canvas/80 transition hover:border-canvas/40 hover:bg-white/[0.06] hover:text-canvas"
                to="/listings"
              >
                Browse land
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto hidden aspect-square w-full max-w-[340px] lg:block">
            <div className="absolute inset-0 rounded-full border border-canvas/10" />
            <div className="absolute inset-[11%] rounded-full border border-dashed border-canvas/15" />
            <div className="absolute inset-[27%] rounded-full border border-canvas/[0.08]" />
            <div className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-sun" />
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center">
                <p className="font-display text-[6.5rem] leading-none tracking-[-0.06em] text-canvas/15">
                  404
                </p>
                <div className="mx-auto -mt-4 grid size-12 place-items-center rounded-full bg-sun text-forest-950 shadow-lg">
                  <MapPin className="size-5" strokeWidth={2} />
                </div>
                <p className="mt-3 text-[9px] font-bold uppercase tracking-[0.22em] text-canvas/35">
                  Position unknown
                </p>
              </div>
            </div>
            <div className="absolute right-[8%] top-[24%] flex items-center gap-1.5 rounded-full border border-canvas/15 bg-white/[0.06] px-3 py-1.5 text-[9px] font-semibold text-canvas/55 backdrop-blur-sm">
              <Compass className="size-3" strokeWidth={1.8} />
              Keep exploring
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
