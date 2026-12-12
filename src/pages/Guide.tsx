import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  FileText,
  Landmark,
  MapPin,
  MessageCircle,
  ScrollText,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { listings } from '../data';
import { cn } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { buttonStyles } from '../components/Button';
import { PropertyImage } from '../components/PropertyImage';
import { Reveal } from '../components/Reveal';
import { TopographicLines } from '../components/TopographicLines';

const SECTIONS = [
  { id: 'due-diligence', label: 'Due diligence' },
  { id: 'titles', label: 'Title types' },
  { id: 'fees', label: 'Fees & taxes' },
  { id: 'purchase-path', label: 'The purchase path' },
  { id: 'questions', label: 'Questions before signing' },
];

const CHECKS = [
  {
    title: 'Certified true copy of the title',
    body: 'Pull a copy from the Registry of Deeds — not from a photocopy handed to you by the seller.',
  },
  {
    title: 'Survey plan and technical description',
    body: 'Match the lot lines, area, and boundary markers on the ground to the plan on file.',
  },
  {
    title: 'Tax declaration and arrears',
    body: 'Check the assessor\u2019s records and confirm real property taxes are paid up to date.',
  },
  {
    title: 'Zoning and land use',
    body: 'Ask the municipal planning office what the parcel is classified for — farm, residential, or otherwise.',
  },
  {
    title: 'Road access in writing',
    body: 'Confirm the right-of-way or access road is documented, not just pointed at.',
  },
  {
    title: 'Liens, annotations, and occupants',
    body: 'Read the memorandum on the title and visit in person to see who is actually on the land.',
  },
];

const TITLE_TYPES: Array<{
  name: string;
  tag: string;
  tone: string;
  description: string;
  verify: string;
  icon: LucideIcon;
}> = [
  {
    name: 'Transfer Certificate of Title (TCT)',
    tag: 'Cleanest',
    tone: 'border-forest/20 bg-forest/[0.06] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    description:
      'A Torrens title already registered to a previous owner. The most straightforward path to a clean transfer.',
    verify: 'Registry copy, seller identity, annotations, and no pending cancellation.',
    icon: ShieldCheck,
  },
  {
    name: 'Original Certificate of Title (OCT)',
    tag: 'Check history',
    tone: 'border-sun/40 bg-sun/[0.1] text-[#8A6218] dark:border-sun/30 dark:bg-sun/10 dark:text-sun',
    description:
      'The first title issued for the land. It can be valid and sellable, but the history needs a closer read.',
    verify: 'That the OCT has not been cancelled, subdivided, or superseded without an update.',
    icon: ScrollText,
  },
  {
    name: 'Tax declaration only',
    tag: 'Not a title',
    tone: 'border-clay/25 bg-clay/[0.07] text-clay dark:border-clay/30 dark:bg-clay/10 dark:text-[#E7A88D]',
    description:
      'A tax record, not proof of ownership. Buying on a tax declaration alone carries real risk.',
    verify: 'Whether a title exists at all, who the declared owner is, and any arrears.',
    icon: FileText,
  },
  {
    name: 'Free patent or CLOA',
    tag: 'Special rules',
    tone: 'border-moss/25 bg-moss/[0.07] text-moss dark:border-sage/25 dark:bg-sage/10 dark:text-sage',
    description:
      'Government-granted titles that can carry restrictions on sale, transfer, or land use.',
    verify: 'The specific restrictions, the holding period, and whether conversion is allowed.',
    icon: Landmark,
  },
];

const FEES = [
  {
    name: 'Capital gains tax',
    note: 'On the sale of real property',
    rate: '6% of price',
    payer: 'Usually seller',
  },
  {
    name: 'Documentary stamp tax',
    note: 'On the deed of sale',
    rate: '1.5% of price',
    payer: 'Usually buyer',
  },
  {
    name: 'Transfer tax',
    note: 'Local government',
    rate: '0.5–0.75%',
    payer: 'Usually buyer',
  },
  {
    name: 'Registration fee',
    note: 'Registry of Deeds',
    rate: 'Graduated',
    payer: 'Usually buyer',
  },
  {
    name: 'Notarial fee',
    note: 'Deed notarisation',
    rate: 'Negotiable',
    payer: 'Buyer or shared',
  },
  {
    name: 'Broker commission',
    note: 'Where an agent is involved',
    rate: 'By agreement',
    payer: 'Usually seller',
  },
];

