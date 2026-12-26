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
    tone: 'border-primary/30 bg-primary-container text-primary ',
    description:
 'A Torrens title already registered to a previous owner. The most straightforward path to a clean transfer.',
    verify: 'Registry copy, seller identity, annotations, and no pending cancellation.',
    icon: ShieldCheck,
  },
  {
    name: 'Original Certificate of Title (OCT)',
    tag: 'Check history',
    tone: 'border-warm-sand/60 bg-warm-sand/[0.1] text-secondary ',
    description:
 'The first title issued for the land. It can be valid and sellable, but the history needs a closer read.',
    verify: 'That the OCT has not been cancelled, subdivided, or superseded without an update.',
    icon: ScrollText,
  },
  {
    name: 'Tax declaration only',
    tag: 'Not a title',
    tone: 'border-secondary/40 bg-secondary-container text-tertiary ',
    description:
 'A tax record, not proof of ownership. Buying on a tax declaration alone carries real risk.',
    verify: 'Whether a title exists at all, who the declared owner is, and any arrears.',
    icon: FileText,
  },
  {
    name: 'Free patent or CLOA',
    tag: 'Special rules',
    tone: 'border-outline-variant bg-surface-container text-on-surface-variant ',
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
  const heroImage = '/images/island-cliff.jpg';

  return (
    <div className="container-wide pb-16 pt-4 sm:pb-20 sm:pt-9">
      <div className="max-w-3xl">
        <p className="eyebrow text-on-surface-variant ">The KSN field guide</p>
        <h1 className="mt-3 text-balance font-display text-headline-lg   text-on-surface  sm:text-display-lg">
          Buy land, <span className="italic text-on-surface-variant ">without the guesswork.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant  sm:mt-4 sm:text-body-md">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-3 py-1.5 text-label-md font-semibold text-on-surface-variant "
              key={label}
            >
              <Icon className="size-3 text-on-surface-variant " strokeWidth={1.9} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-3xl sm:mt-8 sm:aspect-[21/9] sm:rounded-3xl">
        <PropertyImage alt="Farmland in Negros Occidental" src={heroImage} />
        <div className="absolute inset-0 bg-deep/55" />
        <p className="absolute inset-x-4 bottom-4 max-w-md text-body-md leading-relaxed text-white/85 sm:inset-x-6 sm:bottom-6 sm:text-body-md">
          Due diligence starts before the deposit — walk the boundaries, then read the title.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-8 sm:mt-12 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-12">
        <article className="min-w-0 space-y-10 sm:space-y-14">
          <section className="scroll-mt-24" id="due-diligence">
            <p className="eyebrow text-on-surface-variant ">01 · Due diligence</p>
            <h2 className="mt-2 font-display text-headline-md   text-on-surface  sm:text-headline-lg">
              Check the land before you fall for it.
            </h2>
            <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant  sm:text-body-md">
              A beautiful view is not a clean title. Most of the work happens in records offices and
              on foot — ideally before you pay a reservation fee.
            </p>
            <div className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-2">
              {CHECKS.map((check) => (
                <div
                  className="rounded-xl border border-outline-variant bg-surface-container/60 p-3.5 "
                  key={check.title}
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                      <Check className="size-2.5" strokeWidth={2.6} />
                    </span>
                    <div>
                      <p className="text-body-md font-bold text-on-surface ">{check.title}</p>
                      <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant ">
                        {check.body}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="scroll-mt-24" id="titles">
            <p className="eyebrow text-on-surface-variant ">02 · Title types</p>
            <h2 className="mt-2 font-display text-headline-md   text-on-surface  sm:text-headline-lg">
              Know what you're actually buying.
            </h2>
            <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant  sm:text-body-md">
              Not every document that looks official is a title. These are the four you will meet
              most often in Negros, from cleanest to most careful.
            </p>
            <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2">
              {TITLE_TYPES.map(({ icon: Icon, ...title }) => (
                <div
                  className="rounded-2xl border border-outline-variant bg-surface-low p-4 max-lg:bg-surface "
                  key={title.name}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Icon className="size-4 text-on-surface-variant " strokeWidth={1.9} />
                    <span
                      className={cn(
 'rounded-full border px-2 py-0.5 text-label-sm font-bold uppercase ',
                        title.tone,
                      )}
                    >
                      {title.tag}
                    </span>
                  </div>
                  <p className="mt-2.5 text-body-md font-bold leading-snug text-on-surface ">
                    {title.name}
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant ">
                    {title.description}
                  </p>
                  <p className="mt-2.5 border-t border-outline-variant pt-2 text-label-sm leading-relaxed text-on-surface-variant ">
                    <span className="font-bold text-primary ">Verify · </span>
                    {title.verify}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="scroll-mt-24" id="fees">
            <p className="eyebrow text-on-surface-variant ">03 · Fees &amp; taxes</p>
            <h2 className="mt-2 font-display text-headline-md   text-on-surface  sm:text-headline-lg">
              Budget beyond the asking price.
            </h2>
            <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant  sm:text-body-md">
              Closing costs typically add 3–6% on top of the price. Most are buyer-side by custom,
              but every line is negotiable — agree on it in writing.
            </p>
            <div className="mt-4 overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-5">
              <div className="hidden grid-cols-[1.3fr_0.7fr_0.7fr] gap-3 border-b border-outline-variant bg-surface-container/60 px-4 py-2.5 text-label-sm font-bold uppercase  text-on-surface-variant    sm:grid">
                <span>Cost</span>
                <span className="text-right">Typical rate</span>
                <span className="text-right">Usually paid by</span>
              </div>
              <ul className="divide-y divide-outline-variant ">
                {FEES.map((fee) => (
                  <li
                    className="flex flex-col gap-1 px-4 py-3 sm:grid sm:grid-cols-[1.3fr_0.7fr_0.7fr] sm:items-center sm:gap-3"
                    key={fee.name}
                  >
                    <div>
                      <p className="text-body-md font-bold text-on-surface ">{fee.name}</p>
                      <p className="text-label-sm text-on-surface-variant ">{fee.note}</p>
                    </div>
                    <p className="text-body-md font-bold text-primary  sm:text-right">
                      {fee.rate}
                    </p>
                    <p className="text-label-sm font-semibold text-on-surface-variant  sm:text-right">
                      {fee.payer}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-2.5 flex items-start gap-1.5 text-label-sm leading-relaxed text-on-surface-variant ">
              <Wallet className="mt-0.5 size-3 shrink-0" strokeWidth={1.9} />
              Indicative rates only. Confirm current figures with the assessor, Registry of Deeds,
              and your KSN advisor before closing.
            </p>
          </section>

          <section className="scroll-mt-24" id="purchase-path">
            <p className="eyebrow text-on-surface-variant ">04 · The purchase path</p>
            <h2 className="mt-2 font-display text-headline-md   text-on-surface  sm:text-headline-lg">
              From handshake to hectares.
            </h2>
            <ol className="mt-4 space-y-3 sm:mt-5">
              {PURCHASE_STEPS.map((step, index) => (
                <li
                  className="flex gap-3 rounded-2xl border border-outline-variant bg-surface-low p-4 max-lg:bg-surface "
                  key={step.title}
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-container font-display text-body-md text-primary ">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-body-md font-bold text-on-surface ">{step.title}</p>
                    <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant ">
                      {step.body}
                    </p>
                    <p className="mt-1.5 text-label-sm font-semibold uppercase  text-on-surface-variant ">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="scroll-mt-24" id="questions">
            <p className="eyebrow text-on-surface-variant ">05 · Questions before signing</p>
            <h2 className="mt-2 font-display text-headline-md   text-on-surface  sm:text-headline-lg">
              The six questions that save deals.
            </h2>
            <ul className="mt-4 space-y-2.5 sm:mt-5">
              {QUESTIONS.map((question) => (
                <li className="flex items-start gap-2.5" key={question}>
                  <CircleHelp
                    className="mt-0.5 size-3.5 shrink-0 text-tertiary "
                    strokeWidth={1.9}
                  />
                  <p className="text-body-md leading-relaxed text-on-surface-variant ">
                    {question}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-label-md leading-relaxed text-on-surface-variant ">
              Anything that cannot be answered in writing deserves a pause — and a second opinion.
            </p>
          </section>

          <Reveal>
            <section className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white  sm:p-8">
              <TopographicLines className="absolute -right-24 -top-28 h-[380px] w-[380px] text-white/[0.05]" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-md">
                  <p className="eyebrow text-warm-sand">Walk it with someone local</p>
                  <h2 className="mt-2 font-display text-headline-md   sm:text-headline-md">
                    See the titles, then see the land.
                  </h2>
                  <p className="mt-2 text-body-md leading-relaxed text-white/60">
                    Save a parcel, then request a visit or ask a question from its listing page.
                    Your saved lots, visits, and messages stay in your KSN account.
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                  <Link className={buttonStyles('white', 'md')} to="/listings">
                    Browse listings
                    <ArrowRight className="size-3.5" strokeWidth={1.9} />
                  </Link>
                  <Link
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-white/15 px-4 text-body-md font-bold text-white/75 transition hover:border-white/30 hover:bg-surface-low/[0.06] hover:text-white max-lg:h-[52px] "
                    to="/messages"
                  >
                    <MessageCircle className="size-3.5" strokeWidth={1.9} />
                    Ask a KSN advisor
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
              className="rounded-2xl border border-outline-variant bg-surface-low p-5 "
            >
              <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                On this page
              </p>
              <ul className="mt-3 space-y-2.5">
                {SECTIONS.map((section, index) => (
                  <li key={section.id}>
                    <a
                      className="flex items-center gap-2 text-body-md font-semibold text-on-surface-variant transition hover:text-primary "
                      href={`#${section.id}`}
                    >
                      <span className="text-label-sm font-bold text-on-surface-variant ">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-4 border-t border-outline-variant pt-3 text-label-sm leading-relaxed text-on-surface-variant ">
                A general guide, not legal advice. Engage a lawyer for your actual transaction.
              </p>
            </nav>
          </div>
        </aside>
      </div>
    </div>
  );
}
