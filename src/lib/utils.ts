type ClassValue = string | false | null | undefined | Record<string, boolean>;

export function cn(...classes: ClassValue[]) {
  return classes
    .flatMap((value) => {
      if (!value) return [];
      if (typeof value === 'string') return [value];
      return Object.entries(value)
        .filter(([, enabled]) => enabled)
        .map(([className]) => className);
    })
    .join(' ');
}

const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-PH');

export function formatPeso(value: number) {
  return pesoFormatter.format(value).replace('PHP', '₱');
}

export function formatCompactPeso(value: number) {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `₱${Number.isInteger(millions) ? millions.toFixed(0) : millions.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `₱${Math.round(value / 1_000)}K`;
  }
  return `₱${value}`;
}

export function formatNumber(value: number) {
  return numberFormatter.format(value);
}

export function formatArea(value: number) {
  return `${numberFormatter.format(value)} m²`;
}

export function formatPricePerSqm(price: number, area: number) {
  if (!area) return '—';
  return `₱${numberFormatter.format(Math.round(price / area))}/m²`;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`));
}

export function formatRelativeTime(value: string) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(
    new Date(value),
  );
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : plural ?? `${singular}s`;
}

export function wait(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
