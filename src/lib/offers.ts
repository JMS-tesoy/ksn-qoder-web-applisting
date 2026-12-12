import type { OfferStatus, OfferTerms } from '../types';

export const OFFER_STATUS_META: Record<
  OfferStatus,
  { label: string; className: string; dotClassName: string }
> = {
  submitted: {
    label: 'Submitted',
    className:
      'border-clay/20 bg-clay/[0.08] text-clay dark:border-clay/25 dark:bg-clay/10 dark:text-[#E7A88D]',
    dotClassName: 'bg-clay',
  },
  countered: {
    label: 'Countered',
    className:
      'border-sun/40 bg-sun/[0.12] text-[#8A6218] dark:border-sun/30 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-sun',
  },
  accepted: {
    label: 'Accepted',
    className:
      'border-forest/20 bg-forest/[0.07] text-forest dark:border-sun/25 dark:bg-sun/10 dark:text-sun',
    dotClassName: 'bg-forest dark:bg-sun',
  },
  declined: {
    label: 'Declined',
    className:
      'border-ink/10 bg-transparent text-ink/40 dark:border-white/10 dark:text-canvas/35',
    dotClassName: 'bg-ink/25 dark:bg-canvas/25',
  },
  withdrawn: {
    label: 'Withdrawn',
    className:
      'border-ink/10 bg-transparent text-ink/40 dark:border-white/10 dark:text-canvas/35',
    dotClassName: 'bg-ink/25 dark:bg-canvas/25',
  },
};

export const OFFER_TERMS: Array<{ value: OfferTerms; label: string; note: string }> = [
  { value: 'cash', label: 'Cash', note: 'Full payment at closing' },
  { value: 'bank', label: 'Bank loan', note: 'Pre-approved financing' },
  { value: 'installment', label: 'Installments', note: '12–24 monthly payments' },
];

export function offerTermsLabel(terms: OfferTerms) {
  return OFFER_TERMS.find((option) => option.value === terms)?.label ?? terms;
}
