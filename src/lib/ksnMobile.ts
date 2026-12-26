import { cn } from './utils';

export type KsnPillTone = 'green' | 'sand' | 'error';
export type KsnNoticeTone = 'info' | 'success' | 'error';

export const ksnCard = 'rounded-2xl border border-outline-variant bg-surface';

export const ksnCardTonal = 'rounded-2xl border border-outline-variant bg-surface-low';

export const ksnInput =
  'h-12 w-full rounded-xl border border-transparent bg-surface-container px-4 text-body-md text-on-surface placeholder:text-on-surface-variant transition-colors duration-tap ease-stitch focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

export const ksnListTile =
  'grid size-10 shrink-0 place-items-center rounded-xl bg-primary-container text-on-primary-container';

export const ksnSectionHeader = 'flex items-end justify-between gap-3';

export const ksnEmptyView =
  'flex flex-col items-center gap-2 rounded-2xl border border-dashed border-outline-variant bg-surface px-5 py-8 text-center';

export const ksnChip = (selected: boolean, className?: string) =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-label-md font-semibold transition-colors duration-tap ease-stitch focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
    selected
      ? 'bg-primary text-on-primary'
      : 'border border-outline-variant bg-surface text-on-surface-variant hover:text-on-surface',
    className,
  );

export const ksnPill = (tone: KsnPillTone = 'green', className?: string) =>
  cn(
    'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-label-sm font-medium leading-none',
    {
      green: 'bg-primary-container text-on-primary-container',
      sand: 'bg-secondary-container text-on-secondary-container',
      error: 'bg-error-container text-on-error-container',
    }[tone],
    className,
  );

export const ksnNotice = (tone: KsnNoticeTone = 'info', className?: string) =>
  cn(
    'flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-body-sm',
    {
      info: 'border-outline-variant bg-surface-low text-on-surface-variant',
      success: 'border-primary/30 bg-primary-container text-on-primary-container',
      error: 'border-error/30 bg-error-container text-on-error-container',
    }[tone],
    className,
  );
