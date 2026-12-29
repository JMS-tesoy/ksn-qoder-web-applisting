import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

const TABS = [
  { id: 'agents', label: 'Agent applications', to: '/admin/agents' },
  { id: 'payments', label: 'Payment review', to: '/admin/payments' },
  { id: 'verifications', label: 'Verification review', to: '/admin/verifications' },
  { id: 'requests', label: 'Land requests', to: '/admin/requests' },
] as const;

type AdminSectionTab = (typeof TABS)[number]['id'];

export function AdminSectionTabs({ active }: { active: AdminSectionTab }) {
  return (
    <nav
      aria-label="Admin sections"
      className="mt-4 inline-flex w-fit rounded-full border border-outline-variant bg-surface-low p-1 max-lg:rounded-xl max-lg:bg-surface-container"
    >
      {TABS.map((tab) => {
        const current = tab.id === active;
        return (
          <Link
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex h-8 items-center rounded-full px-3.5 text-label-md font-bold transition',
              current
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface',
            )}
            key={tab.id}
            to={tab.to}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
