import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  LoaderCircle,
  ReceiptText,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { formatDate, formatPeso } from '../lib/utils';
import { boostPackageById } from '../lib/agentServices';
import { formatApplicationTimestamp } from '../lib/agentApplications';
import {
  adminPaymentErrorMessage,
  fetchAdminPayments,
  reviewBoostPayment,
  reviewInvoicePayment,
  type AdminPaymentsData,
  type PendingBoostPayment,
  type PendingInvoicePayment,
} from '../lib/adminPayments';
import { Button, buttonStyles } from '../components/Button';
import { AdminSectionTabs } from '../components/AdminSectionTabs';
import { Modal } from '../components/Modal';
import { TopographicLines } from '../components/TopographicLines';

type DecisionTarget =
  | {
      kind: 'invoice';
      agentId: string;
      invoiceId: string;
      approve: boolean;
      heading: string;
      summary: string;
      description: string;
    }
  | {
      kind: 'boost';
      requestId: string;
      approve: boolean;
      heading: string;
      summary: string;
      description: string;
    };

function invoiceDecision(
  item: PendingInvoicePayment,
  approve: boolean,
): DecisionTarget {
  return {
    kind: 'invoice',
    agentId: item.agentId,
    invoiceId: item.invoice.id,
    approve,
    heading: `${approve ? 'Approve' : 'Reject'} invoice payment?`,
    summary: `${item.invoice.id} · ${item.invoice.description} · ${formatPeso(item.invoice.amount)}`,
    description: approve
      ? `Marks ${item.invoice.id} paid, extends the agent's renewal date, and sends a “Payment confirmed” notification.`
      : `Clears the submitted reference, leaves ${item.invoice.id} due, and sends a “Payment not verified” notification so the agent can submit a new reference.`,
  };
}

function boostDecision(item: PendingBoostPayment, approve: boolean, listingTitle: string): DecisionTarget {
  const pkg = boostPackageById(item.request.packageId);
  return {
    kind: 'boost',
    requestId: item.request.id,
    approve,
    heading: `${approve ? 'Approve' : 'Reject'} boost payment?`,
    summary: `${item.request.id} · ${pkg.name} · ${listingTitle} · ${formatPeso(item.request.amount)}`,
    description: approve
      ? `Starts a live ${pkg.name} boost on ${listingTitle} for ${pkg.days} days and sends a “Boost is live” notification. The listing must still be active with no running boost.`
      : `Marks the request as not verified, starts no boost, and sends a “Boost payment not verified” notification.`,
  };
}

