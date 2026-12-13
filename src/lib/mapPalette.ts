export type MapStyle = 'terrain' | 'minimal';

export interface MapTones {
  ocean: string;
  seaLine: string;
  island: string;
  islandEdge: string;
  inner: string;
  contour: string;
  ridge: string;
  river: string;
  road: string;
  province: string;
  cityDot: string;
  cityLabel: string;
  region: string;
  seaLabel: string;
}

const terrainLight: MapTones = {
  ocean: 'fill-[#E9E3D4]',
  seaLine: 'stroke-[#D6D0C1]',
  island: 'fill-[#D8E2C9]',
  islandEdge: 'stroke-[#BFCBAF]',
  inner: 'fill-[#AFC39C]',
  contour: 'stroke-[#B8C5AA]',
  ridge: 'stroke-[#9FB28E]',
  river: 'stroke-[#9FC4BE]',
  road: 'stroke-[#FCF8EF]',
  province: 'stroke-[#BC6745]',
  cityDot: 'fill-[#61775A]',
  cityLabel: 'fill-[#4F6149]',
  region: 'fill-[#60745A]',
  seaLabel: 'fill-[#6F8580]',
};

const terrainDark: MapTones = {
  ocean: 'fill-[#0E1411]',
  seaLine: 'stroke-[#2A3A31]',
  island: 'fill-[#1B2A21]',
  islandEdge: 'stroke-[#35483C]',
  inner: 'fill-[#24382C]',
  contour: 'stroke-[#31463A]',
  ridge: 'stroke-[#3D5546]',
  river: 'stroke-[#2F4F4A]',
  road: 'stroke-[#6F8578]',
  province: 'stroke-[#8A5B44]',
  cityDot: 'fill-[#8FD3B3]',
  cityLabel: 'fill-[#BDEFD8]',
  region: 'fill-[#A9B6AD]',
  seaLabel: 'fill-[#7C8C81]',
};

const minimalLight: MapTones = {
  ocean: 'fill-[#F4F0E7]',
  seaLine: 'stroke-[#E3DCCC]',
  island: 'fill-[#E8E1D3]',
  islandEdge: 'stroke-[#D4C9B7]',
  inner: 'fill-[#DCD3C3]',
  contour: 'stroke-[#D2C7B6]',
  ridge: 'stroke-[#C6B9A5]',
  river: 'stroke-[#B8CBC7]',
  road: 'stroke-[#FFFDF7]',
  province: 'stroke-[#B4A794]',
  cityDot: 'fill-[#7B776C]',
  cityLabel: 'fill-[#6E695F]',
  region: 'fill-[#817C71]',
  seaLabel: 'fill-[#958E80]',
};

const minimalDark: MapTones = {
  ocean: 'fill-[#101613]',
  seaLine: 'stroke-[#232E27]',
  island: 'fill-[#1A241D]',
  islandEdge: 'stroke-[#2C3A31]',
  inner: 'fill-[#222E26]',
  contour: 'stroke-[#2A3830]',
  ridge: 'stroke-[#34443A]',
  river: 'stroke-[#2B4441]',
  road: 'stroke-[#55685C]',
  province: 'stroke-[#6B5A4A]',
  cityDot: 'fill-[#9AA89E]',
  cityLabel: 'fill-[#C2CCC4]',
  region: 'fill-[#8B998F]',
  seaLabel: 'fill-[#6F7C73]',
};

export const MAP_TONES: Record<'light' | 'dark', Record<MapStyle, MapTones>> = {
  light: { terrain: terrainLight, minimal: minimalLight },
  dark: { terrain: terrainDark, minimal: minimalDark },
};
