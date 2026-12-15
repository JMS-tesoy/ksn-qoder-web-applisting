import type { StyleSpecification } from 'maplibre-gl';
import type { MapStyleKey } from './mapStyles';

const LIGHT_STYLE_URLS = {
  liberty: import.meta.env.VITE_MAP_STYLE_LIBERTY ?? 'https://tiles.openfreemap.org/styles/liberty',
  positron: import.meta.env.VITE_MAP_STYLE_POSITRON ?? 'https://tiles.openfreemap.org/styles/positron',
};

// Dark basemap tones derived from the KSN night surfaces (green-charcoal, never pure black).
export const DARK_MAP_PALETTE = {
  land: '#1D2E24',
  water: '#14333B',
  waterway: '#2C5B63',
  wetland: '#1B3A38',
  park: '#244031',
  parkOutline: '#315840',
  wood: '#213A2B',
  grass: '#273F30',
  residential: '#223328',
  landuse: '#243B2E',
  sand: '#3C3B2C',
  ice: '#1F3329',
  building: '#2A3A30',
  buildingOutline: '#34493C',
  aeroway: '#22342A',
  aerowayLine: '#3B5243',
  roadCasing: '#1B2A21',
  roadPath: '#2E4437',
  roadMinor: '#3C5144',
  roadSecondary: '#566B5A',
  roadPrimary: '#6E7B5E',
  roadMotorway: '#8A7A55',
  roadMajorSubtle: '#33483A',
  rail: '#46594E',
  railDash: '#22352B',
  boundary: '#3B5243',
  boundaryDisputed: '#6B5748',
  labelStrong: '#D9E4DC',
  labelMuted: '#B1C2B5',
  labelMinor: '#93A79A',
  roadLabel: '#A9B9AC',
  roadLabelMajor: '#CFC29E',
  waterLabel: '#7FA9AA',
  labelHalo: '#16251D',
  waterHalo: '#123039',
  pier: '#2B4033',
} as const;

// Minimal keeps the same palette but flattens landcover and cools the base slightly so it reads differently from Terrain.
export const DARK_MINIMAL_MAP_PALETTE: Record<keyof typeof DARK_MAP_PALETTE, string> = {
  ...DARK_MAP_PALETTE,
  land: '#1C2B23',
  water: '#132D35',
  waterway: '#27535C',
  wetland: '#17302F',
  park: '#1F3128',
  parkOutline: '#2A4637',
  wood: '#1E3027',
  grass: '#20332A',
  residential: '#203128',
  landuse: '#21342B',
  sand: '#35362B',
  ice: '#1E2F28',
  building: '#26372E',
  buildingOutline: '#304438',
  aeroway: '#1F3028',
  aerowayLine: '#34493D',
  pier: '#283C31',
};

type DarkPalette = Record<keyof typeof DARK_MAP_PALETTE, string>;

type AnyLayer = {
  id: string;
  type: string;
  paint?: Record<string, unknown>;
  layout?: Record<string, unknown>;
  [key: string]: unknown;
};

type AnyStyle = {
  layers: AnyLayer[];
  [key: string]: unknown;
};

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const rawStyleCache = new Map<string, Promise<StyleSpecification>>();
const darkStyleCache = new Map<string, Promise<StyleSpecification>>();

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const h = (((hue % 360) + 360) % 360) / 360;
  const s = clamp(saturation / 100, 0, 1);
  const l = clamp(lightness / 100, 0, 1);
  if (s === 0) {
    const value = Math.round(l * 255);
    return [value, value, value];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let value = t;
    if (value < 0) value += 1;
    else if (value > 1) value -= 1;
    if (value < 1 / 6) return p + (q - p) * 6 * value;
    if (value < 1 / 2) return q;
    if (value < 2 / 3) return p + (q - p) * (2 / 3 - value) * 6;
    return p;
  };
  return [
    Math.round(channel(h + 1 / 3) * 255),
    Math.round(channel(h) * 255),
    Math.round(channel(h - 1 / 3) * 255),
  ];
}