export function AdminPayments() {
  usePageTitle('Payment review');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<AdminPaymentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [decision, setDecision] = useState<DecisionTarget | null>(null);
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchAdminPayments()
      .then((result) => {
        if (cancelled) return;
        setData(result);
      })
      .catch((failure) => {
        if (!cancelled) setLoadError(adminPaymentErrorMessage(failure));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const totals = useMemo(() => {
    const invoices = data?.invoices ?? [];
    const boosts = data?.boosts ?? [];
    return {
      invoiceCount: invoices.length,
      invoiceTotal: invoices.reduce((sum, item) => sum + item.invoice.amount, 0),
      boostCount: boosts.length,
      boostTotal: boosts.reduce((sum, item) => sum + item.request.amount, 0),
      decisionCount: data?.decisions.length ?? 0,
    };
  }, [data]);

  const openDecision = (target: DecisionTarget) => {
    setDecision(target);
    setActionError('');
  };

  const closeDecision = () => {
    if (busy) return;
    setDecision(null);
    setActionError('');
  };

  const handleConfirm = async () => {
    if (!decision || busy) return;
    setBusy(true);
    setActionError('');
    try {
      if (decision.kind === 'invoice') {
        await reviewInvoicePayment(decision.agentId, decision.invoiceId, decision.approve);
        setData((current) =>
          current
            ? {
                ...current,
                invoices: current.invoices.filter(
                  (item) =>
                    !(
                      item.agentId === decision.agentId &&
                      item.invoice.id === decision.invoiceId
                    ),
                ),
              }
            : current,
        );
        showToast(
          decision.approve
            ? `Invoice ${decision.invoiceId} marked paid. The renewal date was extended.`
            : `Payment for ${decision.invoiceId} rejected. The invoice stays due.`,
        );
      } else {
        await reviewBoostPayment(decision.requestId, decision.approve);
        setData((current) =>
          current
            ? {
                ...current,
                boosts: current.boosts.filter((item) => item.request.id !== decision.requestId),
              }
            : current,
        );
        showToast(
          decision.approve
            ? 'Boost approved. The placement is now live.'
            : 'Boost payment rejected. No boost was started.',
        );
      }
      setDecision(null);
      setReloadKey((value) => value + 1);
    } catch (failure) {
      setActionError(adminPaymentErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const listingTitleFor = (listingId: string) => data?.listings[listingId] ?? listingId;
  const agentLabelFor = (agentId: string) => {
    const agent = data?.agents[agentId];
    if (!agent) return 'Agent';
    return agent.email ? `${agent.name} · ${agent.email}` : agent.name;
  };

  const rejectButtonClass = 'border-error/30 text-error hover:bg-error-container';

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container">
        <TopographicLines className="absolute -right-56 -top-64 h-[720px] w-[720px] text-primary/[0.04]" />
        <div className="container-wide relative pb-7 pt-4 sm:pb-10 sm:pt-9">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-label-md font-medium text-on-surface-variant lg:flex"
          >
            <Link className="transition hover:text-on-surface" to="/account">
              Your account
            </Link>
            <span aria-hidden="true" className="text-outline">
              /
            </span>
            <Link className="transition hover:text-on-surface" to="/admin/agents">
              Admin review
            </Link>
            <span aria-hidden="true" className="text-outline">
              /
            </span>
            <span aria-current="page">Payment review</span>
          </nav>
          <AdminSectionTabs active="payments" />

          <div className="mt-4 flex flex-col gap-4 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow text-on-surface-variant">Administrator review</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Payment review
              </h1>
              <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
                Confirm or reject manual payment references submitted by agents for invoices and
                listing boosts. Approving an invoice extends the agent&apos;s renewal date;
                approving a boost activates it.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
              {user ? (
                <span className="hidden text-label-md text-on-surface-variant sm:block">
                  Signed in as <span className="font-semibold text-on-surface">{user.name}</span>
                </span>
              ) : null}
              <Button
                disabled={loading}
                onClick={() => setReloadKey((value) => value + 1)}
                variant="outline"
              >
                <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} strokeWidth={1.8} />
                Refresh
              </Button>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <FileText className="size-3.5" strokeWidth={1.9} />
                Invoice payments
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.invoiceCount}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                {formatPeso(totals.invoiceTotal)} awaiting confirmation
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <Rocket className="size-3.5" strokeWidth={1.9} />
                Boost payments
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.boostCount}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                {formatPeso(totals.boostTotal)} awaiting confirmation
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <ReceiptText className="size-3.5" strokeWidth={1.9} />
                Recent decisions
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.decisionCount}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Latest confirmed or rejected payments
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        {loading ? (
          <section className="surface flex items-center gap-3 rounded-2xl p-6">
            <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.9} />
            <div>
              <p className="font-display text-headline-sm text-on-surface">Loading payments…</p>
              <p className="mt-1 text-body-md text-on-surface-variant">
                Fetching submitted payment references.
              </p>
            </div>
          </section>
        ) : loadError ? (
          <section className="surface rounded-2xl p-6">
            <span className="grid size-11 place-items-center rounded-full bg-error-container text-on-error-container">
              <ShieldAlert className="size-5" strokeWidth={1.8} />
            </span>
            <h2 className="mt-4 font-display text-headline-md text-on-surface">
              We couldn&apos;t load payments.
            </h2>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">{loadError}</p>
            <Button
              className="mt-4"
              onClick={() => setReloadKey((value) => value + 1)}
              variant="outline"
            >
              <RotateCcw className="size-3.5" strokeWidth={1.9} />
              Try again
            </Button>
          </section>
        ) : (
          <div className="space-y-6">
            <section className="surface overflow-hidden rounded-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4 sm:px-5">
                <div>
                  <p className="eyebrow text-on-surface-variant">Pending queue</p>
                  <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                    Invoice payments
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Agent-submitted references for due invoices, oldest first.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                  <CreditCard className="size-3.5" strokeWidth={1.9} />
                  {totals.invoiceCount}
                </span>
              </div>
              {(data?.invoices.length ?? 0) === 0 ? (
                <div className="px-5 py-8">
                  <p className="font-display text-headline-sm text-on-surface">
                    No invoice payments waiting.
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                    When an agent submits a payment reference for a due invoice, it appears here
                    for confirmation.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {(data?.invoices ?? []).map((item) => (
                    <li
                      className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                      key={`${item.agentId}-${item.invoice.id}`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                          {item.invoice.id} · submitted {formatApplicationTimestamp(item.submittedAt)}
                        </p>
                        <p className="break-words text-body-md font-bold text-on-surface">
                          {item.invoice.description} · {formatPeso(item.invoice.amount)}
                        </p>
                        <p className="break-words text-label-md text-on-surface-variant">
                          {agentLabelFor(item.agentId)}
                        </p>
                        <p className="break-words text-label-md text-on-surface-variant">
                          Reference:{' '}
                          <span className="font-semibold text-on-surface">
                            {item.invoice.paymentReference ?? '—'}
                          </span>
                        </p>
                        {item.invoice.planId && item.invoice.billingCycle ? (
                          <p className="text-label-sm text-on-surface-variant">
                            {item.invoice.planId} plan · {item.invoice.billingCycle} · issued{' '}
                            {formatDate(item.invoice.issuedAt)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          disabled={busy}
                          onClick={() => openDecision(invoiceDecision(item, true))}
                          size="sm"
                        >
                          <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                          Approve
                        </Button>
                        <button
                          className={buttonStyles('outline', 'sm', rejectButtonClass)}
                          disabled={busy}
                          onClick={() => openDecision(invoiceDecision(item, false))}
                          type="button"
                        >
                          <XCircle className="size-3.5" strokeWidth={1.9} />
                          Reject
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="surface overflow-hidden rounded-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4 sm:px-5">
                <div>
                  <p className="eyebrow text-on-surface-variant">Pending queue</p>
                  <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                    Boost payments
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Boost requests awaiting payment confirmation, oldest first.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                  <Rocket className="size-3.5" strokeWidth={1.9} />
                  {totals.boostCount}
                </span>
              </div>
              {(data?.boosts.length ?? 0) === 0 ? (
                <div className="px-5 py-8">
                  <p className="font-display text-headline-sm text-on-surface">
                    No boost payments waiting.
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                    When an agent submits a payment reference for a boost request, it appears here
                    for confirmation.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {(data?.boosts ?? []).map((item) => {
                    const pkg = boostPackageById(item.request.packageId);
                    const listingTitle = listingTitleFor(item.request.listingId);
                    return (
                      <li
                        className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between"
                        key={item.request.id}
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                            {item.request.id} · submitted{' '}
                            {formatApplicationTimestamp(item.submittedAt)}
                          </p>
                          <p className="break-words text-body-md font-bold text-on-surface">
                            {pkg.name} · {pkg.days} days · {formatPeso(item.request.amount)}
                          </p>
                          <p className="break-words text-label-md text-on-surface-variant">
                            Listing: {listingTitle}
                          </p>
                          <p className="break-words text-label-md text-on-surface-variant">
                            {agentLabelFor(item.agentId)}
                          </p>
                          <p className="break-words text-label-md text-on-surface-variant">
                            Reference:{' '}
                            <span className="font-semibold text-on-surface">
                              {item.request.paymentReference ?? '—'}
                            </span>
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <Button
                            disabled={busy}
                            onClick={() =>
                              openDecision(boostDecision(item, true, listingTitle))
                            }
                            size="sm"
                          >
                            <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                            Approve
                          </Button>
                          <button
                            className={buttonStyles('outline', 'sm', rejectButtonClass)}
                            disabled={busy}
                            onClick={() =>
                              openDecision(boostDecision(item, false, listingTitle))
                            }
                            type="button"
                          >
                            <XCircle className="size-3.5" strokeWidth={1.9} />
                            Reject
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="surface overflow-hidden rounded-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-4 py-4 sm:px-5">
                <div>
                  <p className="eyebrow text-on-surface-variant">History</p>
                  <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                    Recent decisions
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Latest confirmed and rejected invoice and boost payments.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                  <Clock3 className="size-3.5" strokeWidth={1.9} />
                  {totals.decisionCount}
                </span>
              </div>
              {(data?.decisions.length ?? 0) === 0 ? (
                <div className="px-5 py-8">
                  <p className="font-display text-headline-sm text-on-surface">
                    No decisions recorded yet.
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                    Confirmed and rejected payments will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {(data?.decisions ?? []).map((item) => (
                    <li
                      className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5"
                      key={item.id}
                    >
                      <div className="min-w-0">
                        <p className="break-words text-label-md font-bold text-on-surface">
                          {item.title}
                        </p>
                        <p className="mt-0.5 break-words text-label-sm text-on-surface-variant">
                          {item.subtitle}
                        </p>
                        <p className="mt-0.5 text-label-sm text-on-surface-variant">
                          {formatApplicationTimestamp(item.decidedAt)} · {formatPeso(item.amount)}
                        </p>
                      </div>
                      <span
                        className={
                          item.outcome === 'approved'
                            ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-primary-container'
                            : 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-error-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-error-container'
                        }
                      >
                        {item.outcome === 'approved' ? 'Approved' : 'Rejected'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      <Modal
        className="sm:max-w-md"
        label="Confirm payment decision"
        onClose={closeDecision}
        open={Boolean(decision)}
      >
        {decision && (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p
                className={
                  decision.approve
                    ? 'eyebrow text-on-surface-variant'
                    : 'eyebrow text-tertiary'
                }
              >
                {decision.approve ? 'Confirm payment' : 'Reject payment'}
              </p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                {decision.heading}
              </h2>
            </div>
            <p className="mt-3 text-body-md font-semibold leading-relaxed text-on-surface">
              {decision.summary}
            </p>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
              {decision.description}
            </p>
            {actionError ? (
              <p
                className="mt-3 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
                role="alert"
              >
                {actionError}
              </p>
            ) : null}
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button disabled={busy} onClick={closeDecision} variant="outline">
                Cancel
              </Button>
              {decision.approve ? (
                <Button disabled={busy} onClick={() => void handleConfirm()}>
                  {busy ? (
                    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={1.9} />
                  ) : (
                    <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                  )}
                  {busy ? 'Saving…' : 'Confirm approval'}
                </Button>
              ) : (
                <Button disabled={busy} onClick={() => void handleConfirm()} variant="clay">
                  {busy ? (
                    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={1.9} />
                  ) : (
                    <XCircle className="size-3.5" strokeWidth={1.9} />
                  )}
                  {busy ? 'Saving…' : 'Confirm rejection'}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
