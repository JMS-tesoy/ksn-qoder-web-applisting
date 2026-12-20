import { useEffect, useRef, useState } from 'react';
import { Mountain } from 'lucide-react';
import { cn } from '../lib/utils';
import { imageSrcSetFor } from '../lib/images';

interface PropertyImageProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  sizes?: string;
  fit?: 'cover' | 'contain';
}

export function PropertyImage({
  src,
  alt,
  className,
  imgClassName,
  priority = false,
  sizes,
  fit = 'cover',
}: PropertyImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
  }, [src]);

  if (!src) {
    return (
      <div
        aria-label={`${alt} — photo not provided`}
        className={cn('relative h-full w-full overflow-hidden bg-surface-container', className)}
        role="img"
      >
        <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant/40">
          <Mountain className="size-10" strokeWidth={1.1} />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-surface-container', className)}>
      {!loaded && !errored && (
        <div aria-hidden="true" className="absolute inset-0 bg-surface-container" />
      )}
      {errored ? (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-container text-on-surface-variant/40">
          <Mountain className="size-10" strokeWidth={1.1} />
        </div>
      ) : (
        <picture>
          <source
            sizes={sizes ?? '100vw'}
            srcSet={imageSrcSetFor(src, 'avif')}
            type="image/avif"
          />
          <source
            sizes={sizes ?? '100vw'}
            srcSet={imageSrcSetFor(src, 'webp')}
            type="image/webp"
          />
          <img
            alt={alt}
            className={cn(
 'absolute inset-0 h-full w-full transition-opacity duration-sheet ease-stitch',
              priority && 'duration-0',
              fit === 'contain' ? 'object-contain' : 'object-cover',
              loaded || priority ? 'opacity-100' : 'opacity-0',
              imgClassName,
            )}
            decoding="async"
            {...(priority ? { fetchpriority: 'high' } : {})}
            loading={priority ? 'eager' : 'lazy'}
            ref={imgRef}
            onError={() => {
              setErrored(true);
              setLoaded(true);
            }}
            onLoad={() => setLoaded(true)}
            sizes={sizes ?? '100vw'}
            src={src}
            srcSet={imageSrcSetFor(src, 'webp')}
          />
        </picture>
      )}
    </div>
  );
}
