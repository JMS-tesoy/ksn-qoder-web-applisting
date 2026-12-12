const SECTION_META: Record<string, { title: string; backTo?: string }> = {
  '/': { title: '' },
  '/listings': { title: 'Explore land' },
  '/favorites': { title: 'Saved parcels' },
  '/visits': { title: 'My visits' },
  '/reservations': { title: 'Reservations' },
  '/messages': { title: 'Messages' },
  '/notifications': { title: 'Notifications' },
  '/compare': { title: 'Compare lots' },
  '/account': { title: 'Account' },
  '/agent': { title: 'Agent workspace' },
};

export function mobileHeaderMeta(pathname: string) {
  if (/^\/listings\/[^/]+$/.test(pathname)) return { title: 'Listing', backTo: '/listings' };
  if (/^\/reservations\/[^/]+$/.test(pathname)) {
    return { title: 'Reservation', backTo: '/reservations' };
  }
  return SECTION_META[pathname] ?? { title: 'KSN Land Co.' };
}

export function shouldHideTabBar(pathname: string, search = '') {
  if (pathname === '/login' || pathname === '/signup') return true;
  if (/^\/listings\/[^/]+$/.test(pathname)) return true;
  if (pathname === '/messages' && new URLSearchParams(search).has('thread')) return true;
  return false;
}