function parseColor(input: string): Rgba | null {
  const value = input.trim().toLowerCase();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const channels = hex.split('').map((char) => parseInt(char + char, 16));
      if (channels.some((channel) => Number.isNaN(channel))) return null;
      return {
        r: channels[0],
        g: channels[1],
        b: channels[2],
        a: channels.length === 4 ? channels[3] / 255 : 1,
      };
    }
    if (hex.length === 6 || hex.length === 8) {
      const channels: number[] = [];
      for (let index = 0; index < hex.length; index += 2) {
        const channel = parseInt(hex.slice(index, index + 2), 16);
        if (Number.isNaN(channel)) return null;
        channels.push(channel);
      }
      return {
        r: channels[0],
        g: channels[1],
        b: channels[2],
        a: channels.length === 4 ? channels[3] / 255 : 1,
      };
    }
    return null;
  }

  const rgbMatch = value.match(/^rgba?\(([^)]+)\)$/);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(',').map((part) => parseFloat(part.trim()));
    if (parts.length < 3 || parts.slice(0, 3).some((part) => Number.isNaN(part))) return null;
    return {
      r: clamp(Math.round(parts[0]), 0, 255),
      g: clamp(Math.round(parts[1]), 0, 255),
      b: clamp(Math.round(parts[2]), 0, 255),
      a: parts.length > 3 && Number.isFinite(parts[3]) ? clamp(parts[3], 0, 1) : 1,
    };
  }

  const hslMatch = value.match(/^hsla?\(([^)]+)\)$/);
  if (hslMatch) {
    const parts = hslMatch[1].split(',').map((part) => parseFloat(part.trim()));
    if (parts.length < 3 || parts.slice(0, 3).some((part) => Number.isNaN(part))) return null;
    const [r, g, b] = hslToRgb(parts[0], parts[1], parts[2]);
    return {
      r,
      g,
      b,
      a: parts.length > 3 && Number.isFinite(parts[3]) ? clamp(parts[3], 0, 1) : 1,
    };
  }

  return null;
}

function formatColor({ r, g, b, a }: Rgba) {
  if (a < 1) return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
  return `rgb(${r}, ${g}, ${b})`;
}

// Fallback recolor for layers OpenFreeMap adds or renames: keeps any leftover light color subdued.
function darkenColor({ r, g, b, a }: Rgba): Rgba {
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const bluish = b > r + 12 && b >= g;
  const from = bluish ? [20, 50, 60] : [30, 49, 38];
  const to = bluish ? [63, 100, 112] : [105, 124, 109];
  return {
    r: Math.round(from[0] + (to[0] - from[0]) * luminance),
    g: Math.round(from[1] + (to[1] - from[1]) * luminance),
    b: Math.round(from[2] + (to[2] - from[2]) * luminance),
    a,
  };
}

function recolorValue(value: unknown): unknown {
  if (typeof value === 'string') {
    const parsed = parseColor(value);
    return parsed ? formatColor(darkenColor(parsed)) : value;
  }
  if (Array.isArray(value)) return value.map(recolorValue);
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    Object.entries(value).forEach(([key, nested]) => {
      result[key] = recolorValue(nested);
    });
    return result;
  }
  return value;
}

function fillColorFor(id: string, P: DarkPalette): string | undefined {
  if (id === 'water') return P.water;
  if (id === 'park') return P.park;
  if (id === 'landuse_residential') return P.residential;
  if (id === 'landcover_wood') return P.wood;
  if (id === 'landcover_grass') return P.grass;
  if (id === 'landcover_wetland') return P.wetland;
  if (id === 'landcover_sand') return P.sand;
  if (id.startsWith('landcover_ice') || id.startsWith('landcover_glacier')) return P.ice;
  if (id.startsWith('landuse_')) return P.landuse;
  if (id.startsWith('aeroway')) return P.aeroway;
  if (id === 'building' || id === 'building-3d') return P.building;
  if (id === 'road_area_pier') return P.pier;
  return undefined;
}

function lineColorFor(id: string, P: DarkPalette): string {
  if (id === 'park_outline') return P.parkOutline;
  if (id.startsWith('waterway')) return P.waterway;
  if (id.startsWith('boundary_disputed')) return P.boundaryDisputed;
  if (id.startsWith('boundary')) return P.boundary;
  if (id === 'road_pier') return P.roadMinor;
  if (id.includes('rail')) {
    return id.includes('hatching') || id.includes('dashline') ? P.railDash : P.rail;
  }
  if (id.startsWith('aeroway')) {
    return id.includes('casing') ? P.roadCasing : P.aerowayLine;
  }
  if (id.endsWith('_casing')) return P.roadCasing;
  if (id.includes('motorway')) return P.roadMotorway;
  if (id.includes('trunk_primary') || id === 'highway_major_inner') return P.roadPrimary;
  if (id === 'highway_major_subtle') return P.roadMajorSubtle;
  if (id.includes('secondary_tertiary') || id.includes('_link')) return P.roadSecondary;
  if (id.includes('path') || id.includes('pedestrian')) return P.roadPath;
  if (id.includes('minor') || id.includes('street') || id.includes('service_track')) return P.roadMinor;
  return P.roadMinor;
}

