import type { MapStyle } from './mapPalette';

export type MapStyleKey = 'liberty' | 'positron' | 'darkTerrain' | 'darkMinimal';

export function styleKeyFor(theme: 'light' | 'dark', style: MapStyle): MapStyleKey {
  if (theme === 'dark') return style === 'minimal' ? 'darkMinimal' : 'darkTerrain';
  return style === 'minimal' ? 'positron' : 'liberty';
}
