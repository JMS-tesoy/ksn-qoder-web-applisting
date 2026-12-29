import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileText,
  LoaderCircle,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePageTitle } from '../lib/usePageTitle';
import { formatDate } from '../lib/utils';
import { formatApplicationTimestamp } from '../lib/agentApplications';
import {
  adminVerificationErrorMessage,
  fetchAdminVerifications,
  reviewAgentVerification,
  type AdminVerificationsData,
  type PendingVerification,
} from '../lib/adminVerifications';
import { Button, buttonStyles } from '../components/Button';
import { AdminSectionTabs } from '../components/AdminSectionTabs';
import { Modal } from '../components/Modal';
import { TopographicLines } from '../components/TopographicLines';
import { textareaClass } from '../components/FormStyles';

interface DecisionTarget {
  item: PendingVerification;
  approve: boolean;
}

const NOTE_LIMIT = 500;

function decisionCopy(item: PendingVerification, approve: boolean) {
  const who = item.agentEmail ? `${item.agentName} · ${item.agentEmail}` : item.agentName;
  return {
    heading: approve
      ? `Approve ${item.agentName}?`
      : `Request changes from ${item.agentName}?`,
    summary: `${who} · ${item.docs.length} ${item.docs.length === 1 ? 'document' : 'documents'}`,
    description: approve
      ? 'Marks the advisor as verified, keeps the uploaded documents on record, and sends a “Verification approved” notification.'
      : 'Returns the submission to the advisor, clears the PRC licence and seller authority uploads (the government ID is kept), and sends a “Verification needs changes” notification.',
  };
}

