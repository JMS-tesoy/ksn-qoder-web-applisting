import type { ReactNode } from 'react';
import { cn } from '../lib/utils';
import { TopographicLines } from './TopographicLines';

interface EmptyStateProps {
  variant?: 'search' | 'favorites';
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  className?: string;
}

function SearchIllustration() {
  return (
    <svg aria-hidden="true" className="size-full" fill="none" viewBox="0 0 240 170">
      <circle cx="181" cy="44" fill="var(--illus-sun)" fillOpacity="0.28" r="26" />
      <circle cx="181" cy="44" fill="var(--illus-sun)" fillOpacity="0.22" r="17" />
      <path
        d="M-4 132C35 114 61 106 95 114c29 7 47 4 74-12 33-20 53-22 81-12v80H-4v-38Z"
        fill="var(--illus-hill)"
      />
      <path
        d="M-4 145c47-16 73-11 107 0 28 9 53 9 79-3 24-11 44-12 64-6v34H-4v-25Z"
        fill="var(--illus-hill-strong)"
        fillOpacity="0.45"
      />
      <path
        d="M55 128c11-28 33-44 57-44 23 0 38 14 51 37"
        fill="none"
        stroke="var(--illus-ink)"
        strokeOpacity="0.34"
        strokeWidth="1.3"
      />
      <path
        d="M66 75h91v56H66z"
        fill="var(--illus-paper)"
        stroke="var(--illus-ink)"
        strokeDasharray="5 5"
        strokeOpacity="0.5"
        strokeWidth="1.2"
      />
      <circle cx="66" cy="75" fill="var(--illus-ink)" r="2.4" />
      <circle cx="157" cy="75" fill="var(--illus-ink)" r="2.4" />
      <circle cx="66" cy="131" fill="var(--illus-ink)" r="2.4" />
      <circle cx="157" cy="131" fill="var(--illus-ink)" r="2.4" />
      <path d="M111 57c9-12 25-12 25 1 0 10-15 18-25 25-10-7-25-15-25-25 0-13 16-13 25-1Z" fill="var(--illus-accent)" fillOpacity="0.9" />
      <circle cx="111" cy="57" fill="var(--illus-paper)" fillOpacity="0.45" r="3.5" />
      <path d="M112 108h3v12h-3z" fill="var(--illus-ink)" stroke="var(--illus-paper)" strokeWidth="1.4" />
    </svg>
  );
}

function FavoritesIllustration() {
  return (
    <svg aria-hidden="true" className="size-full" fill="none" viewBox="0 0 240 170">
      <circle cx="177" cy="48" fill="var(--illus-sun)" fillOpacity="0.3" r="25" />
      <path
        d="M-6 134c28-34 56-50 81-45 25 5 34 24 59 23 35-2 61-36 110-38v96H-6v-36Z"
        fill="var(--illus-hill)"
      />
      <path
        d="M-6 154c32-22 63-23 90-11 31 13 55 12 82-4 26-16 50-17 74-8v39H-6v-16Z"
        fill="var(--illus-hill-strong)"
        fillOpacity="0.42"
      />
      <path
        d="M45 111c16-35 37-51 68-51 27 0 47 14 68 48"
        fill="none"
        stroke="var(--illus-ink)"
        strokeOpacity="0.22"
        strokeWidth="1.1"
      />
      <path
        d="M56 123V89m0 0c13-7 27-7 39 0m-39 0V73m39 16V72m0 51V92m39-3c12-7 25-7 36 0m-36 0V72m36 17V73m0 50v-34"
        stroke="var(--illus-ink)"
        strokeOpacity="0.29"
        strokeWidth="1.2"
      />
      <circle cx="119" cy="68" r="27" fill="var(--illus-accent)" fillOpacity="0.92" />
      <path
        d="M119 84c-19-13-30-22-30-35 0-9 7-15 16-15 6 0 11 3 14 8 3-5 8-8 14-8 9 0 16 6 16 15 0 13-11 22-30 35Z"
        fill="var(--illus-paper)"
      />
      <path d="M170 112c14-11 25-9 33-2" stroke="var(--illus-ink)" strokeOpacity="0.3" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function EmptyState({
  variant = 'search',
  eyebrow,
  title,
  description,
  action,
  secondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
 'empty-illustration relative overflow-hidden rounded-3xl border border-outline-variant bg-surface-low px-6 py-12 text-center sm:px-10 sm:py-16',
        className,
      )}
    >
      <TopographicLines className="absolute -right-48 -top-52 h-[520px] w-[520px] text-primary/5" />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <div className="h-[150px] w-[220px]">
          {variant === 'favorites' ? <FavoritesIllustration /> : <SearchIllustration />}
        </div>
        <p className="eyebrow mt-4 text-primary">{eyebrow}</p>
        <h3 className="mt-3 text-balance font-display text-headline-md text-on-surface sm:text-headline-lg">
          {title}
        </h3>
        <p className="mt-3 max-w-sm text-body-md leading-relaxed text-muted">{description}</p>
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
          {action}
          {secondaryAction}
        </div>
      </div>
    </div>
  );
}
