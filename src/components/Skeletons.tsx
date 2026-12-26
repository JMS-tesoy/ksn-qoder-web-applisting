import { cn } from '../lib/utils';

function Shimmer({ className }: { className?: string }) {
  return <div className={cn('bg-surface-container', className)} />;
}

export function ListingCardSkeleton({ variant = 'grid' }: { variant?: 'grid' | 'list' }) {
  if (variant === 'list') {
    return (
      <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface">
        <div className="flex flex-col sm:flex-row">
          <Shimmer className="aspect-[16/10] w-full sm:aspect-auto sm:min-h-[250px] sm:w-[300px] max-lg:aspect-[16/9]" />
          <div className="flex flex-1 flex-col gap-3 p-6">
            <Shimmer className="h-6 w-3/5 rounded-full" />
            <Shimmer className="h-3 w-2/5 rounded-full" />
            <Shimmer className="mt-2 h-3 w-4/5 rounded-full" />
            <Shimmer className="h-3 w-3/5 rounded-full" />
            <div className="mt-auto flex items-end justify-between pt-5">
              <Shimmer className="h-6 w-32 rounded-full" />
              <Shimmer className="h-8 w-24 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-lg:rounded-2xl max-lg:border max-lg:border-outline-variant max-lg:bg-surface max-lg:p-2">
      <Shimmer className="aspect-[4/3] w-full rounded-2xl max-lg:aspect-[16/9] max-lg:rounded-xl" />
      <div className="space-y-2.5 px-0.5 pt-4 max-lg:px-1.5 max-lg:pb-1 max-lg:pt-3">
        <Shimmer className="h-2.5 w-2/5 rounded-full" />
        <Shimmer className="h-5 w-4/5 rounded-full" />
        <div className="flex items-end justify-between border-t border-outline-variant pt-4">
          <div className="space-y-2">
            <Shimmer className="h-5 w-28 rounded-full" />
            <Shimmer className="h-2.5 w-20 rounded-full" />
          </div>
          <Shimmer className="h-7 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function MapViewSkeleton() {
  return (
    <div
      aria-label="Loading map"
      className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low"
      role="status"
    >
      <div className="flex items-center justify-between gap-4 border-b border-outline-variant bg-surface px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Shimmer className="size-8 rounded-full" />
          <div className="space-y-2">
            <Shimmer className="h-2.5 w-24 rounded-full" />
            <Shimmer className="h-2 w-40 rounded-full" />
          </div>
        </div>
        <div className="hidden gap-2 sm:flex">
          <Shimmer className="h-8 w-28 rounded-full" />
          <Shimmer className="h-8 w-20 rounded-full" />
          <Shimmer className="h-8 w-20 rounded-full" />
        </div>
      </div>
      <div className="relative lg:grid lg:grid-cols-[minmax(300px,340px)_minmax(0,1fr)]">
        <div className="hidden space-y-2 border-r border-outline-variant bg-surface p-2.5 lg:block">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              className="flex gap-3 rounded-2xl border border-outline-variant bg-surface-low p-2.5"
              key={index}
            >
              <Shimmer className="h-[84px] w-[96px] shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2 py-1">
                <Shimmer className="h-2.5 w-1/3 rounded-full" />
                <Shimmer className="h-3.5 w-4/5 rounded-full" />
                <Shimmer className="h-2.5 w-1/2 rounded-full" />
                <Shimmer className="mt-3 h-4 w-2/5 rounded-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="relative h-[calc(100dvh-350px)] min-h-[300px] lg:h-[640px] lg:min-h-0">
          <Shimmer className="absolute inset-0" />
          <div className="absolute left-1/4 top-1/3 size-3 rounded-full bg-primary/20" />
          <div className="absolute left-1/2 top-1/2 size-3 rounded-full bg-primary/20" />
          <div className="absolute left-2/3 top-2/3 size-3 rounded-full bg-primary/20" />
          <div className="absolute inset-x-3 bottom-3 h-[172px] rounded-3xl border border-outline-variant bg-surface/90 lg:hidden" />
        </div>
      </div>
    </div>
  );
}

export function ListingsSkeleton({
  count = 6,
  variant = 'grid',
}: {
  count?: number;
  variant?: 'grid' | 'list';
}) {
  return (
    <div
      className={cn(
        variant === 'grid' ? 'grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3 max-lg:gap-y-5' : 'space-y-4',
      )}
      aria-label="Loading properties"
      role="status"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ListingCardSkeleton key={index} variant={variant} />
      ))}
    </div>
  );
}
