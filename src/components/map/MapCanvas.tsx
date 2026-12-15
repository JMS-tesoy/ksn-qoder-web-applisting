import { useEffect, useRef, useState } from 'react';
import {
  AttributionControl,
  Map as MapLibreMap,
  Marker,
  setWorkerUrl,
  type StyleSpecification,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Minus, Plus } from 'lucide-react';
import type { Listing } from '../../types';
import {
  boundsForPoints,
  NEGROS_ORIENTAL_BOUNDS,
  townCentersFor,
  type ListingPoint,
} from '../../lib/geo';
import type { MapStyleKey } from '../../lib/mapStyles';
import { loadMapStyle } from '../../lib/mapTheme';
import { PROPERTY_DOT } from '../../lib/property';
import {
  cn,
  formatCompactPeso,
  formatPeso,
  listingLocation,
} from '../../lib/utils';

setWorkerUrl(workerUrl);

export interface FitInsets {
  top?: number;
  bottomMobile?: number;
  bottomDesktop?: number;
  side?: number;
}

export interface MapCanvasProps {
  listings: Listing[];
  points: Map<string, ListingPoint>;
  activeId: string | null;
  onSelect?: (id: string) => void;
  showLabels?: boolean;
  showTowns?: boolean;
  styleKey: MapStyleKey;
  fitSignal?: number;
  fitInsets?: FitInsets;
  className?: string;
  ariaLabel: string;
  onFail?: (reason: string) => void;
}

interface MarkerEntry {
  listing: Listing;
  point: ListingPoint;
  x: number;
  y: number;
}

const MARKER_BASE =
  'flex cursor-pointer items-center justify-center whitespace-nowrap rounded-full border-2 font-bold shadow-soft outline-none transition duration-200 focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2';
const MARKER_SELECTED = 'border-warm-sand bg-primary text-on-primary';
const MARKER_IDLE = 'border-white/90 bg-surface/95 text-primary hover:bg-surface-low';
const MARKER_PRICE = 'px-2.5 py-1 text-label-sm';
const MARKER_DOT = 'size-7 p-0';

const CLUSTER_MARKER =
  'flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 border-white bg-primary px-2.5 text-label-sm font-bold uppercase tracking-wide text-on-primary shadow-card outline-none transition hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-warm-sand focus-visible:ring-offset-2';

const FOCUS_ZOOM = 15.5;

const TOWN_LABEL =
  'pointer-events-none select-none whitespace-nowrap rounded-full border border-white/60 bg-surface/85 px-2 py-1 text-label-sm font-bold uppercase tracking-wider text-primary shadow-soft';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function markerClasses(showLabels: boolean, selected: boolean) {
  return cn(
    MARKER_BASE,
    showLabels ? MARKER_PRICE : MARKER_DOT,
    selected ? MARKER_SELECTED : MARKER_IDLE,
  );
}

function paintMarker(el: HTMLButtonElement, listing: Listing, showLabels: boolean, selected: boolean) {
  el.className = markerClasses(showLabels, selected);
  el.style.zIndex = selected ? '20' : '';
  el.setAttribute('aria-pressed', String(selected));
  if (showLabels) {
    el.replaceChildren(document.createTextNode(formatCompactPeso(listing.price)));
    return;
  }
  const dot = document.createElement('span');
  dot.className = cn('size-2.5 rounded-full', PROPERTY_DOT[listing.propertyType]);
  el.replaceChildren(dot);
}

