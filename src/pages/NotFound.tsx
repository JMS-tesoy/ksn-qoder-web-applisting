import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Compass, MapPin } from 'lucide-react';
import { buttonStyles } from '../components/Button';
import { TopographicLines } from '../components/TopographicLines';
import { usePageTitle } from '../lib/usePageTitle';

export function NotFound() {
  usePageTitle('Off the map');

  return (
    <div className="container-wide py-10 sm:py-14">
      <div className="relative overflow-hidden rounded-3xl bg-deep px-6 py-12 text-white  sm:rounded-3xl sm:px-12 sm:py-16 lg:px-16 lg:py-20">
        <TopographicLines className="absolute -right-40 -top-52 h-[780px] w-[780px] text-white/[0.055]" />
        <div className="absolute inset-0 bg-deep/50" />

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-warm-sand/70" />
              <p className="eyebrow text-warm-sand">404 · Off the map</p>
            </div>
            <h1 className="mt-5 font-display text-display-lg font-normal   text-white">
              This trail ends
              <br />
              <span className="italic text-warm-sand">before the land.</span>
            </h1>
            <p className="mt-5 max-w-md text-body-md leading-relaxed text-white/60 sm:text-body-md">
              The page you are looking for has moved, sold, or never quite existed. Head back to the
              collection and keep walking — the island is full of better corners.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link className={buttonStyles('white', 'lg')} to="/">
                <ArrowLeft className="size-4" strokeWidth={1.8} />
                Back to home
              </Link>
              <Link
                className="inline-flex h-[52px] items-center justify-center gap-2 rounded-xl border border-white/20 px-6 text-body-md font-semibold text-white/80 transition hover:border-white/40 hover:bg-surface-low/[0.06] hover:text-white"
                to="/listings"
              >
                Browse listings
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Link>
            </div>
          </div>

          <div className="relative mx-auto hidden aspect-square w-full max-w-[340px] lg:block">
            <div className="absolute inset-0 rounded-full border border-white/10" />
            <div className="absolute inset-[11%] rounded-full border border-dashed border-white/15" />
            <div className="absolute inset-[27%] rounded-full border border-white/[0.08]" />
            <div className="absolute left-1/2 top-0 size-2 -translate-x-1/2 rounded-full bg-warm-sand" />
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center">
                <p className="font-display text-display-lg leading-none  text-white/15">
                  404
                </p>
                <div className="mx-auto -mt-4 grid size-12 place-items-center rounded-full bg-warm-sand text-primary ">
                  <MapPin className="size-5" strokeWidth={2} />
                </div>
                <p className="mt-3 text-label-sm font-bold uppercase  text-white/60">
                  Position unknown
                </p>
              </div>
            </div>
            <div className="absolute right-[8%] top-[24%] flex items-center gap-1.5 rounded-full border border-white/15 bg-surface-low/[0.06] px-3 py-1.5 text-label-sm font-semibold text-white/60 ">
              <Compass className="size-3" strokeWidth={1.8} />
              Keep exploring
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