export function AdminVerifications() {
  usePageTitle('Verification review');
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<AdminVerificationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [decision, setDecision] = useState<DecisionTarget | null>(null);
  const [note, setNote] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetchAdminVerifications()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((failure) => {
        if (!cancelled) setLoadError(adminVerificationErrorMessage(failure));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const totals = useMemo(() => {
    const decisions = data?.decisions ?? [];
    return {
      queue: data?.queue.length ?? 0,
      approved: decisions.filter((item) => item.outcome === 'approved').length,
      changes: decisions.filter((item) => item.outcome === 'changes_requested').length,
      decisions: decisions.length,
    };
  }, [data]);

  const openDecision = (item: PendingVerification, approve: boolean) => {
    setDecision({ item, approve });
    setNote('');
    setActionError('');
  };

  const closeDecision = () => {
    if (busy) return;
    setDecision(null);
    setNote('');
    setActionError('');
  };

  const handleConfirm = async () => {
    if (!decision || busy) return;
    const trimmed = note.trim();
    if (trimmed.length > NOTE_LIMIT) {
      setActionError(`Keep the review note under ${NOTE_LIMIT} characters.`);
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      await reviewAgentVerification(decision.item.agentId, decision.approve, trimmed);
      setData((current) =>
        current
          ? {
              ...current,
              queue: current.queue.filter((item) => item.agentId !== decision.item.agentId),
            }
          : current,
      );
      showToast(
        decision.approve
          ? `${decision.item.agentName} is now verified.`
          : `Changes requested from ${decision.item.agentName}.`,
      );
      setDecision(null);
      setNote('');
      setReloadKey((value) => value + 1);
    } catch (failure) {
      setActionError(adminVerificationErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  };

  const rejectButtonClass = 'border-error/30 text-error hover:bg-error-container';
  const copy = decision ? decisionCopy(decision.item, decision.approve) : null;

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
            <span aria-current="page">Verification review</span>
          </nav>
          <AdminSectionTabs active="verifications" />

          <div className="mt-4 flex flex-col gap-4 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow text-on-surface-variant">Administrator review</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Verification review
              </h1>
              <p className="mt-3 max-w-2xl text-body-md leading-relaxed text-on-surface-variant">
                Inspect the documents advisors submitted for verification, then approve the
                advisor or request changes with a note.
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
                <Clock3 className="size-3.5" strokeWidth={1.9} />
                Awaiting review
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.queue}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Submitted by advisors, oldest first
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <ShieldCheck className="size-3.5" strokeWidth={1.9} />
                Approved
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.approved}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Recent approvals
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface px-4 py-3.5">
              <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                <MessageSquareWarning className="size-3.5" strokeWidth={1.9} />
                Changes requested
              </span>
              <p className="mt-2 font-display text-headline-md leading-none text-on-surface">
                {totals.changes}
              </p>
              <p className="mt-1.5 text-label-sm text-on-surface-variant">
                Recent requests sent to advisors
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        {loading && !data ? (
          <section className="surface flex items-center gap-3 rounded-2xl p-6">
            <LoaderCircle className="size-5 animate-spin text-primary" strokeWidth={1.9} />
            <div>
              <p className="font-display text-headline-sm text-on-surface">Loading verifications…</p>
              <p className="mt-1 text-body-md text-on-surface-variant">
                Fetching submitted advisor documents.
              </p>
            </div>
          </section>
        ) : loadError ? (
          <section className="surface rounded-2xl p-6">
            <span className="grid size-11 place-items-center rounded-full bg-error-container text-on-error-container">
              <ShieldAlert className="size-5" strokeWidth={1.8} />
            </span>
            <h2 className="mt-4 font-display text-headline-md text-on-surface">
              We couldn&apos;t load verifications.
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
                    Awaiting review
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Advisor submissions waiting for a decision, oldest first.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                  <ShieldCheck className="size-3.5" strokeWidth={1.9} />
                  {totals.queue}
                </span>
              </div>
              {(data?.queue.length ?? 0) === 0 ? (
                <div className="px-5 py-8">
                  <p className="font-display text-headline-sm text-on-surface">
                    No verifications waiting.
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                    When an advisor submits their documents for review, the submission appears
                    here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {(data?.queue ?? []).map((item) => (
                    <li
                      className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between"
                      key={item.agentId}
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="text-label-sm font-bold uppercase text-on-surface-variant">
                          Submitted {formatApplicationTimestamp(item.submittedAt)}
                        </p>
                        <p className="break-words text-body-md font-bold text-on-surface">
                          {item.agentName}
                        </p>
                        <p className="break-words text-label-md text-on-surface-variant">
                          {item.agentEmail || 'No email on file'}
                        </p>
                        {item.docs.length === 0 ? (
                          <p className="rounded-xl border border-outline-variant bg-surface-container px-3.5 py-2.5 text-label-md text-on-surface-variant">
                            No document files were found for this submission.
                          </p>
                        ) : (
                          <ul className="mt-2 space-y-2">
                            {item.docs.map((doc) => (
                              <li
                                className="flex flex-col gap-2 rounded-xl border border-outline-variant bg-surface-low px-3.5 py-3 max-lg:bg-surface sm:flex-row sm:items-center sm:justify-between"
                                key={doc.doc}
                              >
                                <div className="min-w-0">
                                  <p className="text-label-md font-bold text-on-surface">
                                    {doc.label}
                                  </p>
                                  <p className="mt-0.5 break-all text-label-sm text-on-surface-variant">
                                    {doc.name} · uploaded {formatDate(doc.uploadedAt.slice(0, 10))}
                                  </p>
                                </div>
                                {doc.signedUrl ? (
                                  <a
                                    className={buttonStyles('outline', 'sm', 'shrink-0')}
                                    href={doc.signedUrl}
                                    rel="noopener noreferrer"
                                    target="_blank"
                                  >
                                    <ExternalLink className="size-3.5" strokeWidth={1.9} />
                                    View document
                                  </a>
                                ) : (
                                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                                    <FileText className="size-3.5" strokeWidth={1.9} />
                                    Preview unavailable
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <Button
                          disabled={busy}
                          onClick={() => openDecision(item, true)}
                          size="sm"
                        >
                          <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                          Approve
                        </Button>
                        <button
                          className={buttonStyles('outline', 'sm', rejectButtonClass)}
                          disabled={busy}
                          onClick={() => openDecision(item, false)}
                          type="button"
                        >
                          <XCircle className="size-3.5" strokeWidth={1.9} />
                          Request changes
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
                  <p className="eyebrow text-on-surface-variant">History</p>
                  <h2 className="mt-1 font-display text-headline-sm leading-tight text-on-surface">
                    Recent decisions
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Latest approvals and change requests.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
                  <Clock3 className="size-3.5" strokeWidth={1.9} />
                  {totals.decisions}
                </span>
              </div>
              {(data?.decisions.length ?? 0) === 0 ? (
                <div className="px-5 py-8">
                  <p className="font-display text-headline-sm text-on-surface">
                    No decisions recorded yet.
                  </p>
                  <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
                    Approved and returned verifications will appear here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant">
                  {(data?.decisions ?? []).map((item) => (
                    <li
                      className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5"
                      key={`${item.agentId}-${item.decidedAt}`}
                    >
                      <div className="min-w-0">
                        <p className="break-words text-label-md font-bold text-on-surface">
                          {item.agentName}
                          {item.agentEmail ? ` · ${item.agentEmail}` : ''}
                        </p>
                        <p className="mt-0.5 text-label-sm text-on-surface-variant">
                          {formatApplicationTimestamp(item.decidedAt)}
                        </p>
                        {item.note ? (
                          <p className="mt-1.5 break-words rounded-xl border border-outline-variant bg-surface-low px-3 py-2 text-label-md text-on-surface-variant max-lg:bg-surface">
                            “{item.note}”
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={
                          item.outcome === 'approved'
                            ? 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-primary-container'
                            : 'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-1 text-label-sm font-semibold uppercase text-on-secondary-container'
                        }
                      >
                        {item.outcome === 'approved' ? 'Approved' : 'Changes requested'}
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
        label="Confirm verification decision"
        onClose={closeDecision}
        open={Boolean(decision)}
      >
        {decision && copy ? (
          <div className="p-6 sm:p-8">
            <div className="pr-9">
              <p
                className={
                  decision.approve
                    ? 'eyebrow text-on-surface-variant'
                    : 'eyebrow text-tertiary'
                }
              >
                {decision.approve ? 'Confirm approval' : 'Request changes'}
              </p>
              <h2 className="mt-3 font-display text-headline-md text-on-surface">
                {copy.heading}
              </h2>
            </div>
            <p className="mt-3 text-body-md font-semibold leading-relaxed text-on-surface">
              {copy.summary}
            </p>
            <p className="mt-2 text-body-md leading-relaxed text-on-surface-variant">
              {copy.description}
            </p>
            <label
              className="mt-4 block text-label-md font-bold text-on-surface"
              htmlFor="verification-review-note"
            >
              {decision.approve ? 'Note to advisor (optional)' : 'What needs to change? (optional)'}
            </label>
            <textarea
              className={`${textareaClass} mt-1.5`}
              disabled={busy}
              id="verification-review-note"
              maxLength={NOTE_LIMIT}
              onChange={(event) => setNote(event.currentTarget.value)}
              placeholder={
                decision.approve
                  ? 'Shown on the advisor’s verification page.'
                  : 'Explain which documents need to be uploaded again.'
              }
              rows={3}
              value={note}
            />
            <p className="mt-1 text-right text-label-sm text-on-surface-variant">
              {note.length}/{NOTE_LIMIT}
            </p>
            {actionError ? (
              <p
                className="mt-3 rounded-xl border border-outline-variant bg-error-container px-3.5 py-2.5 text-label-md font-semibold text-on-error-container"
                role="alert"
              >
                {actionError}
              </p>
            ) : null}
            <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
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
                  {busy ? 'Saving…' : 'Send change request'}
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
