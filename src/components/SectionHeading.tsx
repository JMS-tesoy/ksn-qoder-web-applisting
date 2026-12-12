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
            <span className={cn('h-px w-7', tone === 'inverted' ? 'bg-sun/70' : 'bg-clay/70')} />
            <p
              className={cn(
                'eyebrow',
                tone === 'inverted' ? 'text-sage' : 'text-moss dark:text-sage',
              )}
            >
              {eyebrow}
            </p>
          </div>
          <h2
            className={cn(
              'text-balance font-display text-[2.5rem] font-normal leading-[1.01] tracking-[-0.042em] sm:text-[3.15rem]',
              tone === 'inverted' ? 'text-canvas' : 'text-ink dark:text-canvas',
            )}
          >
            {title}
          </h2>
          {description && (
            <p
              className={cn(
                'mt-4 max-w-xl text-[15px] leading-relaxed sm:text-base',
                tone === 'inverted' ? 'text-canvas/60' : 'text-ink/60 dark:text-canvas/55',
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
