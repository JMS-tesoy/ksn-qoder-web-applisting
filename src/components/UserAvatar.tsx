import type { AvatarTone } from '../types';
import { AVATAR_TONE_CLASSES, getInitials } from '../lib/account';
import { cn } from '../lib/utils';

interface UserAvatarProps {
  name: string;
  tone?: AvatarTone;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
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

export function UserAvatar({ name, tone = 'forest', size = 'md', className }: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
 'inline-grid shrink-0 place-items-center rounded-full font-display font-semibold',
        AVATAR_TONE_CLASSES[tone],
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
