const SECTION_META: Record<string, { title: string; backTo?: string }> = {
  '/': { title: '' },
  '/favorites': { title: 'Saved parcels' },
  '/visits': { title: 'My visits' },
  '/reservations': { title: 'Reservations' },
  '/offers': { title: 'Your offers' },
  '/messages': { title: 'Messages' },
  '/notifications': { title: 'Notifications' },
  '/compare': { title: 'Compare lots' },
  '/guide': { title: 'Buying guide' },
  '/account': { title: 'Account' },
  '/become-agent': { title: 'Agent application', backTo: '/account' },
  '/agent': { title: 'Agent workspace' },
  '/agent/leads': { title: 'Leads inbox', backTo: '/agent' },
  '/agent/offers': { title: 'Offer review', backTo: '/agent' },
  '/agent/reservations': { title: 'Agent reservations', backTo: '/agent' },
  '/agent/visits': { title: 'Visit requests', backTo: '/agent' },
  '/agent/messages': { title: 'Inquiries', backTo: '/agent' },
  '/agent/verification': { title: 'Verification', backTo: '/agent' },
  '/agent/billing': { title: 'Billing', backTo: '/agent' },
  '/agent/boosts': { title: 'Boosts', backTo: '/agent' },
  '/admin/agents': { title: 'Agent applications', backTo: '/account' },
  '/admin/payments': { title: 'Payment review', backTo: '/account' },
  '/admin/verifications': { title: 'Verification review', backTo: '/account' },
  '/admin/requests': { title: 'Land requests', backTo: '/account' },
};

const AUTH_PATHS = new Set([
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/confirm-email',
]);

export function shouldHideAppHeader(pathname: string) {
  if (AUTH_PATHS.has(pathname)) return true;
  if (pathname === '/') return true;
  if (/^\/listings\/[^/]+$/.test(pathname)) return true;
  return false;
}

export function mobileHeaderMeta(pathname: string) {
  if (/^\/listings\/[^/]+$/.test(pathname)) return { title: 'Listing', backTo: '/' };
  if (/^\/reservations\/[^/]+$/.test(pathname)) {
    return { title: 'Reservation', backTo: '/reservations' };
  }
  if (/^\/offers\/[^/]+$/.test(pathname)) return { title: 'Offer', backTo: '/offers' };
  return SECTION_META[pathname] ?? { title: 'Page not found', backTo: '/' };
}

export function hasMobileBottomBar(pathname: string) {
  return /^\/listings\/[^/]+$/.test(pathname);
}

export function shouldHideTabBar(pathname: string, search = '') {
  if (AUTH_PATHS.has(pathname)) return true;
  if (/^\/listings\/[^/]+$/.test(pathname)) return true;
  if (
    (pathname === '/messages' || pathname === '/agent/messages') &&
    new URLSearchParams(search).has('thread')
  ) {
    return true;
  }
  return false;
}
