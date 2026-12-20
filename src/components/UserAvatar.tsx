import { useState } from 'react';
import type { AvatarTone } from '../types';
import { AVATAR_TONE_CLASSES, getInitials } from '../lib/account';
import { cn } from '../lib/utils';

interface UserAvatarProps {
  name: string;
  tone?: AvatarTone;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  src?: string | null;
  alt?: string;
  loading?: 'eager' | 'lazy';
  className?: string;
}

const SIZE_CLASSES = {
  xxs: 'size-6 text-label-sm',
  xs: 'size-9 text-label-md',
  sm: 'size-11 text-body-md',
  md: 'size-14 text-title-md',
  lg: 'size-20 text-headline-md',
  xl: 'size-24 text-headline-lg',
} as const;

export function UserAvatar({
  name,
  tone = 'forest',
  size = 'md',
  src,
  alt,
  loading = 'eager',
  className,
}: UserAvatarProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const loaded = Boolean(src) && loadedSrc === src;
  const imageAlt = showImage ? alt : undefined;

  return (
    <span
      aria-hidden={imageAlt ? undefined : true}
      className={cn(
        'relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface-container font-display font-semibold',
        AVATAR_TONE_CLASSES[tone],
        SIZE_CLASSES[size],
        className,
      )}
    >
      <span aria-hidden="true">{getInitials(name)}</span>
      {showImage && src ? (
        <img
          alt={imageAlt ?? ''}
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-200',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
          decoding="async"
          draggable={false}
          key={src}
          loading={loading}
          onError={() => setFailedSrc(src)}
          onLoad={() => setLoadedSrc(src)}
          src={src}
        />
      ) : null}
    </span>
  );
}