function applySymbolPaint(layer: AnyLayer, paint: Record<string, unknown>, P: DarkPalette) {
  const id = layer.id;
  const layout = layer.layout ?? {};
  const hasText = layout['text-field'] !== undefined || 'text-color' in paint;

  if (id.startsWith('water_name') || id === 'waterway_line_label') {
    paint['text-color'] = P.waterLabel;
    paint['text-halo-color'] = P.waterHalo;
    return;
  }
  if (id.startsWith('poi_')) {
    paint['icon-opacity'] = 0.7;
    if (hasText) {
      paint['text-color'] = P.labelMuted;
      paint['text-halo-color'] = P.labelHalo;
    }
    return;
  }
  if (id === 'road_one_way_arrow' || id === 'road_one_way_arrow_opposite') {
    paint['icon-opacity'] = 0.45;
    return;
  }
  if (id.startsWith('highway-name')) {
    paint['text-color'] = id === 'highway-name-major' ? P.roadLabelMajor : P.roadLabel;
    paint['text-halo-color'] = P.labelHalo;
    return;
  }
  if (id.startsWith('highway-shield') || id === 'road_shield_us') {
    paint['icon-opacity'] = 0.85;
    if (hasText) {
      paint['text-color'] = P.labelStrong;
      paint['text-halo-color'] = P.labelHalo;
    }
    return;
  }
  if (id === 'airport') {
    paint['icon-opacity'] = 0.75;
    if (hasText) {
      paint['text-color'] = P.labelMuted;
      paint['text-halo-color'] = P.labelHalo;
    }
    return;
  }
  if (id.startsWith('label_')) {
    let color: string = P.labelMinor;
    if (/city|town|country_1|country_2/.test(id)) color = P.labelStrong;
    else if (/village|state|country/.test(id)) color = P.labelMuted;
    paint['text-color'] = color;
    paint['text-halo-color'] = P.labelHalo;
  }
}

function transformLayer(layer: AnyLayer, P: DarkPalette): AnyLayer | null {
  if (layer.type === 'raster') return null;
  const paint = (layer.paint ??= {});

  // First pass rewrites every existing color value so nothing light survives; semantic rules below win.
  Object.keys(paint).forEach((key) => {
    if (key.endsWith('color')) {
      paint[key] = recolorValue(paint[key]);
    }
  });

  if (layer.type === 'background') {
    paint['background-color'] = P.land;
    return layer;
  }

  if (layer.type === 'fill' || layer.type === 'fill-extrusion') {
    const color = fillColorFor(layer.id, P);
    if (color) {
      paint[layer.type === 'fill-extrusion' ? 'fill-extrusion-color' : 'fill-color'] = color;
    }
    if (layer.id === 'building') {
      paint['fill-outline-color'] = P.buildingOutline;
    }
    if (layer.id === 'landuse_residential') {
      paint['fill-opacity'] = 0.8;
    }
    if (layer.id === 'building-3d') {
      paint['fill-extrusion-opacity'] = 0.8;
    }
    return layer;
  }

  if (layer.type === 'line') {
    paint['line-color'] = lineColorFor(layer.id, P);
    return layer;
  }

  if (layer.type === 'symbol') {
    applySymbolPaint(layer, paint, P);
  }

  return layer;
}

function transformDarkStyle(raw: StyleSpecification, palette: DarkPalette): StyleSpecification {
  const style = JSON.parse(JSON.stringify(raw)) as AnyStyle;
  style.layers = style.layers
    .map((layer) => transformLayer(layer, palette))
    .filter((layer): layer is AnyLayer => Boolean(layer));
  return style as unknown as StyleSpecification;
}

function baseUrlFor(key: MapStyleKey): string {
  return key === 'positron' || key === 'darkMinimal'
    ? LIGHT_STYLE_URLS.positron
    : LIGHT_STYLE_URLS.liberty;
}

function fetchRawStyle(url: string): Promise<StyleSpecification> {
  const cached = rawStyleCache.get(url);
  if (cached) return cached;
  const promise = fetch(url)
    .then(async (response) => {
      if (!response.ok) throw new Error(`Map style request failed (${response.status})`);
      return (await response.json()) as StyleSpecification;
    })
    .catch((error) => {
      rawStyleCache.delete(url);
      throw error;
    });
  rawStyleCache.set(url, promise);
  return promise;
}

export function loadMapStyle(key: MapStyleKey): Promise<string | StyleSpecification> {
  const url = baseUrlFor(key);
  if (key === 'liberty' || key === 'positron') return Promise.resolve(url);

  const cached = darkStyleCache.get(url);
  if (cached) return cached;
  const promise = fetchRawStyle(url)
    .then((raw) => transformDarkStyle(raw, key === 'darkMinimal' ? DARK_MINIMAL_MAP_PALETTE : DARK_MAP_PALETTE))
    .catch((error) => {
      darkStyleCache.delete(url);
      throw error;
    });
  darkStyleCache.set(url, promise);
  return promise;
}
