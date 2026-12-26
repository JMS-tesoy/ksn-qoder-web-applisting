import { NavLink } from 'react-router-dom';
import {
  CalendarDays,
  CreditCard,
  FileCheck2,
  Handshake,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';
import { useMessages } from '../context/MessagesContext';
import { useOffers } from '../context/OffersContext';
import { useReservations } from '../context/ReservationsContext';
import { useViewings } from '../context/ViewingsContext';

const LINKS: Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: '/agent', label: 'Workspace', icon: LayoutDashboard, end: true },
  { to: '/agent/leads', label: 'Leads', icon: Inbox },
  { to: '/agent/offers', label: 'Offers', icon: Handshake },
  { to: '/agent/reservations', label: 'Reservations', icon: FileCheck2 },
  { to: '/agent/messages', label: 'Inquiries', icon: MessageCircle },
  { to: '/agent/visits', label: 'Visits', icon: CalendarDays },
  { to: '/agent/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/agent/billing', label: 'Billing', icon: CreditCard },
  { to: '/agent/boosts', label: 'Boosts', icon: Rocket },
];

export function AgentSectionNav({ className }: { className?: string }) {
  const { advisorUnreadCount } = useMessages();
  const { agentViewings } = useViewings();
  const { agentOffers } = useOffers();
  const { agentReservations } = useReservations();
  const requestedCount = agentViewings.filter((viewing) => viewing.status === 'requested').length;
  const offersAwaitingCount = agentOffers.filter((offer) => offer.status === 'submitted').length;
  const activeReservationCount = agentReservations.filter(
    (reservation) => reservation.status !== 'cancelled' && reservation.status !== 'completed',
  ).length;
  const badges: Record<string, number> = {
    '/agent/messages': advisorUnreadCount,
    '/agent/visits': requestedCount,
    '/agent/offers': offersAwaitingCount,
    '/agent/reservations': activeReservationCount,
  };

  return (
    <nav
      aria-label="Agent workspace sections"
      className={cn(
        '-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0',
        className,
      )}
    >
      {LINKS.map(({ to, label, icon: Icon, end }) => {
        const badge = badges[to] ?? 0;
        return (
          <NavLink
            className={({ isActive }) =>
              cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-label-md font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                isActive
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-outline-variant text-on-surface-variant hover:border-primary/30 hover:text-primary',
              )
            }
            end={end}
            key={to}
            to={to}
          >
            {({ isActive }) => (
              <>
                <Icon className="size-3.5" strokeWidth={1.9} />
                {label}
                {badge > 0 && (
                  <span
                    aria-label={`${badge} ${badge === 1 ? 'item' : 'items'} needing attention`}
                    className={cn(
                      'grid min-w-[16px] place-items-center rounded-full px-1 text-label-sm font-bold leading-none',
                      isActive
                        ? 'bg-surface-low/20 text-white'
                        : 'bg-tertiary text-on-tertiary',
                    )}
                  >
                    {badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}
