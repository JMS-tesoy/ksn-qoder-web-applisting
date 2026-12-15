const SECTION_META: Record<string, { title: string; backTo?: string }> = {
  '/': { title: '' },
  '/listings': { title: 'Explore land' },
  '/favorites': { title: 'Saved parcels' },
  '/visits': { title: 'My visits' },
  '/reservations': { title: 'Reservations' },
  '/offers': { title: 'Your offers' },
  '/messages': { title: 'Messages' },
  '/notifications': { title: 'Notifications' },
  '/compare': { title: 'Compare lots' },
  '/guide': { title: 'Buying guide' },
  '/account': { title: 'Account' },
  '/agent': { title: 'Agent workspace' },
  '/agent/leads': { title: 'Leads inbox', backTo: '/agent' },
};

export function mobileHeaderMeta(pathname: string) {
  if (/^\/listings\/[^/]+$/.test(pathname)) return { title: 'Listing', backTo: '/listings' };
  if (/^\/reservations\/[^/]+$/.test(pathname)) {
    return { title: 'Reservation', backTo: '/reservations' };
  }
  if (/^\/offers\/[^/]+$/.test(pathname)) return { title: 'Offer', backTo: '/offers' };
  return SECTION_META[pathname] ?? { title: 'KSN Property Finder' };
}

export function shouldHideTabBar(pathname: string, search = '') {
  if (pathname === '/login' || pathname === '/signup') return true;
  if (/^\/listings\/[^/]+$/.test(pathname)) return true;
  if (pathname === '/messages' && new URLSearchParams(search).has('thread')) return true;
  return false;
}
