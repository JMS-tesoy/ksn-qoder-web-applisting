import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from './Logo';
import { PropertyImage } from './PropertyImage';
import { TopographicLines } from './TopographicLines';

const FEATURES = [
  { number: '01', label: 'Save the parcels worth walking' },
  { number: '02', label: 'Plan private viewings with an advisor' },
  { number: '03', label: 'Keep every detail in one quiet place' },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <section className="container-wide pb-8 pt-3 sm:py-10 lg:py-14">
      <Link
        className="group mb-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink/45 transition hover:text-forest dark:text-canvas/40 dark:hover:text-sun lg:hidden"
        to="/"
      >
        <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" strokeWidth={2} />
        Back to home
      </Link>
      <div className="mx-auto grid max-w-[1200px] overflow-hidden rounded-[1.6rem] border border-ink/[0.07] bg-white shadow-card dark:border-white/[0.07] dark:bg-night-card lg:grid-cols-[0.92fr_1.08fr] lg:rounded-[2.2rem]">
        <aside className="relative hidden min-h-[720px] flex-col overflow-hidden bg-forest-950 p-8 text-canvas lg:flex xl:p-10">
          <div className="absolute inset-0">
            <PropertyImage alt="" priority src="/images/hills-2.jpg" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-forest-950/25 via-forest-950/65 to-forest-950" />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950/45 via-transparent to-forest-950/20" />
          <TopographicLines className="absolute -bottom-48 -right-48 h-[680px] w-[680px] text-white/[0.055]" />

          <div className="relative flex h-full flex-col">
            <Logo inverted />

            <div className="mt-auto max-w-[430px] pt-32">
              <p className="eyebrow flex items-center gap-3 text-sage">
                <span className="h-px w-7 bg-sun/70" />
                Land, with guidance
              </p>
              <p className="mt-5 font-display text-[clamp(2.8rem,3.9vw,4rem)] font-normal leading-[0.94] tracking-[-0.05em]">
                The island is better <span className="italic text-sage">on foot.</span>
              </p>
              <p className="mt-5 max-w-sm text-[13px] leading-relaxed text-canvas/55">
                Your account gathers the parcels you love, the visits you plan, and the advisor who
                knows the ground.
              </p>

              <div className="mt-8 space-y-0 border-y border-white/10">
                {FEATURES.map((feature) => (
                  <div
                    className="flex items-center gap-3 border-b border-white/10 py-3.5 last:border-b-0"
                    key={feature.number}
                  >
                    <span className="text-[9px] font-bold tracking-[0.16em] text-sun/75">
                      {feature.number}
                    </span>
                    <span className="text-[11.5px] font-medium text-canvas/70">{feature.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-12 text-[9.5px] leading-relaxed text-canvas/30">
              A UI prototype for KSN Land Co. Accounts and activity last only for this browser
              session.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-6 sm:p-10 lg:p-12 xl:p-14">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <span className="rounded-full border border-forest/15 bg-forest/[0.04] px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-forest dark:border-sun/20 dark:bg-sun/[0.06] dark:text-sun">
              UI prototype
            </span>
          </div>
          <div className="my-auto w-full max-w-[480px] self-center">{children}</div>
          <p className="mt-8 text-center text-[9.5px] leading-relaxed text-ink/30 dark:text-canvas/25 lg:hidden">
            Accounts are session-only. No information is stored or sent anywhere.
          </p>
        </div>
      </div>
    </section>
  );
}
