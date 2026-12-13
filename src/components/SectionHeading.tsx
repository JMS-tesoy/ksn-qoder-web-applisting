import type { ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Reveal } from './Reveal';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  centered?: boolean;
  tone?: 'default' | 'inverted';
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  centered = false,
  tone = 'default',
  className,
}: SectionHeadingProps) {
  return (
    <Reveal>
      <div
        className={cn(
 'flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between',
          centered && 'sm:flex-col sm:items-center sm:text-center',
          className,
        )}
      >
        <div className={cn('max-w-2xl', centered && 'mx-auto')}>
          <div
            className={cn(
 'mb-4 flex items-center gap-3',
              centered && 'justify-center',
            )}
          >
            <span className={cn('h-px w-7', tone === 'inverted' ? 'bg-warm-sand/70' : 'bg-primary/70')} />
            <p
              className={cn(
 'eyebrow',
                tone === 'inverted' ? 'text-warm-sand' : 'text-primary',
              )}
            >
              {eyebrow}
            </p>
          </div>
          <h2
            className={cn(
 'text-balance font-display text-headline-lg',
              tone === 'inverted' ? 'text-white' : 'text-on-surface',
            )}
          >
            {title}
          </h2>
          {description && (
            <p
              className={cn(
 'mt-4 max-w-xl text-body-md leading-relaxed',
                tone === 'inverted' ? 'text-white/70' : 'text-on-surface-variant',
              )}
            >
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0 pb-1">{action}</div>}
      </div>
    </Reveal>
  );
}
