import { useSyncExternalStore } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Listings } from '../pages/Listings';

const DESKTOP_QUERY = '(min-width: 1024px)';
const FILTER_PARAMS = ['q', 'city', 'type', 'maxPrice', 'area'];

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function isDesktop() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

export function ListingsRoute() {
  const location = useLocation();
  const desktop = useSyncExternalStore(subscribe, isDesktop);

  if (!desktop) {
    const source = new URLSearchParams(location.search);
    const carried = new URLSearchParams();
    for (const key of FILTER_PARAMS) {
      const value = source.get(key);
      if (value) carried.set(key, value);
    }
    const search = carried.toString();
    return <Navigate replace to={{ pathname: '/', search: search ? `?${search}` : '' }} />;
  }

  return <Listings />;
}
