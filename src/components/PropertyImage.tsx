import { useEffect, useState } from 'react';
import { Mountain } from 'lucide-react';
import { cn } from '../lib/utils';

interface PropertyImageProps {
  src: string;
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
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
  }, [src]);

  return (
    <div className={cn('relative h-full w-full overflow-hidden bg-sand dark:bg-night-raised', className)}>
      {!loaded && !errored && (
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 bg-sand dark:bg-night-raised" />
          <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/45 to-transparent dark:via-white/[0.05]" />
        </div>
      )}
      {errored ? (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sand via-canvas to-sage/30 text-forest/30 dark:from-night-raised dark:via-night-card dark:to-forest-950">
          <Mountain className="size-10" strokeWidth={1.1} />
        </div>
      ) : (
        <img
          alt={alt}
          className={cn(
            'absolute inset-0 h-full w-full transition-[opacity,transform] duration-700 ease-out',
            fit === 'contain' ? 'object-contain' : 'object-cover',
            loaded ? 'opacity-100' : 'opacity-0',
            imgClassName,
          )}
          decoding="async"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => {
            setErrored(true);
            setLoaded(true);
          }}
          onLoad={() => setLoaded(true)}
          sizes={sizes}
          src={src}
        />
      )}
    </div>
  );
}