export function MapCanvas({
  listings,
  points,
  activeId,
  onSelect,
  showLabels = true,
  showTowns = true,
  styleKey,
  fitSignal,
  fitInsets,
  className,
  ariaLabel,
  onFail,
}: MapCanvasProps) {
  const [initialLoading, setInitialLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Array<{ marker: Marker; el: HTMLButtonElement }>>([]);
  const townMarkersRef = useRef<Marker[]>([]);
  const rebuildMarkersRef = useRef<() => void>(() => {});
  const syncTownsRef = useRef<() => void>(() => {});
  const styleRequestRef = useRef(0);
  const styleLoadedRef = useRef(false);
  const pendingFitRef = useRef(false);
  const lastFitKeyRef = useRef<string>('');
  const lastFitSignalRef = useRef<number | undefined>(fitSignal);
  const appliedStyleRef = useRef<MapStyleKey | null>(null);

  const listingsRef = useRef(listings);
  listingsRef.current = listings;
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const activeRef = useRef<string | null>(activeId);
  activeRef.current = activeId;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onFailRef = useRef(onFail);
  onFailRef.current = onFail;
  const styleKeyRef = useRef(styleKey);
  styleKeyRef.current = styleKey;
  const fitInsetsRef = useRef(fitInsets);
  fitInsetsRef.current = fitInsets;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const showTownsRef = useRef(showTowns);
  showTownsRef.current = showTowns;

  const focusOnPoint = (point: ListingPoint, animate: boolean) => {
    const map = mapRef.current;
    if (!map || !styleLoadedRef.current) return;
    const center: [number, number] = [point.lng, point.lat];
    if (animate && !prefersReducedMotion()) {
      map.easeTo({ center, zoom: FOCUS_ZOOM, duration: 650 });
    } else {
      map.jumpTo({ center, zoom: FOCUS_ZOOM });
    }
  };

  const applyFit = (animate: boolean) => {
    const map = mapRef.current;
    if (!map) {
      pendingFitRef.current = true;
      return;
    }
    if (!styleLoadedRef.current) {
      pendingFitRef.current = true;
      return;
    }
    const pts = listingsRef.current
      .map((listing) => pointsRef.current.get(listing.id))
      .filter((point): point is ListingPoint => Boolean(point));
    if (pts.length === 1) {
      focusOnPoint(pts[0], animate);
      return;
    }
    const bounds = pts.length > 0 ? boundsForPoints(pts) : NEGROS_ORIENTAL_BOUNDS;
    const width = map.getContainer().clientWidth;
    const mobile = width > 0 && width < 640;
    const insets = fitInsetsRef.current ?? {};
    map.fitBounds(bounds, {
      padding: {
        top: insets.top ?? 56,
        bottom: mobile ? (insets.bottomMobile ?? 32) : (insets.bottomDesktop ?? 32),
        left: insets.side ?? 32,
        right: insets.side ?? 32,
      },
      maxZoom: 15,
      duration: animate && !prefersReducedMotion() ? 650 : 0,
    });
  };

  const rebuildMarkers = () => {
    const map = mapRef.current;
    if (!map) return;
    const container = map.getContainer();
    if (container.clientWidth === 0) return;

    const focusedEl = document.activeElement as HTMLElement | null;
    const focusListingId = focusedEl?.dataset?.listingId ?? null;
    const focusClusterKey = focusedEl?.dataset?.clusterKey ?? null;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current = [];
    const created: HTMLButtonElement[] = [];

    const currentLabels = showLabelsRef.current;
    const currentActiveId = activeRef.current;

    const entries: MarkerEntry[] = [];
    listingsRef.current.forEach((listing) => {
      const point = pointsRef.current.get(listing.id);
      if (!point) return;
      const projected = map.project([point.lng, point.lat]);
      entries.push({ listing, point, x: projected.x, y: projected.y });
    });

    const activeEntry = entries.find((entry) => entry.listing.id === currentActiveId) ?? null;
    const remaining = entries.filter((entry) => entry.listing.id !== currentActiveId);
    const clusterRadius = container.clientWidth < 640 ? 54 : 62;
    const grouped = new Set<string>();
    const clusters: MarkerEntry[][] = [];

    remaining.forEach((entry) => {
      if (grouped.has(entry.listing.id)) return;
      const group = [entry];
      grouped.add(entry.listing.id);
      remaining.forEach((other) => {
        if (grouped.has(other.listing.id)) return;
        const near = group.some(
          (member) => Math.hypot(member.x - other.x, member.y - other.y) <= clusterRadius,
        );
        if (near) {
          group.push(other);
          grouped.add(other.listing.id);
        }
      });
      clusters.push(group);
    });

    const addToListingMarker = (entry: MarkerEntry) => {
      const { listing, point } = entry;
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.listingId = listing.id;
      el.title = `${listing.title} · ${formatPeso(listing.price)}`;
      el.setAttribute(
        'aria-label',
        `${listing.title} — ${formatPeso(listing.price)}, ${listingLocation(listing)}. ${point.label}.`,
      );
      paintMarker(el, listing, currentLabels, listing.id === currentActiveId);
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        const select = onSelectRef.current;
        if (!select) return;
        select(listing.id);
        focusOnPoint(point, true);
      });
      const marker = new Marker({ element: el, anchor: 'center' })
        .setLngLat([point.lng, point.lat])
        .addTo(map);
      markersRef.current.push({ marker, el });
      created.push(el);
    };

    const addClusterMarker = (group: MarkerEntry[]) => {
      const key = group.map((entry) => entry.listing.id).join('-');
      const el = document.createElement('button');
      el.type = 'button';
      el.dataset.clusterKey = key;
      el.className = CLUSTER_MARKER;
      el.textContent = `${group.length} parcels`;
      const cities = Array.from(new Set(group.map((entry) => entry.listing.city))).join(', ');
      el.title = `${group.length} parcels near ${cities} — click to zoom in`;
      el.setAttribute(
        'aria-label',
        `${group.length} parcels near ${cities}. Zoom in to see them separately.`,
      );
      el.addEventListener('click', (event) => {
        event.stopPropagation();
        const lngs = group.map((entry) => entry.point.lng);
        const lats = group.map((entry) => entry.point.lat);
        const pad = 0.0012;
        map.fitBounds(
          [
            [Math.min(...lngs) - pad, Math.min(...lats) - pad],
            [Math.max(...lngs) + pad, Math.max(...lats) + pad],
          ],
          {
            padding: { top: 72, bottom: 88, left: 56, right: 56 },
            maxZoom: 16,
            duration: prefersReducedMotion() ? 0 : 500,
          },
        );
      });
      const lng = group.reduce((sum, entry) => sum + entry.point.lng, 0) / group.length;
      const lat = group.reduce((sum, entry) => sum + entry.point.lat, 0) / group.length;
      const marker = new Marker({ element: el, anchor: 'center' })
        .setLngLat([lng, lat])
        .addTo(map);
      markersRef.current.push({ marker, el });
      created.push(el);
    };

    clusters.forEach((group) => {
      if (group.length === 1) addToListingMarker(group[0]);
      else addClusterMarker(group);
    });
    if (activeEntry) addToListingMarker(activeEntry);

    if (focusListingId) {
      created.find((el) => el.dataset.listingId === focusListingId)?.focus({ preventScroll: true });
    } else if (focusClusterKey) {
      created.find((el) => el.dataset.clusterKey === focusClusterKey)?.focus({ preventScroll: true });
    }
  };
  rebuildMarkersRef.current = rebuildMarkers;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let failed = false;
    let timeout = 0;
    let map: MapLibreMap | null = null;
    let observer: ResizeObserver | null = null;

    const fail = (reason: string) => {
      if (disposed || failed) return;
      failed = true;
      window.clearTimeout(timeout);
      onFailRef.current?.(reason);
    };

    if (!supportsWebGL()) {
      fail('webgl');
      return;
    }

    timeout = window.setTimeout(() => {
      if (!styleLoadedRef.current) fail('timeout');
    }, 15000);

    const initialKey = styleKeyRef.current;
    const initialPoints = listingsRef.current
      .map((listing) => pointsRef.current.get(listing.id))
      .filter((point): point is ListingPoint => Boolean(point));
    const initialCenter: [number, number] =
      initialPoints.length === 1
        ? [initialPoints[0].lng, initialPoints[0].lat]
        : [123.27, 9.21];
    const initialZoom = initialPoints.length === 1 ? FOCUS_ZOOM : 11;

    loadMapStyle(initialKey)
      .then((style) => {
        if (disposed || failed) return;

        let instance: MapLibreMap;
        try {
          instance = new MapLibreMap({
            container,
            style: style as string | StyleSpecification,
            center: initialCenter,
            zoom: initialZoom,
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
          });
        } catch {
          fail('init');
          return;
        }

        map = instance;
        mapRef.current = instance;
        markersRef.current = [];
        townMarkersRef.current = [];
        styleLoadedRef.current = false;
        appliedStyleRef.current = initialKey;

        instance.addControl(
          new AttributionControl({
            compact: true,
            customAttribution: 'Approximate locations',
          }),
          'top-right',
        );
        const attributionEl = instance.getContainer().querySelector('.maplibregl-ctrl-attrib');
        attributionEl?.classList.remove('maplibregl-compact-show');
        attributionEl?.removeAttribute('open');

        instance.on('style.load', () => {
          styleLoadedRef.current = true;
          window.clearTimeout(timeout);
          if (!disposed) setInitialLoading(false);
          if (pendingFitRef.current) {
            pendingFitRef.current = false;
            applyFit(false);
          }
        });

        instance.on('error', () => {
          if (!styleLoadedRef.current) fail('tiles');
        });

        instance.on('webglcontextlost', () => {
          fail('context');
        });

        instance.on('idle', () => {
          rebuildMarkersRef.current();
        });

        observer = new ResizeObserver(() => {
          instance.resize();
          rebuildMarkersRef.current();
        });
        observer.observe(container);

        syncTownsRef.current();
        rebuildMarkersRef.current();
        setMapReady(true);
      })
      .catch(() => {
        fail('tiles');
      });

    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      observer?.disconnect();
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current = [];
      townMarkersRef.current.forEach((marker) => marker.remove());
      townMarkersRef.current = [];
      mapRef.current = null;
      styleLoadedRef.current = false;
      if (map) map.remove();
    };
  }, []);

  useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current;
    if (!map) return;
    if (appliedStyleRef.current === styleKey) return;

    const requestId = ++styleRequestRef.current;
    loadMapStyle(styleKey)
      .then((style) => {
        if (requestId !== styleRequestRef.current) return;
        const current = mapRef.current;
        if (!current) return;
        current.setStyle(style as string | StyleSpecification);
        appliedStyleRef.current = styleKey;
      })
      .catch(() => {
        // Keep the current basemap if a style switch fails.
      });
  }, [styleKey, mapReady]);

  useEffect(() => {
    rebuildMarkersRef.current();
  }, [listings, points, activeId, showLabels]);

  syncTownsRef.current = () => {
    const map = mapRef.current;
    if (!map) return;

    townMarkersRef.current.forEach((marker) => marker.remove());
    townMarkersRef.current = [];

    if (!showTownsRef.current) return;

    townCentersFor(listingsRef.current).forEach((town) => {
      const el = document.createElement('div');
      el.className = TOWN_LABEL;
      el.textContent = town.city;
      const marker = new Marker({ element: el, anchor: 'bottom', offset: [0, -22] })
        .setLngLat([town.lng, town.lat])
        .addTo(map);
      townMarkersRef.current.push(marker);
    });
  };

  useEffect(() => {
    syncTownsRef.current();
  }, [listings, showTowns]);

  useEffect(() => {
    const key = listings
      .map((listing) => {
        const point = points.get(listing.id);
        return `${listing.id}:${point?.lng ?? ''}:${point?.lat ?? ''}`;
      })
      .join('|');
    if (key === lastFitKeyRef.current) return;
    lastFitKeyRef.current = key;
    applyFit(false);
  }, [listings, points]);

  useEffect(() => {
    if (fitSignal === undefined) return;
    if (lastFitSignalRef.current === fitSignal) return;
    lastFitSignalRef.current = fitSignal;
    applyFit(true);
  }, [fitSignal]);

  const zoom = (direction: 'in' | 'out') => {
    const map = mapRef.current;
    if (!map) return;
    const options = { duration: prefersReducedMotion() ? 0 : 200 };
    if (direction === 'in') map.zoomIn(options);
    else map.zoomOut(options);
  };

  return (
    <div className={cn('relative h-full w-full', className)}>
      <div
        aria-label={ariaLabel}
        className="h-full w-full"
        ref={containerRef}
        role="region"
      />

      {initialLoading && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-surface-container"
        >
          <div className="flex items-center gap-2 rounded-full border border-outline-variant bg-surface/90 px-3.5 py-2 text-label-sm font-semibold text-on-surface-variant shadow-soft">
            <span className="size-2 animate-pulse rounded-full bg-primary" />
            Loading map…
          </div>
        </div>
      )}

      <div className="absolute right-3 top-12 z-20 flex flex-col gap-1.5">
        <button
          aria-label="Zoom in"
          className="grid size-8 place-items-center rounded-full border border-white/60 bg-surface/90 text-on-surface-variant shadow-soft transition hover:bg-surface-low hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => zoom('in')}
          type="button"
        >
          <Plus className="size-3.5" strokeWidth={2} />
        </button>
        <button
          aria-label="Zoom out"
          className="grid size-8 place-items-center rounded-full border border-white/60 bg-surface/90 text-on-surface-variant shadow-soft transition hover:bg-surface-low hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => zoom('out')}
          type="button"
        >
          <Minus className="size-3.5" strokeWidth={2} />
        </button>
        <button
          aria-label="Fit map to results"
          className="grid size-8 place-items-center rounded-full border border-white/60 bg-surface/90 text-on-surface-variant shadow-soft transition hover:bg-surface-low hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => applyFit(true)}
          type="button"
        >
          <Compass className="size-3.5" strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}
