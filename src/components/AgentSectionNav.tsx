import { NavLink } from 'react-router-dom';
import {
  CreditCard,
  Inbox,
  LayoutDashboard,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';

const LINKS: Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: '/agent', label: 'Workspace', icon: LayoutDashboard, end: true },
  { to: '/agent/leads', label: 'Leads', icon: Inbox },
  { to: '/agent/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/agent/billing', label: 'Billing', icon: CreditCard },
  { to: '/agent/boosts', label: 'Boosts', icon: Rocket },
];

export function AgentSectionNav({ className }: { className?: string }) {
  return (
    <nav
      aria-label="Agent workspace sections"
      className={cn(
        '-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0',
        className,
      )}
    >
      {LINKS.map(({ to, label, icon: Icon, end }) => (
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
          <Icon className="size-3.5" strokeWidth={1.9} />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
