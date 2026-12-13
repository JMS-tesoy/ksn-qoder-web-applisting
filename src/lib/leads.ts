import type { LeadSource, LeadStatus } from '../types';

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; className: string; dotClassName: string }
> = {
  new: {
    label: 'New',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  contacted: {
    label: 'Contacted',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  qualified: {
    label: 'Qualified',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
  closed: {
    label: 'Closed',
    className: 'bg-surface-container text-on-surface-variant',
    dotClassName: 'bg-outline',
  },
};

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  viewing: 'Visit request',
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
