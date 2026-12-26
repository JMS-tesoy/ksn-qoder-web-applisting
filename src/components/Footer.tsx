import { ArrowUpRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { hasMobileBottomBar, shouldHideTabBar } from '../lib/mobileShell';
import { useSellerModal } from '../context/SellerModalContext';
import { Logo } from './Logo';
import { TopographicLines } from './TopographicLines';

const PROPERTY_LINKS = [
  { label: 'All Properties', to: '/listings' },
  { label: 'Coastal Properties', to: '/listings?type=Coastal%20Land' },
  { label: 'Agricultural & Vacant Land', to: '/listings?type=Agricultural%20Land,Vacant%20Land' },
  { label: 'Residential Lots', to: '/listings?type=Residential%20Lot' },
  { label: 'Commercial Lots', to: '/listings?type=Commercial%20Lot' },
];

const GUIDANCE_LINKS = [
  { label: "Buyer's Guide", to: '/guide' },
  { label: 'Compare Properties', to: '/compare' },
];

const linkClass =
  'group inline-flex items-center gap-1.5 rounded-sm text-body-md text-white/70 transition-colors duration-tap ease-stitch hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2 focus-visible:ring-offset-deep';

const sectionHeadingClass = 'eyebrow text-warm-sand/90';

const linkArrowClass =
  'size-3 -translate-x-0.5 opacity-0 transition duration-tap ease-stitch group-hover:translate-x-0 group-hover:opacity-70 group-focus-visible:translate-x-0 group-focus-visible:opacity-70';

export function Footer() {
  const { pathname, search } = useLocation();
  const { openSellerModal } = useSellerModal();
  const hideTabBar = shouldHideTabBar(pathname, search);
  const bottomBar = hasMobileBottomBar(pathname);

  return (
    <footer className="relative overflow-hidden bg-deep text-white">
      <TopographicLines className="absolute -right-24 -top-32 h-[520px] w-[520px] text-white/[0.05] sm:-right-36 sm:-top-40 sm:h-[680px] sm:w-[680px]" />
      <div
        className={cn(
          'container-wide relative pt-12 sm:pt-16 lg:pt-20',
          bottomBar
            ? 'pb-[calc(9.5rem+env(safe-area-inset-bottom))] lg:pb-16'
            : hideTabBar
              ? 'pb-8 sm:pb-10 lg:pb-16'
              : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-16',
        )}
      >
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-16">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2 focus-visible:ring-offset-deep"
              inverted
            />
            <p className="mt-6 max-w-sm text-body-md leading-relaxed text-white/70">
              Discover land opportunities across Negros Island, with property listings to help you
              explore and compare your options.
            </p>
          </div>

          <nav aria-label="Explore properties">
            <h3 className={sectionHeadingClass}>Explore Properties</h3>
            <ul className="mt-5 space-y-3.5">
              {PROPERTY_LINKS.map((link) => (
                <li key={link.label}>
                  <Link className={linkClass} to={link.to}>
                    {link.label}
                    <ArrowUpRight aria-hidden="true" className={linkArrowClass} strokeWidth={2} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Buying and selling">
            <h3 className={sectionHeadingClass}>Buying &amp; Selling</h3>
            <ul className="mt-5 space-y-3.5">
              {GUIDANCE_LINKS.map((link) => (
                <li key={link.label}>
                  <Link className={linkClass} to={link.to}>
                    {link.label}
                    <ArrowUpRight aria-hidden="true" className={linkArrowClass} strokeWidth={2} />
                  </Link>
                </li>
              ))}
              <li>
                <button
                  className="group inline-flex items-center gap-1.5 rounded-sm text-body-md text-warm-sand/90 transition-colors duration-tap ease-stitch hover:text-warm-sand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2 focus-visible:ring-offset-deep"
                  onClick={openSellerModal}
                  type="button"
                >
                  List Your Property
                  <ArrowUpRight aria-hidden="true" className="size-3" strokeWidth={2} />
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-label-md text-white/65 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:gap-6 lg:mt-16">
          <p>© 2026 KSN Property Finder. All rights reserved.</p>
          <p className="max-w-md text-pretty sm:text-right">
            Property photos are seller-supplied. Listing details are not independently verified.
          </p>
        </div>

        <div aria-hidden="true" className="pointer-events-none mt-10 select-none overflow-hidden sm:mt-12">
          <p className="whitespace-nowrap font-display text-[clamp(2.25rem,8.5vw,8rem)] font-semibold leading-none tracking-tight text-white/[0.04]">
            Rooted in Negros.
          </p>
        </div>
      </div>
    </footer>
  );
}
