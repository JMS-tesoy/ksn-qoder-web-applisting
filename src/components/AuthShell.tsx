import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from './Logo';
import { PropertyImage } from './PropertyImage';
import { TopographicLines } from './TopographicLines';

const FEATURES = [
  { number: '01', label: 'Save the parcels worth walking' },
  { number: '02', label: 'Plan private visits with a KSN advisor' },
  { number: '03', label: 'Keep every detail in one quiet place' },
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
      <div className="mx-auto grid max-w-[1200px] overflow-hidden rounded-3xl border border-outline-variant bg-surface lg:grid-cols-[0.92fr_1.08fr]">
        <aside className="relative hidden min-h-[720px] flex-col overflow-hidden bg-deep p-8 text-white lg:flex xl:p-10">
          <div className="absolute inset-0">
            <PropertyImage alt="" priority sizes="(min-width: 1024px) 50vw, 100vw" src="/images/hills-2.jpg" />
          </div>
          <div className="absolute inset-0 bg-deep/70" />
          <TopographicLines className="absolute -bottom-48 -right-48 h-[680px] w-[680px] text-white/[0.055]" />

          <div className="relative flex h-full flex-col">
            <Logo inverted />

            <div className="mt-auto max-w-[430px] pt-32">
              <p className="eyebrow flex items-center gap-3 text-warm-sand">
                <span className="h-px w-7 bg-warm-sand/70" />
                Land, with guidance
              </p>
              <p className="mt-5 font-display text-display-lg text-white">
                The island is better <span className="italic text-warm-sand">on foot.</span>
              </p>
              <p className="mt-5 max-w-sm text-body-md leading-relaxed text-white/65">
                Your account gathers the parcels you love, the visits you plan, and the advisor who
                knows the ground.
              </p>

              <div className="mt-8 space-y-0 border-y border-white/10">
                {FEATURES.map((feature) => (
                  <div
                    className="flex items-center gap-3 border-b border-white/10 py-3.5 last:border-b-0"
                    key={feature.number}
                  >
                    <span className="tabular text-label-sm font-semibold text-warm-sand/75">
                      {feature.number}
                    </span>
                    <span className="text-body-md font-medium text-white/70">{feature.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <p className="mt-12 text-label-sm leading-relaxed text-white/55">
              A prototype of KSN Property Finder. Listing details are illustrative; accounts, saved
              lots, visits, and messages are stored in your KSN account.
            </p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col p-6 sm:p-10 lg:p-12 xl:p-14">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Logo />
            <span className="rounded-full border border-outline-variant bg-surface-container px-2.5 py-1 text-label-sm font-semibold uppercase text-primary">
              UI prototype
            </span>
          </div>
          <div className="my-auto w-full max-w-[480px] self-center">{children}</div>
          <p className="mt-8 text-center text-label-sm leading-relaxed text-on-surface-variant lg:hidden">
            Accounts are stored securely in your KSN account. Verification stays a demo.
          </p>
        </div>
      </div>
    </section>
  );
}
