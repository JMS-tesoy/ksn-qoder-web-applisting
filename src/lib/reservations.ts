import type { PaymentMethod, ReservationStatus } from '../types';

export const RESERVATION_FEE = 50_000;

export const RESERVATION_STAGES = [
  {
    value: 'reserved',
    label: 'Reserved',
    description: 'The lot is held for 30 days while documents are checked.',
  },
  {
    value: 'due-diligence',
    label: 'Documents & due diligence',
    description: 'Title, survey plan, and tax declaration are checked (illustrative in this prototype).',
  },
  {
    value: 'payments',
    label: 'Payments',
    description: 'Down payment and balance are tracked here; no real payment is processed.',
  },
  {
    value: 'completed',
    label: 'Turnover',
    description: 'Documents are signed and the lot is released to you (illustrative in this prototype).',
  },
] as const satisfies ReadonlyArray<{
  value: Exclude<ReservationStatus, 'cancelled'>;
  label: string;
  description: string;
}>;

export const PAYMENT_METHODS: ReadonlyArray<{
  value: PaymentMethod;
  label: string;
  note: string;
}> = [
  { value: 'bank', label: 'Bank transfer', note: 'BPI or BDO · 1-2 business days' },
  { value: 'gcash', label: 'GCash', note: 'Instant mobile transfer' },
  { value: 'card', label: 'Card', note: 'Visa or Mastercard · 2.9% fee' },
];

export function stageIndex(status: ReservationStatus) {
  return RESERVATION_STAGES.findIndex((stage) => stage.value === status);
}

export function nextReservationStatus(status: ReservationStatus) {
  const index = stageIndex(status);
  if (index < 0 || index >= RESERVATION_STAGES.length - 1) return null;
  return RESERVATION_STAGES[index + 1].value;
}

export function downPayment(price: number) {
  return Math.round((price * 0.1) / 1000) * 1000;
}

export function methodLabel(method: PaymentMethod) {
  return PAYMENT_METHODS.find((option) => option.value === method)?.label ?? method;
}

export function holdUntil(reservedAt: string) {
  return new Date(new Date(reservedAt).getTime() + 30 * 24 * 60 * 60 * 1000);
}
