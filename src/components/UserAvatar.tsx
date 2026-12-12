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
  xxs: 'size-6 text-[9px]',
  xs: 'size-9 text-[11px]',
  sm: 'size-11 text-[13px]',
  md: 'size-14 text-[17px]',
  lg: 'size-20 text-[25px]',
  xl: 'size-24 text-[31px]',
} as const;

export function UserAvatar({ name, tone = 'forest', size = 'md', className }: UserAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full font-display font-medium tracking-[-0.04em] shadow-inner',
        AVATAR_TONE_CLASSES[tone],
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}
