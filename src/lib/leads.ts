import type { LeadSource, LeadStatus } from '../types';

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; className: string; dotClassName: string }
> = {
  new: {
    label: 'New',
    className:
      'border-clay/20 bg-clay/[0.08] text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]',
    dotClassName: 'bg-clay',
  },
  contacted: {
    label: 'Contacted',
    className:
      'border-sun/40 bg-sun/[0.12] text-[#8A6218] dark:border-sun/30 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-sun',
  },
  qualified: {
    label: 'Qualified',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  closed: {
    label: 'Closed',
    className:
      'border-ink/10 bg-transparent text-ink/40 dark:border-white/10 dark:text-canvas/35',
    dotClassName: 'bg-ink/25 dark:bg-canvas/25',
  },
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  viewing: 'Viewing request',
  offer: 'Offer',
  inquiry: 'Inquiry',
  direct: 'Direct',
};

export const LEAD_STATUS_ORDER: Record<LeadStatus, number> = {
  new: 0,
  contacted: 1,
  qualified: 2,
  closed: 3,
};

export const LEAD_STATUS_FLOW: Record<LeadStatus, LeadStatus | null> = {
  new: 'contacted',
  contacted: 'qualified',
  qualified: 'closed',
  closed: null,
};
