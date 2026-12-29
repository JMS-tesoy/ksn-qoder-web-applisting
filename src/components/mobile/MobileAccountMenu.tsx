import { Link, useNavigate } from 'react-router-dom';
import {
  BadgeCheck,
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Handshake,
  Heart,
  Inbox,
  LogOut,
  MessageCircle,
  Plus,
  Rocket,
  Scale,
  Settings2,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { hasActiveAgentAccess } from '../../lib/account';
import { ksnListTile } from '../../lib/ksnMobile';
import { avatarPublicUrl } from '../../lib/avatars';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';
import { useLeads } from '../../context/LeadsContext';
import { useMessages } from '../../context/MessagesContext';
import { useNotifications } from '../../context/NotificationsContext';
import { useOffers } from '../../context/OffersContext';
import { useReservations } from '../../context/ReservationsContext';
import { useSellerModal } from '../../context/SellerModalContext';
import { useToast } from '../../context/ToastContext';
import { useViewings } from '../../context/ViewingsContext';
import { Button } from '../Button';
import { UserAvatar } from '../UserAvatar';

export function MobileAccountMenu() {
  const navigate = useNavigate();
  const { user, isAdmin, signOut } = useAuth();
  const { count } = useFavorites();
  const { unreadCount: messageCount, advisorUnreadCount } = useMessages();
  const { agentViewings } = useViewings();
  const { unreadCount: notificationCount } = useNotifications();
  const { activeCount: reservationCount, agentReservations } = useReservations();
  const { activeCount: offerCount, agentOffers } = useOffers();
  const { newCount: leadCount } = useLeads();
  const { openSellerModal } = useSellerModal();
  const { showToast } = useToast();
  const requestedVisitCount = agentViewings.filter(
    (viewing) => viewing.status === 'requested',
  ).length;
  const offersAwaitingCount = agentOffers.filter((offer) => offer.status === 'submitted').length;
  const agentActiveReservationCount = agentReservations.filter(
    (reservation) => reservation.status !== 'cancelled' && reservation.status !== 'completed',
  ).length;
  const hasAgentAccess = hasActiveAgentAccess(user);

  const links: Array<{ label: string; to: string; icon: LucideIcon; count?: number }> = [
    { label: 'Messages', to: '/messages', icon: MessageCircle, count: messageCount },
    { label: 'Notifications', to: '/notifications', icon: Bell, count: notificationCount },
    { label: 'Reservations', to: '/reservations', icon: FileCheck2, count: reservationCount },
    { label: 'Offers', to: '/offers', icon: Handshake, count: offerCount },
    ...(hasAgentAccess
      ? [
          { label: 'Agent workspace', to: '/agent', icon: Briefcase },
          { label: 'Leads inbox', to: '/agent/leads', icon: Inbox, count: leadCount },
          { label: 'Offer review', to: '/agent/offers', icon: Handshake, count: offersAwaitingCount },
          {
            label: 'Agent reservations',
            to: '/agent/reservations',
            icon: FileCheck2,
            count: agentActiveReservationCount,
          },
          { label: 'Inquiries', to: '/agent/messages', icon: MessageCircle, count: advisorUnreadCount },
          { label: 'Visit requests', to: '/agent/visits', icon: CalendarDays, count: requestedVisitCount },
          { label: 'Verification', to: '/agent/verification', icon: ShieldCheck },
          { label: 'Billing', to: '/agent/billing', icon: CreditCard },
          { label: 'Boosts', to: '/agent/boosts', icon: Rocket },
        ]
      : []),
    ...(isAdmin
      ? [
          { label: 'Admin review', to: '/admin/agents', icon: BadgeCheck },
          { label: 'Payment review', to: '/admin/payments', icon: CreditCard },
          { label: 'Verification review', to: '/admin/verifications', icon: ShieldCheck },
          { label: 'Land requests', to: '/admin/requests', icon: ClipboardList },
        ]
      : []),
    ...(user && !hasAgentAccess
      ? [
          {
            label:
              user.agentStatus === 'none' ? 'Become an agent' : 'Agent application',
            to: '/become-agent',
            icon: ClipboardList,
          },
        ]
      : []),
    { label: 'Compare lots', to: '/compare', icon: Scale },
    { label: 'Saved', to: '/favorites', icon: Heart, count },
    { label: 'Buying guide', to: '/guide', icon: BookOpen },
    { label: 'Preferences', to: '/account?tab=preferences', icon: Settings2 },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      showToast('Signed out.');
      navigate('/');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to sign out.', 'info');
    }
  };

  return (
    <div className="lg:hidden">
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface">
        {user ? (
          <Link
            className="flex min-h-[64px] items-center gap-3 border-b border-outline-variant bg-surface-container/40 px-3.5 py-3 transition-colors hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
            to="/account?tab=profile"
          >
            <UserAvatar
              name={user.name}
              size="sm"
              src={avatarPublicUrl(user.avatarPath)}
              tone={user.avatarTone}
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-label-lg font-semibold text-on-surface">
                {user.name}
              </span>
              <span className="mt-0.5 block truncate text-label-sm text-on-surface-variant">
                {user.email}
              </span>
            </span>
            <span className="text-label-sm font-semibold text-primary">Edit profile</span>
            <ChevronRight className="size-3.5 text-on-surface-variant" strokeWidth={1.9} />
          </Link>
        ) : null}
        <p className="border-b border-outline-variant px-4 py-2.5 text-label-sm font-semibold uppercase text-on-surface-variant">
          More in your workspace
        </p>
        <ul className="divide-y divide-outline-variant">
          {links.map(({ label, to, icon: Icon, count: badgeCount }) => (
            <li key={to}>
              <Link
                className="flex min-h-[56px] items-center gap-3 px-3.5 py-2 text-body-md font-semibold text-on-surface transition-colors duration-tap ease-stitch hover:bg-surface-container"
                to={to}
              >
                <span className={ksnListTile}>
                  <Icon className="size-[18px]" strokeWidth={1.8} />
                </span>
                <span className="flex-1 truncate">{label}</span>
                {Boolean(badgeCount) && (
                  <span className="grid min-w-[20px] place-items-center rounded-full bg-primary-container px-1.5 py-0.5 text-label-sm font-bold text-on-primary-container">
                    {badgeCount}
                  </span>
                )}
                <ChevronRight className="size-4 text-on-surface-variant" strokeWidth={1.9} />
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
 'inline-flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-outline-variant bg-surface px-4 text-body-md font-semibold text-on-surface transition-colors duration-tap ease-stitch hover:bg-error-container hover:text-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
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
