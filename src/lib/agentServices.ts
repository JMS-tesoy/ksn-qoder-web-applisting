import type {
  AgentVerificationDocId,
  AgentVerificationStatus,
  BillingCycle,
  BillingPlanId,
  BoostPackageId,
  PaymentMethodKind,
} from '../types';

export interface BillingPlan {
  id: BillingPlanId;
  name: string;
  tagline: string;
  priceMonthly: number;
  listingLimit: number;
  features: string[];
}

export const BILLING_PLANS: BillingPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For a small, focused portfolio.',
    priceMonthly: 0,
    listingLimit: 3,
    features: ['Up to 3 live listings', 'Standard listing placement', 'Buyer inquiry inbox'],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For active independent advisors.',
    priceMonthly: 1499,
    listingLimit: 15,
    features: ['Up to 15 live listings', 'Priority listing review', 'Lead inbox & visit tracker'],
  },
  {
    id: 'brokerage',
    name: 'Brokerage',
    tagline: 'For teams and multi-agent offices.',
    priceMonthly: 3999,
    listingLimit: 60,
    features: ['Up to 60 live listings', 'Team lead routing', 'Priority advisor support'],
  },
];

export function planById(id: BillingPlanId) {
  return BILLING_PLANS.find((plan) => plan.id === id) ?? BILLING_PLANS[1];
}

export function planPrice(plan: BillingPlan, cycle: BillingCycle) {
  return cycle === 'annual' ? plan.priceMonthly * 10 : plan.priceMonthly;
}

export function billingCycleLabel(cycle: BillingCycle) {
  return cycle === 'annual' ? 'Annual' : 'Monthly';
}

export const PAYMENT_METHOD_KINDS: Array<{ value: PaymentMethodKind; label: string }> = [
  { value: 'gcash', label: 'GCash' },
  { value: 'card', label: 'Card' },
  { value: 'bank', label: 'Bank transfer' },
];

export function paymentMethodLabel(kind: PaymentMethodKind) {
  return PAYMENT_METHOD_KINDS.find((option) => option.value === kind)?.label ?? 'Payment method';
}

export const VERIFICATION_DOCS: Array<{
  id: AgentVerificationDocId;
  label: string;
  description: string;
  fileName: string;
}> = [
  {
    id: 'identity',
    label: 'Government ID',
    description: 'A clear copy of your passport, driver’s licence, UMID, or PRC ID.',
    fileName: 'government-id-demo.pdf',
  },
  {
    id: 'license',
    label: 'PRC broker licence',
    description: 'Current real estate broker licence, if you practise under a PRC licence.',
    fileName: 'prc-licence-demo.pdf',
  },
  {
    id: 'authority',
    label: 'Seller authority',
    description: 'Signed authority to sell, or proof you own the parcel you are listing.',
    fileName: 'seller-authority-demo.pdf',
  },
];

export const VERIFICATION_STATUS_META: Record<
  AgentVerificationStatus,
  { label: string; note: string; className: string }
> = {
  action_required: {
    label: 'Action needed',
    note: 'Attach the remaining demo documents to submit for review.',
    className: 'bg-secondary-container text-on-secondary-container',
  },
  in_review: {
    label: 'In review',
    note: 'Your demo submission is recorded in this browser only — no KSN reviewer receives it.',
    className: 'bg-primary-container text-on-primary-container',
  },
  verified: {
    label: 'Demo verified',
    note: 'All demo requirements are complete for this session. No real credential check was performed.',
    className: 'bg-primary text-on-primary',
  },
};

export const BOOST_PACKAGES: Array<{
  id: BoostPackageId;
  name: string;
  days: number;
  price: number;
  tagline: string;
  placement: string;
}> = [
  {
    id: 'spotlight',
    name: 'Spotlight',
    days: 3,
    price: 499,
    tagline: 'A short push for a new listing.',
    placement: 'Highlighted card · 3 days',
  },
  {
    id: 'featured',
    name: 'Featured',
    days: 7,
    price: 1199,
    tagline: 'A full week near the front of results.',
    placement: 'Featured placement · 7 days',
  },
  {
    id: 'top',
    name: 'Top of search',
    days: 14,
    price: 2499,
    tagline: 'Two weeks at the top of matching searches.',
    placement: 'Top placement · 14 days',
  },
];

export function boostPackageById(id: BoostPackageId) {
  return BOOST_PACKAGES.find((item) => item.id === id) ?? BOOST_PACKAGES[0];
}
