import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Briefcase,
  ChevronRight,
  FileCheck2,
  Handshake,
  Heart,
  Inbox,
  LogOut,
  MessageCircle,
  Plus,
  Scale,
  Settings2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useLeads } from '../../context/LeadsContext';
import { useMessages } from '../../context/MessagesContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useOffers } from '../../context/OffersContext';
import { useReservations } from '../../context/ReservationsContext';
import { useSellerModal } from '../../context/SellerModalContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../Button';

export function MobileAccountMenu() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { count } = useFavorites();
  const { unreadCount: messageCount } = useMessages();
  const { unreadCount: notificationCount } = useNotifications();
  const { activeCount: reservationCount } = useReservations();
  const { activeCount: offerCount } = useOffers();
  const { newCount: leadCount } = useLeads();
  const { openSellerModal } = useSellerModal();
  const { showToast } = useToast();

  const links: Array<{ label: string; to: string; icon: LucideIcon; count?: number }> = [
    { label: 'Messages', to: '/messages', icon: MessageCircle, count: messageCount },
    { label: 'Notifications', to: '/notifications', icon: Bell, count: notificationCount },
    { label: 'Reservations', to: '/reservations', icon: FileCheck2, count: reservationCount },
    { label: 'Offers', to: '/offers', icon: Handshake, count: offerCount },
    { label: 'Agent workspace', to: '/agent', icon: Briefcase },
    { label: 'Leads inbox', to: '/agent/leads', icon: Inbox, count: leadCount },
    { label: 'Compare lots', to: '/compare', icon: Scale },
    { label: 'Saved parcels', to: '/favorites', icon: Heart, count },
    { label: 'Buying guide', to: '/guide', icon: BookOpen },
    { label: 'Preferences', to: '/account?tab=preferences', icon: Settings2 },
  ];

  const handleSignOut = () => {
    signOut();
    showToast('Signed out. Your session activity remains in this browser tab.');
    navigate('/');
  };

  return (
    <div className="lg:hidden">
      <div className="overflow-hidden rounded-2xl border border-ink/[0.08] bg-white shadow-card dark:border-white/[0.08] dark:bg-night-card">
        <p className="border-b border-ink/[0.06] px-4 py-2.5 text-[9px] font-bold uppercase tracking-[0.13em] text-ink/35 dark:border-white/[0.06] dark:text-canvas/30">
          More in your workspace
        </p>
        <ul className="divide-y divide-ink/[0.05] dark:divide-white/[0.05]">
          {links.map(({ label, to, icon: Icon, count: badgeCount }) => (
            <li key={label}>
              <Link
                className="flex min-h-[44px] items-center gap-3 px-4 py-2.5 text-[12px] font-semibold text-ink/65 transition-colors hover:bg-canvas hover:text-ink dark:text-canvas/60 dark:hover:bg-white/[0.03] dark:hover:text-canvas"
                to={to}
              >
                <Icon className="size-4 text-ink/35 dark:text-canvas/30" strokeWidth={1.8} />
                <span className="flex-1">{label}</span>
                {Boolean(badgeCount) && (
                  <span className="grid min-w-[18px] place-items-center rounded-full bg-forest/[0.07] px-1.5 py-0.5 text-[8.5px] font-bold text-forest dark:bg-sun/10 dark:text-sun">
                    {badgeCount}
                  </span>
                )}
                <ChevronRight className="size-3.5 text-ink/25 dark:text-canvas/20" strokeWidth={1.9} />
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex gap-2">
        <Button className="flex-1" onClick={openSellerModal} size="md">
          <Plus className="size-3.5" strokeWidth={2} />
          List your land
        </Button>
        <button
          className={cn(
            'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-ink/10 px-4 text-[11px] font-semibold text-ink/50 transition hover:border-clay/30 hover:text-clay dark:border-white/10 dark:text-canvas/45 dark:hover:border-clay/30 dark:hover:text-[#E7A88D]',
          )}
          onClick={handleSignOut}
          type="button"
        >
          <LogOut className="size-3.5" strokeWidth={1.8} />
          Sign out
        </button>
      </div>
    </div>
  );
}
