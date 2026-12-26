import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Heart,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from './Logo';
import { PropertyImage } from './PropertyImage';
import { TopographicLines } from './TopographicLines';

const FEATURES = [
  { number: '01', label: 'Save lots worth a closer look', Icon: Heart },
  { number: '02', label: 'Plan visits with a KSN advisor', Icon: CalendarDays },
  { number: '03', label: 'Keep inquiries and visit details together', Icon: MessageCircle },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <section className="container-wide pb-8 pt-3 sm:py-10 lg:py-14">
      <Link
        className="group mb-3 inline-flex items-center gap-1.5 text-label-lg font-semibold text-on-surface-variant transition-colors duration-tap ease-stitch hover:text-primary lg:hidden"
        to="/"
      >
        <ArrowLeft className="size-3.5" strokeWidth={2} />
        Back to home
      </Link>
      <div className="mx-auto grid max-w-[1200px] overflow-hidden rounded-3xl border border-outline-variant bg-surface max-lg:rounded-2xl lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden min-h-[720px] flex-col overflow-hidden bg-deep p-8 text-white lg:flex xl:p-10">
          <div className="absolute inset-0">
            <PropertyImage alt="" priority sizes="(min-width: 1024px) 50vw, 100vw" src="/images/hills-2.jpg" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/55 to-deep/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-deep/70 via-deep/15 to-transparent" />
          <div className="pointer-events-none absolute -left-24 top-1/2 size-72 -translate-y-1/2 rounded-full bg-warm-sand/10 blur-3xl" />
          <TopographicLines className="absolute -bottom-48 -right-48 h-[680px] w-[680px] text-white/[0.06]" />

          <div className="relative flex h-full flex-col">
            <div className="flex items-center justify-between gap-4">
              <Logo inverted />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-label-sm font-semibold text-white/80 backdrop-blur-md">
                <MapPin className="size-3 text-warm-sand" strokeWidth={1.9} />
                Negros Island
              </span>
            </div>

            <div className="mt-auto max-w-[440px] pt-24">
              <p className="eyebrow flex items-center gap-3 text-warm-sand">
                <span className="h-px w-7 bg-warm-sand/70" />
                Land, with guidance
              </p>
              <p className="mt-5 font-display text-display-lg leading-[1.02] text-white">
                The coast is only{' '}
                <span className="block italic text-warm-sand">the beginning.</span>
              </p>
              <p className="mt-5 max-w-sm text-body-md leading-relaxed text-white/70">
                Explore land across Negros Island — coastal lots, hillside parcels, farmland, and
                residential lots, each shaped by the island&apos;s landscape.
              </p>
              <div className="mt-7">
                <Link
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-warm-sand px-5 text-label-lg font-bold text-deep transition-colors duration-tap ease-stitch hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-deep"
                  to="/listings"
                >
                  Browse land listings
                  <ArrowRight
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
                    strokeWidth={1.9}
                  />
                </Link>
              </div>

              <ol className="mt-7 space-y-2.5">
                {FEATURES.map(({ number, label, Icon }) => (
                  <li
                    className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-3 backdrop-blur-md transition-colors duration-300 hover:border-warm-sand/30 hover:bg-white/[0.1]"
                    key={number}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warm-sand text-deep">
                      <Icon className="size-4" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1 text-body-md font-medium leading-snug text-white/90">
                      {label}
                    </span>
                    <span className="tabular shrink-0 text-label-sm font-semibold text-white/30">
                      {number}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-8 flex items-start gap-2.5 rounded-xl border border-white/10 bg-deep/35 p-3 backdrop-blur-sm">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-warm-sand/80" strokeWidth={1.9} />
              <p className="text-label-sm leading-relaxed text-white/60">
                Listings are seller-advertised and not independently verified. Confirm titles,
                boundaries, and access directly before purchase.
              </p>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-5 sm:p-10 lg:p-12 xl:p-14">
          <div className="mb-6 flex items-center justify-between gap-3 sm:mb-8 lg:hidden">
            <Logo />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-container px-2.5 py-1 text-label-sm font-semibold text-on-primary-container">
              <MapPin className="size-3" strokeWidth={1.9} />
              Negros Island
            </span>
          </div>
          <div className="my-auto w-full max-w-[480px] self-center">{children}</div>
          <p className="mt-7 text-center text-label-sm leading-relaxed text-on-surface-variant lg:hidden">
            Listings are seller-advertised and not independently verified.
          </p>
        </div>
      </div>
    </section>
  );
}
