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
  { label: 'Coastal land', to: '/listings?type=Coastal%20Land' },
  { label: 'Farm & agricultural', to: '/listings?type=Agricultural%20Land,Vacant%20Land' },
  { label: 'Residential lots', to: '/listings?type=Residential%20Lot' },
  { label: 'Commercial parcels', to: '/listings?type=Commercial%20Lot' },
];

const COMPANY_LINKS = ['Our story', 'Meet the KSN advisors', 'The KSN standard', 'Journal'];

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
    showToast('Demo signup only — nothing was stored or sent.');
    setEmail('');
  };

  const prototypeLink = (label: string) => {
    showToast(`${label} isn't part of this prototype.`, 'info');
  };

  return (
    <footer className="relative hidden overflow-hidden bg-deep text-white lg:block">
      <TopographicLines className="absolute -right-36 -top-40 h-[680px] w-[680px] text-white/[0.045]" />
      <div className="container-wide relative py-14 sm:py-16 lg:py-20">
        <div className="flex flex-col gap-8 rounded-3xl border border-white/10 bg-surface-low/[0.04] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="max-w-md">
            <p className="eyebrow flex items-center gap-3 text-warm-sand">
              <span className="h-px w-6 bg-warm-sand/60" />
              Island notes
            </p>
            <h2 className="mt-3 font-display text-display-mobile text-white">
              Land stories, occasionally.
            </h2>
            <p className="mt-2 text-body-md leading-relaxed text-white/65">
              New parcels, local field notes, and a little island perspective. A fictional newsletter for this prototype.
            </p>
          </div>
          <form className="w-full max-w-md" onSubmit={handleSubscribe}>
            <div className="relative">
              <label className="sr-only" htmlFor="newsletter-email">
                Email address
              </label>
              <input
                className="h-12 w-full rounded-xl border border-white/15 bg-surface-low/[0.06] pl-4 pr-14 text-body-md text-white outline-none transition-colors duration-tap ease-stitch placeholder:text-white/55 focus:border-warm-sand/60 focus:ring-2 focus:ring-warm-sand/25"
                id="newsletter-email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email address"
                required
                type="email"
                value={email}
              />
              <button
                aria-label="Subscribe to island notes"
                className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-lg bg-warm-sand text-deep transition-colors duration-tap ease-stitch hover:bg-warm-sand/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand"
                type="submit"
              >
                <ArrowRight className="size-4" strokeWidth={1.9} />
              </button>
            </div>
            <p className="mt-2 px-1 text-label-sm text-white/55">No spam. Unsubscribe whenever you like.</p>
          </form>
        </div>

        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.15fr_0.8fr_0.65fr_1fr] lg:gap-12">
          <div>
            <Logo inverted />
            <p className="mt-5 max-w-[265px] text-body-md leading-relaxed text-white/60">
              A considered marketplace for land across Negros Island — from the highlands to the shore.
            </p>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map(({ icon: Icon, label }) => (
                <button
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-full border border-white/10 text-white/60 transition-colors duration-tap ease-stitch hover:border-white/25 hover:bg-surface-low/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand"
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
            <h3 className="eyebrow text-white/55">Explore</h3>
            <ul className="mt-4 space-y-3">
              {EXPLORE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link
                    className="group inline-flex items-center gap-1 text-body-md text-white/60 transition-colors duration-tap hover:text-white"
                    to={link.to}
                  >
                    {link.label}
                    <ArrowUpRight className="size-3 opacity-0 transition-opacity duration-tap group-hover:opacity-70" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="eyebrow text-white/55">Company</h3>
            <ul className="mt-4 space-y-3">
              {COMPANY_LINKS.map((label) => (
                <li key={label}>
                  <button
                    className="text-body-md text-white/60 transition-colors duration-tap hover:text-white"
                    onClick={() => prototypeLink(label)}
                    type="button"
                  >
                    {label}
                  </button>
                </li>
              ))}
              <li>
                <Link
                  className="text-body-md text-white/60 transition-colors duration-tap hover:text-white"
                  to="/guide"
                >
                  Buying guide
                </Link>
              </li>
              <li>
                <button
                  className="flex items-center gap-1 text-body-md text-warm-sand/85 transition-colors duration-tap hover:text-warm-sand"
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
            <h3 className="eyebrow text-white/55">Come say hello</h3>
            <ul className="mt-4 space-y-3.5">
              <li className="flex items-start gap-3 text-body-md leading-relaxed text-white/60">
                <MapPin className="mt-0.5 size-4 shrink-0 text-warm-sand/70" strokeWidth={1.7} />
                23 Lacson Street, Bacolod City
                <br />
                Negros Occidental
              </li>
              <li>
                <a
                  className="flex items-center gap-3 text-body-md text-white/60 transition-colors duration-tap hover:text-white"
                  href="mailto:hello@ksnland.ph"
                >
                  <Mail className="size-4 shrink-0 text-warm-sand/70" strokeWidth={1.7} />
                  hello@ksnland.ph
                </a>
              </li>
              <li>
                <a
                  className="flex items-center gap-3 text-body-md text-white/60 transition-colors duration-tap hover:text-white"
                  href="tel:+63345550100"
                >
                  <Phone className="size-4 shrink-0 text-warm-sand/70" strokeWidth={1.7} />
                  +63 34 555 0100
                </a>
              </li>
            </ul>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-label-md font-medium text-white/60">
              <span className="size-1.5 rounded-full bg-warm-sand" />
              Demo contact details · fictional, not monitored
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-label-md text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 KSN Property Finder · Fictional listings, made for demonstration.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button className="transition-colors duration-tap hover:text-white" onClick={() => prototypeLink('Privacy policy')} type="button">
              Privacy
            </button>
            <button className="transition-colors duration-tap hover:text-white" onClick={() => prototypeLink('Terms')} type="button">
              Terms
            </button>
            <span className={cn('text-white/60')}>Photography via Unsplash</span>
          </div>
        </div>

        <div aria-hidden="true" className="pointer-events-none mt-12 select-none overflow-hidden">
          <p className="whitespace-nowrap font-display text-7xl font-semibold leading-none text-white/[0.04] sm:text-8xl lg:text-9xl">
            Rooted in Negros.
          </p>
        </div>
      </div>
    </footer>
  );
}
