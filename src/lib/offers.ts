import type { OfferStatus, OfferTerms } from '../types';

export const OFFER_STATUS_META: Record<
  OfferStatus,
  { label: string; className: string; dotClassName: string }
> = {
  submitted: {
    label: 'Submitted',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  countered: {
    label: 'Countered',
    className: 'bg-secondary-container text-on-secondary-container',
    dotClassName: 'bg-secondary',
  },
  accepted: {
    label: 'Accepted',
    className: 'bg-primary-container text-on-primary-container',
    dotClassName: 'bg-primary',
  },
  declined: {
    label: 'Declined',
    className: 'bg-error-container text-on-error-container',
    dotClassName: 'bg-error',
  },
  withdrawn: {
    label: 'Withdrawn',
    className: 'bg-surface-container text-on-surface-variant',
    dotClassName: 'bg-outline',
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
