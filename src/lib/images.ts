const LOCAL_PHOTO = /^\/images\/(?:listings\/)?[^/]+\.jpe?g$/i;

export function imageSrcSet(src: string): string | undefined {
  if (!LOCAL_PHOTO.test(src)) return undefined;
  const base = src.replace(/\.jpe?g$/i, '');
  return `${base}-480.webp 480w, ${base}-960.webp 960w, ${base}-1280.webp 1280w, ${src} 1600w`;
}

export function imageVariant(src: string, width: 480 | 960 | 1280): string {
  if (!LOCAL_PHOTO.test(src)) return src;
  return src.replace(/\.jpe?g$/i, `-${width}.webp`);
}