const PURCHASE_STEPS = [
  {
    title: 'Agree on price',
    body: 'Put the figure and payment terms in a written offer. The seller counters or accepts — nothing is binding until the paperwork is signed.',
    detail: 'Offer sheet · earnest money terms',
  },
  {
    title: 'Reserve and verify',
    body: 'A reservation fee holds the lot while a lawyer or advisor runs the title and on-site checks. Thirty to sixty days is typical.',
    detail: 'Reservation agreement · title copy · survey plan',
  },
  {
    title: 'Settle taxes and documents',
    body: 'Capital gains, documentary stamp, transfer tax, and registration fees are settled around closing. Confirm who pays what before signing.',
    detail: 'Deed of sale · tax clearances',
  },
  {
    title: 'Pay and close',
    body: 'Full payment or financing releases the seller to sign the absolute deed of sale in front of a notary.',
    detail: 'Deed of absolute sale · notarisation',
  },
  {
    title: 'Transfer and take over',
    body: 'Register the deed, pay the remaining transfer costs, secure a new title in your name, and take possession of the land.',
    detail: 'New TCT · updated tax declaration · turnover',
  },
];

const QUESTIONS = [
  'Is the access road documented, and who maintains it?',
  'Are the boundary markers on the ground the same as the survey plan?',
  'Are there unpaid real property taxes or association dues?',
  'Is anyone living on or farming the land right now?',
  'Has the land ever flooded, eroded, or slid?',
  'Does the seller have clear authority to sell — especially for estates or shared ownership?',
];

