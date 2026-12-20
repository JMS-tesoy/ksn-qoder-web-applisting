import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  Paperclip,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { VERIFICATION_DOCS, VERIFICATION_STATUS_META } from '../lib/agentServices';
import { formatMemberSince } from '../lib/account';
import { avatarPublicUrl } from '../lib/avatars';
import { cn, formatDate } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { useAgentServices } from '../context/AgentServicesContext';
import { useToast } from '../context/ToastContext';
import { buttonStyles, Button } from '../components/Button';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { TopographicLines } from '../components/TopographicLines';
import { UserAvatar } from '../components/UserAvatar';

export function AgentVerification() {
  usePageTitle('Agent verification');
  const { user } = useAuth();
  const {
    verification,
    missingDocCount,
    toggleDocument,
    submitVerification,
    simulateVerificationReview,
  } = useAgentServices();
  const { showToast } = useToast();

  if (!user) return null;

  const meta = VERIFICATION_STATUS_META[verification.status];
  const attachedCount = VERIFICATION_DOCS.length - missingDocCount;
  const canSubmit = verification.status === 'action_required' && missingDocCount === 0;

  const handleSubmit = () => {
    if (!canSubmit) return;
    submitVerification();
    showToast('Submitted for demo review. No documents left your browser.');
  };

  const handleReview = (approved: boolean) => {
    simulateVerificationReview(approved);
    showToast(
      approved
        ? 'Verification approved in this demo session.'
        : 'Review requested updated licence and authority documents.',
    );
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-outline-variant bg-surface-container">
        <TopographicLines className="absolute -right-52 -top-64 h-[720px] w-[720px] text-primary/[0.045]" />
        <div className="container-wide relative pb-6 pt-4 sm:pb-10 sm:pt-9">
          <AgentSectionNav />
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 max-w-2xl">
              <p className="eyebrow text-on-surface-variant">Agent workspace · Verification</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Trust, <span className="italic text-on-surface-variant">on record.</span>
              </h1>
              <p className="mt-3 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block">
                Walk through how a document review would work in a live KSN service — these are
                demo steps only, kept in this browser tab.
              </p>
            </div>
            <span
              className={cn(
                'inline-flex h-10 w-fit items-center gap-2 rounded-full px-4 text-label-md font-bold uppercase',
                meta.className,
              )}
            >
              <ShieldCheck className="size-3.5" strokeWidth={2} />
              {meta.label}
            </span>
          </div>
        </div>
      </section>

      <div className="container-wide pb-12 pt-6 sm:pb-20 sm:pt-9">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
          <div className="min-w-0 space-y-5">
            <section
              className={cn(
                'rounded-3xl border p-5 sm:p-6',
                verification.status === 'verified'
                  ? 'border-primary/30 bg-primary-container/60'
                  : 'border-outline-variant bg-surface-low',
              )}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'grid size-11 shrink-0 place-items-center rounded-full',
                      verification.status === 'verified'
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-primary',
                    )}
                  >
                    {verification.status === 'verified' ? (
                      <BadgeCheck className="size-5" strokeWidth={1.8} />
                    ) : verification.status === 'in_review' ? (
                      <Clock3 className="size-5" strokeWidth={1.8} />
                    ) : (
                      <ShieldCheck className="size-5" strokeWidth={1.8} />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-headline-md text-on-surface">
                      {verification.status === 'verified'
                        ? 'Demo verification complete'
                        : verification.status === 'in_review'
                          ? 'Submitted for review'
                          : 'Finish your verification'}
                    </h2>
                    <p className="mt-1.5 max-w-lg text-body-md leading-relaxed text-on-surface-variant">
                      {meta.note}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-label-md text-on-surface-variant">
                      {verification.submittedAt && (
                        <span>
                          Submitted {formatDate(verification.submittedAt.slice(0, 10))}
                        </span>
                      )}
                      {verification.reviewedAt && (
                        <span>
                          Reviewed {formatDate(verification.reviewedAt.slice(0, 10))}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 rounded-2xl border border-outline-variant bg-surface px-4 py-3 text-center">
                  <p className="font-display text-headline-md leading-none text-on-surface">
                    {attachedCount}/{VERIFICATION_DOCS.length}
                  </p>
                  <p className="mt-1.5 text-label-sm font-bold uppercase text-on-surface-variant">
                    Documents attached
                  </p>
                </div>
              </div>

              {verification.status === 'action_required' && (
                <div className="mt-5 border-t border-outline-variant pt-4">
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{
                        width: `${Math.round((attachedCount / VERIFICATION_DOCS.length) * 100)}%`,
                      }}
                    />
                  </div>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-label-md text-on-surface-variant">
                      {missingDocCount === 0
                        ? 'All demo documents are attached. Ready to submit for review.'
                        : `Attach ${missingDocCount} more ${missingDocCount === 1 ? 'document' : 'documents'} to submit for review.`}
                    </p>
                    <Button disabled={!canSubmit} onClick={handleSubmit}>
                      Submit for review
                      <ArrowRight className="size-4" strokeWidth={1.8} />
                    </Button>
                  </div>
                </div>
              )}

              {verification.status === 'in_review' && (
                <div className="mt-5 rounded-2xl border border-outline-variant bg-surface p-4">
                  <div className="flex items-center gap-2">
                    <Clock3 className="size-3.5 text-primary" strokeWidth={1.9} />
                    <p className="text-label-md font-bold uppercase text-on-surface-variant">
                      Prototype shortcut
                    </p>
                  </div>
                  <p className="mt-2 text-label-md leading-relaxed text-on-surface-variant">
                    No real reviewer is attached to this demo. Preview the next state below.
                  </p>
                  <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                    <Button onClick={() => handleReview(true)} size="sm">
                      <CheckCircle2 className="size-3.5" strokeWidth={1.9} />
                      Approve verification
                    </Button>
                    <Button onClick={() => handleReview(false)} size="sm" variant="outline">
                      <RotateCcw className="size-3.5" strokeWidth={1.9} />
                      Request changes
                    </Button>
                  </div>
                </div>
              )}

              {verification.status === 'verified' && (
                <div className="mt-5 flex flex-col gap-3 border-t border-primary/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-body-md text-on-surface-variant">
                    Your demo profile shows as demo-verified for this session only — nothing was
                    submitted to KSN.
                  </p>
                  <Link className={buttonStyles('outline', 'sm')} to="/agent">
                    Back to workspace
                    <ArrowRight className="size-3.5" strokeWidth={1.9} />
                  </Link>
                </div>
              )}
            </section>

            <section>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-headline-sm text-on-surface sm:text-headline-md">
                    Required documents
                  </h2>
                  <p className="mt-1 text-label-md text-on-surface-variant">
                    Demo placeholders only — nothing is uploaded.
                  </p>
                </div>
                <span className="hidden text-label-md text-on-surface-variant sm:block">
                  {attachedCount} of {VERIFICATION_DOCS.length} attached
                </span>
              </div>

              <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low sm:mt-4">
                {VERIFICATION_DOCS.map((doc) => {
                  const attached = verification.documents[doc.id];
                  const locked = verification.status !== 'action_required';
                  return (
                    <li
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5"
                      key={doc.id}
                    >
                      <span
                        className={cn(
                          'grid size-10 shrink-0 place-items-center rounded-xl',
                          attached
                            ? 'bg-primary-container text-primary'
                            : 'bg-surface-container text-on-surface-variant',
                        )}
                      >
                        {attached ? (
                          <Check className="size-4" strokeWidth={2.2} />
                        ) : (
                          <FileText className="size-4" strokeWidth={1.8} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-label-lg font-bold text-on-surface">{doc.label}</p>
                        <p className="mt-0.5 text-label-md leading-relaxed text-on-surface-variant">
                          {doc.description}
                        </p>
                        {attached && (
                          <p className="mt-1.5 inline-flex items-center gap-1.5 text-label-sm font-semibold text-primary">
                            <Paperclip className="size-3" strokeWidth={1.9} />
                            {verification.status === 'verified' ? 'Demo verified' : 'Attached'} ·{' '}
                            {doc.fileName}
                          </p>
                        )}
                      </div>
                      {!locked && (
                        <Button
                          aria-pressed={attached}
                          className="w-full shrink-0 sm:w-auto"
                          onClick={() => toggleDocument(doc.id)}
                          size="sm"
                          variant={attached ? 'ghost' : 'outline'}
                        >
                          {attached ? 'Remove' : 'Attach demo'}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <p className="max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
              Prototype verification — attachments are demo placeholders kept in this browser tab,
              and no identity, licence, or title check is actually performed. Everything resets
              when you refresh.
            </p>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5">
              <div className="flex items-center gap-3">
                <UserAvatar
                  name={user.name}
                  size="md"
                  src={avatarPublicUrl(user.avatarPath)}
                  tone={user.avatarTone}
                />
                <div className="min-w-0">
                  <p className="truncate font-display text-title-md text-on-surface">
                    {user.name}
                  </p>
                  <p className="mt-0.5 truncate text-label-md text-on-surface-variant">
                    Demo agent profile
                  </p>
                </div>
              </div>
              <dl className="mt-4 space-y-3 border-t border-outline-variant pt-4 text-label-md">
                <div>
                  <dt className="text-label-sm font-bold uppercase text-on-surface-variant">
                    Email
                  </dt>
                  <dd className="mt-0.5 break-all text-on-surface">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-label-sm font-bold uppercase text-on-surface-variant">
                    Mobile
                  </dt>
                  <dd className="mt-0.5 text-on-surface">{user.phone || 'Not provided'}</dd>
                </div>
                <div>
                  <dt className="text-label-sm font-bold uppercase text-on-surface-variant">
                    Demo profile since
                  </dt>
                  <dd className="mt-0.5 text-on-surface">
                    {formatMemberSince(user.memberSince)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5">
              <h2 className="text-label-md font-bold uppercase text-on-surface-variant">
                How it fits together
              </h2>
              <ul className="mt-3 space-y-3 text-label-md leading-relaxed text-on-surface-variant">
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Attach each demo document, then submit the file for review.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Preview both outcomes — approved, or changes requested.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Your status appears on the workspace tools strip.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
