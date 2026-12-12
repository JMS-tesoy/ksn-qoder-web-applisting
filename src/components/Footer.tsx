import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Facebook, Instagram, Linkedin, Mail, MapPin, Phone } from 'lucide-react';
import { cn } from '../lib/utils';
import { useSellerModal } from '../context/SellerModalContext';
import { useToast } from '../context/ToastContext';
import { Logo } from './Logo';
import { TopographicLines } from './TopographicLines';

const EXPLORE_LINKS = [
  { label: 'All land', to: '/listings' },
  { label: 'Beachfront land', to: '/listings?type=Beachfront' },
  { label: 'Farm & orchard', to: '/listings?type=Farm%20Lot,Agricultural%20Land' },
  { label: 'Hillside views', to: '/listings?type=Hillside%20Lot' },
  { label: 'Commercial parcels', to: '/listings?type=Commercial%20Lot' },
];

const COMPANY_LINKS = ['Our story', 'Meet the advisors', 'The KSN standard', 'Journal'];

const SOCIALS = [
  { label: 'Instagram', icon: Instagram },
  { label: 'Facebook', icon: Facebook },
  { label: 'LinkedIn', icon: Linkedin },
];

export function Footer() {
  const { showToast } = useToast();
  const { openSellerModal } = useSellerModal();
  const [email, setEmail] = useState('');

  const handleSubscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    showToast("You're on the list. Welcome to island notes.");
    setEmail('');
  };

  const prototypeLink = (label: string) => {
    showToast(`${label} isn't part of this prototype.`, 'info');
  };

  return (
    <footer className="relative hidden overflow-hidden bg-forest-950 text-canvas lg:block">
      <TopographicLines className="absolute -right-36 -top-40 h-[680px] w-[680px] text-white/[0.045]" />
      <div className="container-wide relative py-14 sm:py-16 lg:py-20">
        <div className="flex flex-col gap-8 rounded-[1.75rem] border border-white/[0.09] bg-white/[0.035] p-6 backdrop-blur-sm sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-md">
            <p className="eyebrow flex items-center gap-3 text-sage">
              <span className="h-px w-6 bg-sun/60" />
              Island notes
            </p>
            <h2 className="mt-3 font-display text-[1.9rem] leading-[1.05] tracking-[-0.035em] text-canvas sm:text-[2.2rem]">
              Land stories, occasionally.
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-canvas/50">
              New parcels, local field notes, and a little island perspective. Once a month, never noise.
            </p>
          </div>
          <form className="w-full max-w-md" onSubmit={handleSubscribe}>
            <div className="relative">
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                className="h-14 w-full rounded-full border border-white/15 bg-white/[0.06] pl-5 pr-16 text-sm text-canvas outline-none transition placeholder:text-canvas/35 focus:border-sun/50 focus:bg-white/[0.08] focus:ring-4 focus:ring-sun/[0.06]"
                id="newsletter-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email address"
                required
                type="email"
                value={email}
              />
              <button
                aria-label="Subscribe to island notes"
                className="absolute right-1.5 top-1.5 grid size-11 place-items-center rounded-full bg-canvas text-forest transition hover:bg-sun hover:text-forest-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
                type="submit"
              >
                <ArrowRight className="size-4" strokeWidth={1.9} />
              </button>
            </div>
            <p className="mt-2 px-4 text-[9.5px] text-canvas/30">No spam. Unsubscribe whenever you like.</p>
          </form>
        </div>

        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.8fr_0.65fr_1fr] lg:gap-12">
          <div>
            <Logo inverted />
            <p className="mt-5 max-w-[265px] text-[13px] leading-relaxed text-canvas/45">
              A considered marketplace for land across Negros Island — from the highlands to the shore.
            </p>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map(({ icon: Icon, label }) => (
                <button
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full border border-white/10 text-canvas/45 transition hover:border-white/25 hover:bg-white/[0.05] hover:text-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun"
                  key={label}
                  onClick={() => prototypeLink(label)}
                  type="button"
                >
                  <Icon className="size-3.5" strokeWidth={1.7} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Explore</h3>
            <ul className="mt-4 space-y-3">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    className="group inline-flex items-center gap-1 text-[13px] text-canvas/60 transition hover:text-canvas"
                    to={link.to}
                  >
                    {link.label}
                    <ArrowUpRight className="size-3 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-70" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Company</h3>
            <ul className="mt-4 space-y-3">
              {COMPANY_LINKS.map((label) => (
                <li key={label}>
                  <button
                    className="text-[13px] text-canvas/60 transition hover:text-canvas"
                    onClick={() => prototypeLink(label)}
                    type="button"
                  >
                    {label}
                  </button>
                </li>
              ))}
              <li>
                <Link
                  className="text-[13px] text-canvas/60 transition hover:text-canvas"
                  to="/guide"
                >
                  Buying guide
                </Link>
              </li>
              <li>
                <button
                  className="flex items-center gap-1 text-[13px] text-sun/85 transition hover:text-sun"
                  onClick={openSellerModal}
                  type="button"
                >
                  List your land
                  <ArrowUpRight className="size-3" />
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-canvas/35">Come say hello</h3>
            <ul className="mt-4 space-y-3.5">
              <li className="flex items-start gap-3 text-[13px] leading-relaxed text-canvas/55">
                <MapPin className="mt-0.5 size-4 shrink-0 text-sage/80" strokeWidth={1.7} />
                23 Lacson Street, Bacolod City
                <br />
                Negros Occidental
              </li>
              <li>
                <a
                  className="flex items-center gap-3 text-[13px] text-canvas/55 transition hover:text-canvas"
                  href="mailto:hello@ksnland.ph"
                >
                  <Mail className="size-4 shrink-0 text-sage/80" strokeWidth={1.7} />
                  hello@ksnland.ph
                </a>
              </li>
              <li>
                <a
                  className="flex items-center gap-3 text-[13px] text-canvas/55 transition hover:text-canvas"
                  href="tel:+63345550100"
                >
                  <Phone className="size-4 shrink-0 text-sage/80" strokeWidth={1.7} />
                  +63 34 555 0100
                </a>
              </li>
            </ul>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-medium text-canvas/40">
              <span className="size-1.5 rounded-full bg-[#83B389]" />
              Advisors online · Mon–Sat, 9–6
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-[10px] text-canvas/30 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 KSN Land Co. · Fictional listings, made for demonstration.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button className="transition hover:text-canvas/60" onClick={() => prototypeLink('Privacy policy')} type="button">
              Privacy
            </button>
            <button className="transition hover:text-canvas/60" onClick={() => prototypeLink('Terms')} type="button">
              Terms
            </button>
            <span className={cn('text-canvas/25')}>Photography via Unsplash</span>
          </div>
        </div>

        <div aria-hidden="true" className="pointer-events-none mt-12 select-none overflow-hidden">
          <p className="whitespace-nowrap font-display text-[clamp(4.2rem,12vw,11rem)] leading-[0.7] tracking-[-0.065em] text-white/[0.035]">
            Rooted in Negros.
          </p>
        </div>
      </div>
    </footer>
  );
}