export function Guide() {
  usePageTitle('Buying guide');
  const heroImage =
    listings.find((listing) => listing.id === 'ISL-1038')?.images[0] ?? listings[0].images[0];

  return (
    <div className="container-wide pb-16 pt-4 sm:pb-20 sm:pt-9">
      <div className="max-w-3xl">
        <p className="eyebrow text-moss dark:text-sage">The KSN field guide</p>
        <h1 className="mt-3 text-balance font-display text-[2.1rem] leading-[0.95] tracking-[-0.045em] text-ink dark:text-canvas sm:text-[3.4rem] sm:leading-[0.97]">
          Buy land, <span className="italic text-moss dark:text-sage">without the guesswork.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/50 dark:text-canvas/45 sm:mt-4 sm:text-[14px]">
          Titles, taxes, and the paperwork between a handshake and a hectare. A plain-language walk
          through what to check, what it costs, and what happens next on Negros Island.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-5">
          {[
            { icon: Clock3, label: '9 min read' },
            { icon: MapPin, label: 'Negros Island' },
            { icon: CalendarDays, label: 'Updated Dec 2026' },
          ].map(({ icon: Icon, label }) => (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1.5 text-[10px] font-semibold text-ink/50 shadow-sm dark:border-white/10 dark:bg-night-card dark:text-canvas/45"
              key={label}
            >
              <Icon className="size-3 text-moss dark:text-sage" strokeWidth={1.9} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-[1.8rem] sm:mt-8 sm:aspect-[21/9] sm:rounded-[2rem]">
        <PropertyImage alt="Farmland in Negros Occidental" src={heroImage} />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-forest-950/10 to-transparent" />
        <p className="absolute inset-x-4 bottom-4 max-w-md text-[11px] leading-relaxed text-canvas/85 sm:inset-x-6 sm:bottom-6 sm:text-[12px]">
          Due diligence starts before the deposit — walk the boundaries, then read the title.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-8 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <article className="min-w-0 space-y-10 sm:space-y-14">
          <section className="scroll-mt-24" id="due-diligence">
            <p className="eyebrow text-moss dark:text-sage">01 · Due diligence</p>
            <h2 className="mt-2 font-display text-[1.65rem] leading-[1.02] tracking-[-0.035em] text-ink dark:text-canvas sm:text-[2.1rem]">
              Check the land before you fall for it.
            </h2>
            <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/55 dark:text-canvas/45 sm:text-[13.5px]">
              A beautiful view is not a clean title. Most of the work happens in records offices and
              on foot — ideally before you pay a reservation fee.
            </p>
            <div className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-2">
              {CHECKS.map((check) => (
                <div
                  className="rounded-xl border border-ink/[0.07] bg-canvas/60 p-3.5 dark:border-white/[0.07] dark:bg-white/[0.025]"
                  key={check.title}
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun">
                      <Check className="size-2.5" strokeWidth={2.6} />
                    </span>
                    <div>
                      <p className="text-[11px] font-bold text-ink dark:text-canvas">{check.title}</p>
                      <p className="mt-1 text-[10px] leading-relaxed text-ink/45 dark:text-canvas/40">
                        {check.body}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="scroll-mt-24" id="titles">
            <p className="eyebrow text-moss dark:text-sage">02 · Title types</p>
            <h2 className="mt-2 font-display text-[1.65rem] leading-[1.02] tracking-[-0.035em] text-ink dark:text-canvas sm:text-[2.1rem]">
              Know what you're actually buying.
            </h2>
            <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/55 dark:text-canvas/45 sm:text-[13.5px]">
              Not every document that looks official is a title. These are the four you will meet
              most often in Negros, from cleanest to most careful.
            </p>
            <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2">
              {TITLE_TYPES.map(({ icon: Icon, ...title }) => (
                <div
                  className="rounded-[1.2rem] border border-ink/[0.08] bg-white p-4 shadow-card dark:border-white/[0.08] dark:bg-night-card"
                  key={title.name}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Icon className="size-4 text-moss dark:text-sage" strokeWidth={1.9} />
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em]',
                        title.tone,
                      )}
                    >
                      {title.tag}
                    </span>
                  </div>
                  <p className="mt-2.5 text-[11.5px] font-bold leading-snug text-ink dark:text-canvas">
                    {title.name}
                  </p>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-ink/45 dark:text-canvas/40">
                    {title.description}
                  </p>
                  <p className="mt-2.5 border-t border-ink/[0.06] pt-2 text-[9.5px] leading-relaxed text-ink/40 dark:border-white/[0.06] dark:text-canvas/35">
                    <span className="font-bold text-forest dark:text-sun">Verify · </span>
                    {title.verify}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="scroll-mt-24" id="fees">
            <p className="eyebrow text-moss dark:text-sage">03 · Fees &amp; taxes</p>
            <h2 className="mt-2 font-display text-[1.65rem] leading-[1.02] tracking-[-0.035em] text-ink dark:text-canvas sm:text-[2.1rem]">
              Budget beyond the asking price.
            </h2>
            <p className="mt-3 max-w-2xl text-[12.5px] leading-relaxed text-ink/55 dark:text-canvas/45 sm:text-[13.5px]">
              Closing costs typically add 3–6% on top of the price. Most are buyer-side by custom,
              but every line is negotiable — agree on it in writing.
            </p>
            <div className="mt-4 overflow-hidden rounded-[1.2rem] border border-ink/[0.08] bg-white shadow-card dark:border-white/[0.08] dark:bg-night-card sm:mt-5">
              <div className="hidden grid-cols-[1.3fr_0.7fr_0.7fr] gap-3 border-b border-ink/[0.06] bg-canvas/60 px-4 py-2.5 text-[8px] font-bold uppercase tracking-[0.12em] text-ink/35 dark:border-white/[0.06] dark:bg-white/[0.03] dark:text-canvas/30 sm:grid">
                <span>Cost</span>
                <span className="text-right">Typical rate</span>
                <span className="text-right">Usually paid by</span>
              </div>
              <ul className="divide-y divide-ink/[0.05] dark:divide-white/[0.05]">
                {FEES.map((fee) => (
                  <li
                    className="flex flex-col gap-1 px-4 py-3 sm:grid sm:grid-cols-[1.3fr_0.7fr_0.7fr] sm:items-center sm:gap-3"
                    key={fee.name}
                  >
                    <div>
                      <p className="text-[11px] font-bold text-ink dark:text-canvas">{fee.name}</p>
                      <p className="text-[9px] text-ink/35 dark:text-canvas/30">{fee.note}</p>
                    </div>
                    <p className="text-[11px] font-bold text-forest dark:text-sun sm:text-right">
                      {fee.rate}
                    </p>
                    <p className="text-[9.5px] font-semibold text-ink/45 dark:text-canvas/40 sm:text-right">
                      {fee.payer}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-2.5 flex items-start gap-1.5 text-[9px] leading-relaxed text-ink/30 dark:text-canvas/25">
              <Wallet className="mt-0.5 size-3 shrink-0" strokeWidth={1.9} />
              Indicative rates only. Confirm current figures with the assessor, Registry of Deeds,
              and your advisor before closing.
            </p>
          </section>

          <section className="scroll-mt-24" id="purchase-path">
            <p className="eyebrow text-moss dark:text-sage">04 · The purchase path</p>
            <h2 className="mt-2 font-display text-[1.65rem] leading-[1.02] tracking-[-0.035em] text-ink dark:text-canvas sm:text-[2.1rem]">
              From handshake to hectares.
            </h2>
            <ol className="mt-4 space-y-3 sm:mt-5">
              {PURCHASE_STEPS.map((step, index) => (
                <li
                  className="flex gap-3 rounded-[1.2rem] border border-ink/[0.08] bg-white p-4 shadow-card dark:border-white/[0.08] dark:bg-night-card"
                  key={step.title}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest/[0.07] font-display text-[12px] text-forest dark:bg-sun/10 dark:text-sun">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12px] font-bold text-ink dark:text-canvas">{step.title}</p>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-ink/45 dark:text-canvas/40">
                      {step.body}
                    </p>
                    <p className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink/30 dark:text-canvas/25">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="scroll-mt-24" id="questions">
            <p className="eyebrow text-moss dark:text-sage">05 · Questions before signing</p>
            <h2 className="mt-2 font-display text-[1.65rem] leading-[1.02] tracking-[-0.035em] text-ink dark:text-canvas sm:text-[2.1rem]">
              The six questions that save deals.
            </h2>
            <ul className="mt-4 space-y-2.5 sm:mt-5">
              {QUESTIONS.map((question) => (
                <li className="flex items-start gap-2.5" key={question}>
                  <CircleHelp
                    className="mt-0.5 size-3.5 shrink-0 text-clay dark:text-[#E7A88D]"
                    strokeWidth={1.9}
                  />
                  <p className="text-[11.5px] leading-relaxed text-ink/60 dark:text-canvas/50">
                    {question}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[10px] leading-relaxed text-ink/35 dark:text-canvas/30">
              Anything that cannot be answered in writing deserves a pause — and a second opinion.
            </p>
          </section>

          <Reveal>
            <section className="relative overflow-hidden rounded-[1.6rem] bg-forest-950 p-5 text-canvas shadow-card sm:p-8">
              <TopographicLines className="absolute -right-24 -top-28 h-[380px] w-[380px] text-white/[0.05]" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <p className="eyebrow text-sage">Walk it with someone local</p>
                  <h2 className="mt-2 font-display text-[1.5rem] leading-[1.05] tracking-[-0.03em] sm:text-[1.8rem]">
                    See the titles, then see the land.
                  </h2>
                  <p className="mt-2 text-[11px] leading-relaxed text-canvas/50">
                    Shortlist a parcel and we will pair you with an advisor who knows the barangay.
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <Link className={buttonStyles('white', 'md')} to="/listings">
                    Browse parcels
                    <ArrowRight className="size-3.5" strokeWidth={1.9} />
                  </Link>
                  <Link
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/15 px-4 text-[11px] font-bold text-canvas/75 transition hover:border-white/30 hover:bg-white/[0.06] hover:text-canvas"
                    to="/messages"
                  >
                    <MessageCircle className="size-3.5" strokeWidth={1.9} />
                    Ask an advisor
                  </Link>
                </div>
              </div>
            </section>
          </Reveal>
        </article>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <nav
              aria-label="On this page"
              className="rounded-[1.2rem] border border-ink/[0.08] bg-white p-5 shadow-card dark:border-white/[0.08] dark:bg-night-card"
            >
              <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-ink/35 dark:text-canvas/30">
                On this page
              </p>
              <ul className="mt-3 space-y-2.5">
                {SECTIONS.map((section, index) => (
                  <li key={section.id}>
                    <a
                      className="flex items-center gap-2 text-[11px] font-semibold text-ink/55 transition hover:text-forest dark:text-canvas/50 dark:hover:text-sun"
                      href={`#${section.id}`}
                    >
                      <span className="text-[9px] font-bold text-ink/25 dark:text-canvas/20">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-ink/[0.06] pt-3 text-[8.5px] leading-relaxed text-ink/30 dark:border-white/[0.06] dark:text-canvas/25">
                A general guide, not legal advice. Engage a lawyer for your actual transaction.
              </p>
            </nav>
          </div>
        </aside>
      </div>
    </div>
  );
}
