import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type {
  BillingInvoice,
  PaymentMethodKind,
} from '../types';
import {
  BILLING_PLANS,
  PAYMENT_METHOD_KINDS,
  billingCycleLabel,
  paymentMethodLabel,
  planById,
  planPrice,
  type BillingPlan,
} from '../lib/agentServices';
import { formatDate, formatPeso } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAgentListings } from '../context/AgentListingsContext';
import { agentServicesErrorMessage, useAgentServices } from '../context/AgentServicesContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/Button';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { fieldClass, labelClass } from '../components/FormStyles';
import { Modal } from '../components/Modal';
import { TopographicLines } from '../components/TopographicLines';

function PaymentMethodIcon({ kind }: { kind: PaymentMethodKind }) {
  if (kind === 'gcash') return <Smartphone className="size-4" strokeWidth={1.9} />;
  if (kind === 'bank') return <Landmark className="size-4" strokeWidth={1.9} />;
  return <CreditCard className="size-4" strokeWidth={1.9} />;
}

export function AgentBilling() {
  usePageTitle('Agent billing');
  const {
    planId,
    cycle,
    renewalDate,
    invoices,
    paymentMethod,
    changePlan,
    changeCycle,
    payInvoice,
    updatePaymentMethod,
  } = useAgentServices();
  const { liveCount } = useAgentListings();
  const { showToast } = useToast();

  const [planTarget, setPlanTarget] = useState<BillingPlan | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<BillingInvoice | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [methodKind, setMethodKind] = useState<PaymentMethodKind>(paymentMethod.kind);
  const [methodReference, setMethodReference] = useState('');
  const [methodError, setMethodError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const plan = planById(planId);
  const dueInvoices = useMemo(
    () => invoices.filter((invoice) => invoice.status === 'due'),
    [invoices],
  );
  const amountDue = dueInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);

  const openPaymentModal = () => {
    setMethodKind(paymentMethod.kind);
    setMethodReference('');
    setMethodError('');
    setPaymentOpen(true);
  };

  const handleCycleChange = async (nextCycle: 'monthly' | 'annual') => {
    if (nextCycle === cycle || busy) return;
    setBusy('cycle');
    try {
      await changeCycle(nextCycle);
      showToast(
        nextCycle === 'annual'
          ? 'Billing switched to annual.'
          : 'Billing switched to monthly.',
      );
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const confirmPlanChange = async () => {
    if (!planTarget || busy) return;
    setBusy('plan');
    try {
      await changePlan(planTarget.id, cycle);
      showToast(`${planTarget.name} plan is now active.`);
      setPlanTarget(null);
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const confirmPayment = async () => {
    if (!invoiceTarget || busy) return;
    setBusy('pay');
    try {
      await payInvoice(invoiceTarget.id);
      showToast(`${invoiceTarget.id} marked paid. No money moved.`);
      setInvoiceTarget(null);
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handlePaymentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const compact = methodReference.replace(/\s/g, '');
    if (compact.length < 4) {
      setMethodError('Enter at least the last 4 characters of a payment reference.');
      return;
    }
    setBusy('method');
    try {
      await updatePaymentMethod(methodKind, compact);
      showToast(`${paymentMethodLabel(methodKind)} set as your default payment method.`);
      setPaymentOpen(false);
    } catch (error) {
      const message = agentServicesErrorMessage(error);
      setMethodError(message);
      showToast(message, 'info');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-10 sm:pt-9">
          <AgentSectionNav />
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 max-w-2xl">
              <p className="eyebrow text-on-surface-variant">Agent workspace · Billing</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Billing, <span className="italic text-on-surface-variant">plainly.</span>
              </h1>
              <p className="mt-3 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block">
                Your plan, listing allowance, payment method, and invoices — saved to your
                account. No real charges are made.
              </p>
            </div>
            <span className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-4 text-label-md font-bold text-on-surface-variant">
              <ShieldCheck className="size-3.5 text-primary" strokeWidth={1.9} />
              No real charges
            </span>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          <div className="rounded-2xl border border-outline-variant bg-surface-low p-4 sm:p-5">
            <p className="text-label-sm font-bold uppercase text-on-surface-variant">
              Current plan
            </p>
            <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
              {plan.name}
            </p>
            <p className="mt-2 text-label-md text-on-surface-variant">
              {formatPeso(planPrice(plan, cycle))} · {billingCycleLabel(cycle)}
            </p>
          </div>
          <div className="rounded-2xl border border-outline-variant bg-surface-low p-4 sm:p-5">
            <p className="text-label-sm font-bold uppercase text-on-surface-variant">
              Next renewal
            </p>
            <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
              {formatDate(renewalDate)}
            </p>
            <p className="mt-2 text-label-md text-on-surface-variant">
              {formatPeso(planPrice(plan, cycle))} · {cycle === 'annual' ? 'yearly' : 'monthly'}
            </p>
          </div>
          <div className="rounded-2xl border border-outline-variant bg-surface-low p-4 sm:p-5">
            <p className="text-label-sm font-bold uppercase text-on-surface-variant">
              Live listings
            </p>
            <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
              {liveCount} <span className="text-title-md text-on-surface-variant">/ {plan.listingLimit}</span>
            </p>
            <p className="mt-2 text-label-md text-on-surface-variant">
              {Math.max(0, plan.listingLimit - liveCount)} slots remaining on {plan.name}
            </p>
          </div>
        </div>

        {dueInvoices.length > 0 && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-secondary/40 bg-secondary-container p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <p className="text-label-md font-bold text-on-secondary-container">
                {dueInvoices.length} {dueInvoices.length === 1 ? 'invoice' : 'invoices'} awaiting
                payment · {formatPeso(amountDue)}
              </p>
              <p className="mt-0.5 text-label-sm text-on-secondary-container/80">
                Prototype billing — “Pay now” records the payment on your account. No money
                moves.
              </p>
            </div>
            <Button onClick={() => setInvoiceTarget(dueInvoices[0])} size="sm" variant="outline">
              Pay {dueInvoices[0].id}
            </Button>
          </div>
        )}

        <div className="mt-7 grid items-start gap-6 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <div className="min-w-0 space-y-8">
            <section>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                    Plans
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Switch any time; prices update immediately.
                  </p>
                </div>
                <div
                  aria-label="Billing cycle"
                  className="inline-flex w-fit shrink-0 rounded-full border border-outline-variant bg-surface-low p-1"
                  role="group"
                >
                  {(['monthly', 'annual'] as const).map((option) => {
                    const active = cycle === option;
                    return (
                      <button
                        aria-pressed={active}
                        className={
                          active
                            ? 'inline-flex h-8 items-center rounded-full bg-primary px-3.5 text-label-md font-bold text-on-primary transition'
                            : 'inline-flex h-8 items-center rounded-full px-3.5 text-label-md font-bold text-on-surface-variant transition hover:text-on-surface'
                        }
                        key={option}
                        onClick={() => handleCycleChange(option)}
                        type="button"
                      >
                        {option === 'monthly' ? 'Monthly' : 'Annual · 2 months free'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3">
                {BILLING_PLANS.map((option) => {
                  const current = option.id === planId;
                  return (
                    <article
                      className={
                        current
                          ? 'flex flex-col rounded-2xl border-2 border-primary bg-surface-low p-4 sm:p-5'
                          : 'flex flex-col rounded-2xl border border-outline-variant bg-surface-low p-4 sm:p-5'
                      }
                      key={option.id}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-title-md text-on-surface">
                            {option.name}
                          </h3>
                          <p className="mt-1 text-label-sm leading-relaxed text-on-surface-variant">
                            {option.tagline}
                          </p>
                        </div>
                        {current && (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-1 text-label-sm font-bold uppercase text-on-primary">
                            <Check className="size-2.5" strokeWidth={2.4} />
                            Current
                          </span>
                        )}
                      </div>
                      <div className="mt-4">
                        <p className="font-display text-headline-md leading-none text-on-surface">
                          {formatPeso(planPrice(option, cycle))}
                          <span className="ml-1 text-label-md font-semibold text-on-surface-variant">
                            /{cycle === 'annual' ? 'yr' : 'mo'}
                          </span>
                        </p>
                        <p className="mt-1.5 text-label-sm text-on-surface-variant">
                          {cycle === 'annual'
                            ? `${formatPeso(option.priceMonthly)}/mo billed yearly`
                            : option.priceMonthly === 0
                              ? 'Free forever'
                              : 'Billed monthly'}
                        </p>
                      </div>
                      <ul className="mt-4 space-y-2 border-t border-outline-variant pt-4">
                        {option.features.map((feature) => (
                          <li
                            className="flex items-start gap-2 text-label-md leading-snug text-on-surface-variant"
                            key={feature}
                          >
                            <Check
                              className="mt-0.5 size-3.5 shrink-0 text-primary"
                              strokeWidth={2.2}
                            />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-5 flex-1" />
                      {current ? (
                        <p className="text-label-md font-semibold text-primary">
                          Your current plan
                        </p>
                      ) : (
                        <Button
                          className="w-full"
                          onClick={() => setPlanTarget(option)}
                          size="sm"
                          variant="outline"
                        >
                          Switch to {option.name}
                        </Button>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            <section>
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                    Invoices
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Receipts saved to your account.
                  </p>
                </div>
              </div>

              <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low sm:mt-4">
                {invoices.map((invoice) => {
                  const paid = invoice.status === 'paid';
                  return (
                    <li
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                      key={invoice.id}
                    >
                      <span
                        className={
                          paid
                            ? 'grid size-10 shrink-0 place-items-center rounded-xl bg-primary-container text-primary'
                            : 'grid size-10 shrink-0 place-items-center rounded-xl bg-surface-container text-on-surface-variant'
                        }
                      >
                        <FileText className="size-4" strokeWidth={1.8} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-label-sm font-bold uppercase text-on-surface-variant">
                          {invoice.id}
                        </p>
                        <p className="mt-0.5 text-label-lg font-semibold text-on-surface">
                          {invoice.description}
                        </p>
                        <p className="mt-0.5 text-label-md text-on-surface-variant">
                          Issued {formatDate(invoice.issuedAt)}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span
                          className={
                            paid
                              ? 'inline-flex items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-primary-container'
                              : 'inline-flex items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-secondary-container'
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={
                              paid
                                ? 'size-1.5 rounded-full bg-primary'
                                : 'size-1.5 rounded-full bg-secondary'
                            }
                          />
                          {paid ? 'Paid' : 'Due'}
                        </span>
                        <span className="min-w-[76px] text-right text-body-md font-bold text-on-surface">
                          {formatPeso(invoice.amount)}
                        </span>
                        {!paid && (
                          <Button
                            onClick={() => setInvoiceTarget(invoice)}
                            size="sm"
                            variant="outline"
                          >
                            Pay now
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-label-md font-bold uppercase text-on-surface-variant">
                  Payment method
                </h2>
                <Button onClick={openPaymentModal} size="sm" variant="ghost">
                  Update
                </Button>
              </div>
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-outline-variant bg-surface p-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-container text-primary">
                  <PaymentMethodIcon kind={paymentMethod.kind} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-body-md font-bold text-on-surface">
                    {paymentMethod.label}
                  </p>
                  <p className="mt-0.5 text-label-md text-on-surface-variant">
                    {paymentMethod.detail}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-label-sm leading-relaxed text-on-surface-variant">
                Default for prototype renewals — never charged.
              </p>
            </section>

            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5">
              <h2 className="text-label-md font-bold uppercase text-on-surface-variant">
                Prototype billing
              </h2>
              <ul className="mt-3 space-y-3 text-label-md leading-relaxed text-on-surface-variant">
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Plan changes and invoice statuses are saved to your account.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Paying an invoice only updates its status — no money moves.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Payment methods store only the reference you type.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>

      <Modal
        className="sm:max-w-md"
        label="Switch plan"
        onClose={() => setPlanTarget(null)}
        open={Boolean(planTarget)}
      >
        {planTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant">Change plan</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                Switch to {planTarget.name}?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {formatPeso(planPrice(planTarget, cycle))} per{' '}
              {cycle === 'annual' ? 'year' : 'month'} · up to {planTarget.listingLimit} live
              listings. This prototype updates your workspace instantly and does not charge you.
            </p>
            {liveCount > planTarget.listingLimit && (
              <p className="mt-3 rounded-xl border border-secondary/40 bg-secondary-container p-3 text-label-md leading-relaxed text-on-secondary-container">
                You have {liveCount} live listings right now; {planTarget.name} includes{' '}
                {planTarget.listingLimit}. In a full product, extra listings would need pausing.
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setPlanTarget(null)} variant="outline">
                Keep {plan.name}
              </Button>
              <Button disabled={busy !== null} onClick={() => void confirmPlanChange()}>
                <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                {busy === 'plan' ? 'Switching...' : 'Switch plan'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="sm:max-w-md"
        label="Pay invoice"
        onClose={() => setInvoiceTarget(null)}
        open={Boolean(invoiceTarget)}
      >
        {invoiceTarget && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p className="eyebrow text-on-surface-variant">Pay invoice</p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                Pay {formatPeso(invoiceTarget.amount)}?
              </h2>
            </div>
            <p className="mt-3 text-body-md leading-relaxed text-on-surface-variant">
              {invoiceTarget.id} · {invoiceTarget.description} · issued{' '}
              {formatDate(invoiceTarget.issuedAt)}.
            </p>
            <p className="mt-3 rounded-xl border border-outline-variant bg-surface-container px-3.5 py-3 text-label-md leading-relaxed text-on-surface-variant">
              Prototype payment with {paymentMethod.label} {paymentMethod.detail}. No money moves
              and no real receipt is issued.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy !== null} onClick={() => setInvoiceTarget(null)} variant="outline">
                Not now
              </Button>
              <Button disabled={busy !== null} onClick={() => void confirmPayment()}>
                <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                {busy === 'pay' ? 'Recording...' : 'Simulate payment'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        className="sm:max-w-md"
        label="Update payment method"
        onClose={() => setPaymentOpen(false)}
        open={paymentOpen}
      >
        <form className="p-6 sm:p-8" onSubmit={handlePaymentSubmit}>
          <div className="pr-9">
            <p className="eyebrow text-on-surface-variant">Payment method</p>
            <h2 className="mt-3 font-display text-headline-md text-on-surface">
              Update payment method
            </h2>
          </div>
          <p className="mt-3 text-label-md leading-relaxed text-on-surface-variant">
            Use a made-up reference only. Only the reference you type is saved to your account —
            no real account or card number is needed.
          </p>
          <fieldset className="mt-5">
            <legend className={labelClass}>Method</legend>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHOD_KINDS.map((option) => {
                const active = methodKind === option.value;
                return (
                  <button
                    aria-pressed={active}
                    className={
                      active
                        ? 'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-primary bg-primary px-2 text-label-md font-bold text-on-primary transition'
                        : 'inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-outline-variant bg-surface-low px-2 text-label-md font-bold text-on-surface-variant transition hover:border-primary/30 hover:text-primary'
                    }
                    key={option.value}
                    onClick={() => setMethodKind(option.value)}
                    type="button"
                  >
                    <PaymentMethodIcon kind={option.value} />
                    <span className="hidden sm:inline">{option.label}</span>
                    <span className="sm:hidden">{option.value === 'bank' ? 'Bank' : option.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-4">
            <label className={labelClass} htmlFor="payment-reference">
              Reference or last 4 digits
            </label>
            <input
              aria-describedby={methodError ? 'payment-reference-error' : undefined}
              autoComplete="off"
              className={fieldClass}
              id="payment-reference"
              onChange={(event) => {
                setMethodReference(event.target.value);
                if (methodError) setMethodError('');
              }}
              placeholder="e.g. 0142"
              type="text"
              value={methodReference}
            />
            {methodError && (
              <p
                className="mt-1.5 text-label-md text-tertiary"
                id="payment-reference-error"
                role="alert"
              >
                {methodError}
              </p>
            )}
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button disabled={busy !== null} onClick={() => setPaymentOpen(false)} variant="outline">
              Cancel
            </Button>
            <Button disabled={busy !== null} type="submit">
              {busy === 'method' ? 'Saving...' : 'Save method'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
