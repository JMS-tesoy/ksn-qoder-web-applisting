const LOCAL_PHOTO = /^\/images\/(?:listings\/)?[^/]+\.jpe?g$/i;
const RESPONSIVE_WIDTHS = [480, 960, 1280, 1600] as const;

function photoBase(src: string) {
  if (!LOCAL_PHOTO.test(src)) return null;
  return src.replace(/\.jpe?g$/i, '');
}

export function imageSrcSetFor(src: string, format: 'avif' | 'webp'): string | undefined {
  const base = photoBase(src);
  if (!base) return undefined;
  return RESPONSIVE_WIDTHS.map((width) => `${base}-${width}.${format} ${width}w`).join(', ');
}

export function imageSrcSet(src: string): string | undefined {
  return imageSrcSetFor(src, 'webp');
}

export function imageVariant(src: string, width: 480 | 960 | 1280 | 1600): string {
  const base = photoBase(src);
  return base ? `${base}-${width}.webp` : src;
}
