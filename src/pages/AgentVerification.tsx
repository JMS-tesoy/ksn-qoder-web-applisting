import { useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Clock3,
  FileText,
  LoaderCircle,
  MessageSquareWarning,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  VERIFICATION_DOCS,
  VERIFICATION_STATUS_META,
} from '../lib/agentServices';
import {
  VERIFICATION_DOC_ACCEPT,
  VERIFICATION_DOC_HINT,
} from '../lib/verificationDocs';
import { formatMemberSince } from '../lib/account';
import { avatarPublicUrl } from '../lib/avatars';
import { cn, formatDate } from '../lib/utils';
import { usePageTitle } from '../lib/usePageTitle';
import { useAuth } from '../context/AuthContext';
import { agentServicesErrorMessage, useAgentServices } from '../context/AgentServicesContext';
import { useToast } from '../context/ToastContext';
import { buttonStyles, Button } from '../components/Button';
import { AgentSectionNav } from '../components/AgentSectionNav';
import { TopographicLines } from '../components/TopographicLines';
import { UserAvatar } from '../components/UserAvatar';

export function AgentVerification() {
  usePageTitle('Agent verification');
  const { user } = useAuth();
  const { verification, missingDocCount, uploadDocument, removeDocument, submitVerification } =
    useAgentServices();
  const { showToast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<(typeof VERIFICATION_DOCS)[number]['id'] | null>(null);

  if (!user) return null;

  const meta = VERIFICATION_STATUS_META[verification.status];
  const attachedCount = VERIFICATION_DOCS.length - missingDocCount;
  const canSubmit = verification.status === 'action_required' && missingDocCount === 0;

  const handleSubmit = async () => {
    if (!canSubmit || busy) return;
    setBusy('submit');
    try {
      await submitVerification();
      showToast('Submitted for KSN review. Your status is saved to your account.');
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const chooseFile = (id: (typeof VERIFICATION_DOCS)[number]['id']) => {
    if (busy) return;
    uploadTargetRef.current = id;
    fileInputRef.current?.click();
  };

  const handleFilePicked = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    const target = uploadTargetRef.current;
    uploadTargetRef.current = null;
    if (!file || !target || busy) return;
    setBusy(target);
    try {
      await uploadDocument(target, file);
      const label = VERIFICATION_DOCS.find((doc) => doc.id === target)?.label ?? 'Document';
      showToast(`${label} uploaded.`);
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async (id: (typeof VERIFICATION_DOCS)[number]['id']) => {
    if (busy) return;
    setBusy(id);
    try {
      await removeDocument(id);
      const label = VERIFICATION_DOCS.find((doc) => doc.id === id)?.label ?? 'Document';
      showToast(`${label} removed.`);
    } catch (error) {
      showToast(agentServicesErrorMessage(error), 'info');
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
              <p className="eyebrow text-on-surface-variant">Agent workspace · Verification</p>
              <h1 className="mt-3 text-balance font-display text-headline-lg text-on-surface sm:text-display-lg">
                Trust, <span className="italic text-on-surface-variant">on record.</span>
              </h1>
              <p className="mt-3 hidden max-w-xl text-body-md leading-relaxed text-on-surface-variant sm:block">
                Upload each document, submit it to KSN, and follow the review from your
                account.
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
                  : 'border-outline-variant bg-surface-low max-lg:bg-surface',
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
                        ? 'Verification complete'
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
                    Documents uploaded
                  </p>
                </div>
              </div>

              {verification.status === 'action_required' && verification.reviewNote ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-secondary-container bg-secondary-container/50 p-4">
                  <MessageSquareWarning
                    className="mt-0.5 size-4 shrink-0 text-on-secondary-container"
                    strokeWidth={1.9}
                  />
                  <div>
                    <p className="text-label-md font-bold text-on-surface">
                      Changes requested by KSN review
                    </p>
                    <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant">
                      {verification.reviewNote}
                    </p>
                  </div>
                </div>
              ) : null}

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
                        ? 'All documents are uploaded. Ready to submit for review.'
                        : `Upload ${missingDocCount} more ${missingDocCount === 1 ? 'document' : 'documents'} to submit for review.`}
                    </p>
                    <Button disabled={!canSubmit || busy !== null} onClick={() => void handleSubmit()}>
                      {busy === 'submit' ? 'Submitting...' : 'Submit for review'}
                      <ArrowRight className="size-4" strokeWidth={1.8} />
                    </Button>
                  </div>
                </div>
              )}

              {verification.status === 'in_review' && (
                <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-outline-variant bg-surface p-4">
                  <Clock3 className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={1.9} />
                  <p className="text-label-md leading-relaxed text-on-surface-variant">
                    Submitted and waiting for a KSN admin to review your documents. Your status
                    will update here once the review is complete.
                  </p>
                </div>
              )}

              {verification.status === 'verified' && (
                <div className="mt-5 flex flex-col gap-3 border-t border-primary/20 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-body-md text-on-surface-variant">
                    Your documents were reviewed and approved. Your verified status is saved to
                    your account.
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
                    Upload clear copies of each document. Files are stored privately and
                    reviewed only by KSN admins. {VERIFICATION_DOC_HINT}
                  </p>
                </div>
                <span className="hidden text-label-md text-on-surface-variant sm:block">
                  {attachedCount} of {VERIFICATION_DOCS.length} uploaded
                </span>
              </div>

              <input
                accept={VERIFICATION_DOC_ACCEPT}
                aria-label="Choose a verification document"
                className="sr-only"
                onChange={handleFilePicked}
                ref={fileInputRef}
                type="file"
              />

              <ul className="mt-3 divide-y divide-outline-variant overflow-hidden rounded-2xl border border-outline-variant bg-surface-low max-lg:bg-surface sm:mt-4">
                {VERIFICATION_DOCS.map((doc) => {
                  const file = verification.files[doc.id];
                  const attached = Boolean(file);
                  const locked = verification.status !== 'action_required';
                  const working = busy === doc.id;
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
                        {file ? (
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-label-sm font-semibold text-primary">
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                              <Upload className="size-3 shrink-0" strokeWidth={1.9} />
                              <span className="break-all">{file.name}</span>
                            </span>
                            <span className="rounded-full bg-primary-container px-2 py-0.5 text-label-sm font-bold uppercase text-on-primary-container">
                              {verification.status === 'verified'
                                ? 'Verified'
                                : verification.status === 'in_review'
                                  ? 'Submitted'
                                  : 'Uploaded'}
                            </span>
                          </p>
                        ) : null}
                      </div>
                      {!locked && (
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <Button
                            className="w-full sm:w-auto"
                            disabled={busy !== null}
                            onClick={() => chooseFile(doc.id)}
                            size="sm"
                            variant={attached ? 'outline' : 'primary'}
                          >
                            {working ? (
                              <LoaderCircle
                                className="size-3.5 animate-spin"
                                strokeWidth={1.9}
                              />
                            ) : (
                              <Upload className="size-3.5" strokeWidth={1.9} />
                            )}
                            {working ? 'Uploading…' : attached ? 'Replace' : 'Upload'}
                          </Button>
                          {attached && (
                            <Button
                              className="w-full sm:w-auto"
                              disabled={busy !== null}
                              onClick={() => void handleRemove(doc.id)}
                              size="sm"
                              variant="ghost"
                            >
                              <Trash2 className="size-3.5" strokeWidth={1.9} />
                              Remove
                            </Button>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>

            <p className="max-w-2xl text-label-sm leading-relaxed text-on-surface-variant">
              Documents are stored in private, account-scoped storage. Only you and KSN admins can
              view them, and uploads lock while a submission is under review or once verified.
            </p>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 max-lg:bg-surface">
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
                    Agent profile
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
                    Member since
                  </dt>
                  <dd className="mt-0.5 text-on-surface">
                    {formatMemberSince(user.memberSince)}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-2xl border border-outline-variant bg-surface-low p-5 max-lg:bg-surface">
              <h2 className="text-label-md font-bold uppercase text-on-surface-variant">
                How it fits together
              </h2>
              <ul className="mt-3 space-y-3 text-label-md leading-relaxed text-on-surface-variant">
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Upload each document, then submit for review.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  A KSN admin approves your submission or asks for changes.
                </li>
                <li className="flex gap-2.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-primary" strokeWidth={2.2} />
                  Your status is saved to your account and shown on the workspace strip.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
