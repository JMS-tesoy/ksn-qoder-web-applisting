import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  ImagePlus,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AccountIntent, AvatarTone, UserProfile } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  AVATAR_TONES,
  INTENT_LABELS,
  INTENT_OPTIONS,
  formatMemberSince,
  getProfileCompletion,
} from '../../lib/account';
import {
  AVATAR_ACCEPT,
  AvatarError,
  avatarPublicUrl,
  disposeAvatarPreview,
  prepareAvatar,
  type PreparedAvatar,
} from '../../lib/avatars';
import { cn } from '../../lib/utils';
import { normalizePhone, PHONE_HINT, phoneError } from '../../lib/phone';
import { Button } from '../Button';
import { fieldClass, labelClass, textareaClass } from '../FormStyles';
import { Modal } from '../Modal';
import { UserAvatar } from '../UserAvatar';

interface ProfileDraft {
  name: string;
  email: string;
  phone: string;
  location: string;
  bio: string;
  avatarTone: AvatarTone;
  intent: AccountIntent;
}

function toDraft(user: UserProfile): ProfileDraft {
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
    location: user.location,
    bio: user.bio,
    avatarTone: user.avatarTone,
    intent: user.intent,
  };
}

function photoSizeLabel(bytes: number) {
  const kilobytes = bytes / 1024;
  return kilobytes >= 1024 ? `${(kilobytes / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kilobytes))} KB`;
}

function profilePhotoError(error: unknown) {
  return error instanceof AvatarError
    ? error.message
    : 'We could not update your profile photo. Please try again.';
}

function ProfilePhotoManager({ user }: { user: UserProfile }) {
  const { changeAvatar, removeAvatar } = useAuth();
  const { showToast } = useToast();
  const [candidate, setCandidate] = useState<PreparedAvatar | null>(null);
  const [stage, setStage] = useState<'idle' | 'preparing' | 'saving' | 'removing'>('idle');
  const [error, setError] = useState('');
  const [removeOpen, setRemoveOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const candidateUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (candidateUrlRef.current) disposeAvatarPreview(candidateUrlRef.current);
    },
    [],
  );

  const busy = stage !== 'idle';
  const preparing = stage === 'preparing';
  const saving = stage === 'saving';
  const removing = stage === 'removing';
  const currentSrc = avatarPublicUrl(user.avatarPath);
  const previewSrc = candidate?.previewUrl ?? currentSrc;
  const previewAlt = previewSrc
    ? candidate
      ? `Preview of ${user.name}'s new profile photo`
      : `${user.name}'s profile photo`
    : undefined;

  const replaceCandidate = (next: PreparedAvatar | null) => {
    const nextUrl = next?.previewUrl ?? null;
    if (candidateUrlRef.current && candidateUrlRef.current !== nextUrl) {
      disposeAvatarPreview(candidateUrlRef.current);
    }
    candidateUrlRef.current = nextUrl;
    setCandidate(next);
  };

  const focusPrimary = () => {
    window.setTimeout(() => primaryRef.current?.focus(), 0);
  };

  const chooseFile = () => {
    if (busy) return;
    setError('');
    inputRef.current?.click();
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || busy) return;

    setError('');
    setStage('preparing');
    try {
      const prepared = await prepareAvatar(file);
      if (!mountedRef.current) {
        disposeAvatarPreview(prepared.previewUrl);
        return;
      }
      replaceCandidate(prepared);
      focusPrimary();
    } catch (caught) {
      if (mountedRef.current) setError(profilePhotoError(caught));
    } finally {
      if (mountedRef.current) setStage('idle');
    }
  };

  const saveCandidate = async () => {
    if (!candidate || busy) return;
    setError('');
    setStage('saving');
    try {
      await changeAvatar(candidate);
      if (!mountedRef.current) return;
      replaceCandidate(null);
      showToast('Profile photo updated.');
      focusPrimary();
    } catch (caught) {
      if (mountedRef.current) setError(profilePhotoError(caught));
    } finally {
      if (mountedRef.current) setStage('idle');
    }
  };

  const cancelCandidate = () => {
    if (busy) return;
    setError('');
    replaceCandidate(null);
    focusPrimary();
  };

  const confirmRemove = async () => {
    if (busy) return;
    setError('');
    setStage('removing');
    try {
      await removeAvatar();
      if (!mountedRef.current) return;
      setRemoveOpen(false);
      showToast('Profile photo removed. Your initials avatar is back.');
      focusPrimary();
    } catch (caught) {
      if (mountedRef.current) {
        setRemoveOpen(false);
        setError(profilePhotoError(caught));
      }
    } finally {
      if (mountedRef.current) setStage('idle');
    }
  };

  const primaryLabel = preparing
    ? 'Preparing preview…'
    : saving
      ? 'Saving photo…'
      : candidate
        ? 'Save photo'
        : user.avatarPath
          ? 'Change photo'
          : 'Upload photo';
  const primaryIcon = preparing || saving ? (
    <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} />
  ) : candidate ? (
    <Check className="size-3.5" strokeWidth={2.2} />
  ) : (
    <ImagePlus className="size-3.5" strokeWidth={1.9} />
  );
  const statusMessage =
    stage === 'preparing'
      ? 'Preparing photo preview.'
      : stage === 'saving'
        ? 'Saving photo to your account.'
        : stage === 'removing'
          ? 'Removing your profile photo.'
          : '';

  return (
    <section
      aria-busy={busy}
      aria-labelledby="profile-photo-heading"
      className="surface overflow-hidden rounded-2xl"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant px-5 py-4">
        <div>
          <p className="eyebrow text-on-surface-variant">Profile photo</p>
          <h2
            className="mt-1.5 font-display text-headline-md leading-none text-on-surface"
            id="profile-photo-heading"
          >
            Your face across KSN
          </h2>
        </div>
        <span className="rounded-full border border-primary/15 bg-primary-container px-2.5 py-1 text-label-sm font-bold uppercase text-primary">
          Account-level
        </span>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-7">
        <div className="flex flex-col items-center gap-2">
          <UserAvatar
            alt={previewAlt}
            className="!size-28 !text-headline-lg ring-1 ring-outline-variant/70 sm:!size-32"
            name={user.name}
            size="xl"
            src={previewSrc}
            tone={user.avatarTone}
          />
          <p className="mt-1 text-center text-label-sm font-semibold text-on-surface-variant">
            {candidate ? 'Preview · not saved yet' : user.avatarPath ? 'Current photo' : 'Initials avatar'}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-body-md leading-relaxed text-on-surface-variant">
            Shown in your account menu and workspaces. Only you can change this photo.
          </p>
          <p className="mt-1.5 text-label-md leading-relaxed text-on-surface-variant">
            JPEG, PNG, or WebP, up to 5 MB. We crop to a square and remove location metadata.
          </p>

          <input
            accept={AVATAR_ACCEPT}
            aria-label="Choose a profile photo"
            className="sr-only"
            disabled={busy}
            id="profile-photo-input"
            onChange={handleFile}
            ref={inputRef}
            type="file"
          />

          {candidate ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-1 text-label-sm font-semibold text-on-surface-variant">
              512 × 512 WebP · {photoSizeLabel(candidate.blob.size)}
            </p>
          ) : null}

          <span aria-live="polite" className="sr-only" role="status">
            {statusMessage}
          </span>

          {error ? (
            <p
              className="mt-3 rounded-xl border border-error/25 bg-error-container px-3 py-2 text-label-md font-semibold text-on-error-container"
              role="alert"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col-reverse gap-2.5 sm:flex-row sm:flex-wrap">
            {candidate ? (
              <Button disabled={busy} onClick={cancelCandidate} size="sm" variant="outline">
                Cancel
              </Button>
            ) : user.avatarPath ? (
              <Button
                disabled={busy}
                onClick={() => setRemoveOpen(true)}
                size="sm"
                variant="ghost"
              >
                <Trash2 className="size-3.5" strokeWidth={1.9} />
                Remove photo
              </Button>
            ) : null}
            <Button
              disabled={busy}
              onClick={candidate ? saveCandidate : chooseFile}
              ref={primaryRef}
              size="sm"
            >
              {primaryIcon}
              {primaryLabel}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        className="sm:max-w-md"
        label="Remove profile photo"
        onClose={() => {
          if (!removing) setRemoveOpen(false);
        }}
        open={removeOpen}
      >
        <div className="p-6 sm:p-8">
          <p className="eyebrow text-on-surface-variant">Profile photo</p>
          <h2 className="mt-3 font-display text-headline-md text-on-surface">
            Remove your photo?
          </h2>
          <p className="mt-2.5 text-body-md leading-relaxed text-on-surface-variant">
            Your initials avatar will be used across your account. You can upload a new photo at
            any time.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              disabled={removing}
              onClick={() => setRemoveOpen(false)}
              variant="outline"
            >
              Keep photo
            </Button>
            <Button disabled={removing} onClick={confirmRemove} variant="clay">
              {removing ? (
                <LoaderCircle className="size-3.5 animate-spin" strokeWidth={2} />
              ) : (
                <Trash2 className="size-3.5" strokeWidth={1.9} />
              )}
              {removing ? 'Removing…' : 'Remove photo'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

export function AccountProfile({ user }: { user: UserProfile }) {
  const { updateProfile } = useAuth();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(user));
  const [phoneProblem, setPhoneProblem] = useState('');

  useEffect(() => {
    setDraft(toDraft(user));
    setPhoneProblem('');
  }, [user]);

  const preview = { ...user, ...draft };
  const completion = getProfileCompletion(preview);

  const update = <Field extends keyof ProfileDraft>(field: Field, value: ProfileDraft[Field]) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const hasPhone = draft.phone.trim().length > 0;
    if (hasPhone) {
      const problem = phoneError(draft.phone);
      if (problem) {
        setPhoneProblem(problem);
        return;
      }
    }
    setPhoneProblem('');
    try {
      await updateProfile({
        name: draft.name.trim(),
        phone: hasPhone ? (normalizePhone(draft.phone) ?? draft.phone.trim()) : '',
        location: draft.location.trim(),
        bio: draft.bio.trim(),
        avatarTone: draft.avatarTone,
        intent: draft.intent,
      });
      showToast('Profile details saved to your account.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to save profile.', 'info');
    }
  };

  const verificationToast = () =>
    showToast('Verification is a UI demo. No email or SMS is sent.', 'info');

  return (
    <div className="space-y-5">
      <ProfilePhotoManager user={user} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <section className="surface overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-outline-variant px-5 py-4 ">
          <div>
            <p className="eyebrow text-on-surface-variant ">Profile details</p>
            <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
              How KSN knows you
            </h2>
          </div>
          <span className="rounded-full border border-primary/15 bg-primary-container px-2.5 py-1 text-label-sm font-bold uppercase  text-primary ">
            Saved to your account
          </span>
        </div>

        <form className="p-5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4 rounded-2xl bg-surface-container/70 p-4  sm:flex-row sm:items-center">
            <UserAvatar name={draft.name} size="lg" tone={draft.avatarTone} />
            <div className="min-w-0 flex-1">
              <p className="text-label-md font-bold uppercase text-on-surface-variant">
                Initials fallback
              </p>
              <p className="mt-1 text-label-md leading-relaxed text-on-surface-variant">
                Used when you have no photo or it cannot load. Changes save with your profile
                details.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {AVATAR_TONES.map((tone) => {
                  const active = draft.avatarTone === tone.value;
                  return (
                    <button
                      aria-label={`Use ${tone.label} avatar`}
                      aria-pressed={active}
                      className={cn(
 'grid size-8 place-items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ',
                        tone.className,
                        active && 'ring-2 ring-primary ring-offset-2 ring-offset-background ',
                      )}
                      key={tone.value}
                      onClick={() => update('avatarTone', tone.value)}
                      type="button"
                    >
                      {active && <Check className="size-3.5" strokeWidth={2.4} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="profile-name">
                Full name
              </label>
              <input
                autoComplete="name"
                className={fieldClass}
                id="profile-name"
                onChange={(event) => update('name', event.target.value)}
                required
                type="text"
                value={draft.name}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="profile-email">
                Email address
              </label>
              <input
                autoComplete="email"
                className={fieldClass}
                id="profile-email"
                readOnly
                type="email"
                value={draft.email}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="profile-phone">
                Mobile number
              </label>
              <input
                autoComplete="tel"
                className={fieldClass}
                id="profile-phone"
                inputMode="tel"
                onChange={(event) => {
                  update('phone', event.target.value);
                  if (phoneProblem) setPhoneProblem('');
                }}
                placeholder={PHONE_HINT}
                type="tel"
                value={draft.phone}
              />
              {phoneProblem ? (
                <p className="mt-1.5 text-label-sm font-semibold text-error" role="alert">
                  {phoneProblem}
                </p>
              ) : null}
            </div>
            <div>
              <label className={labelClass} htmlFor="profile-location">
                Based in
              </label>
              <input
                autoComplete="address-level2"
                className={fieldClass}
                id="profile-location"
                onChange={(event) => update('location', event.target.value)}
                placeholder="City, province"
                type="text"
                value={draft.location}
              />
            </div>
          </div>

          <div className="mt-5">
            <p className={labelClass}>What brings you here?</p>
            <div className="grid grid-cols-2 gap-2">
              {INTENT_OPTIONS.map((option) => {
                const active = draft.intent === option.value;
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
 'rounded-xl border px-3 py-2.5 text-left text-label-md font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                      active
                        ? 'border-primary bg-primary-container text-primary '
                        : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-primary/30 ',
                    )}
                    key={option.value}
                    onClick={() => update('intent', option.value)}
                    type="button"
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <label className={labelClass} htmlFor="profile-bio">
              A short introduction
            </label>
            <textarea
              className={textareaClass}
              id="profile-bio"
              onChange={(event) => update('bio', event.target.value)}
              placeholder="What kind of land are you looking for?"
              value={draft.bio}
            />
            <p className="mt-1.5 text-label-sm text-on-surface-variant ">
              Shown only to your KSN advisor in this prototype.
            </p>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5  sm:flex-row sm:items-center sm:justify-between">
            <Button onClick={() => setDraft(toDraft(user))} type="button" variant="ghost">
              Reset changes
            </Button>
            <Button type="submit">
              Save changes
              <Check className="size-4" strokeWidth={2} />
            </Button>
          </div>
        </form>
      </section>

      <aside className="space-y-5">
        <section className="surface rounded-2xl p-5 text-center">
          <UserAvatar
            className="mx-auto"
            name={preview.name}
            size="xl"
            src={avatarPublicUrl(user.avatarPath)}
            tone={preview.avatarTone}
          />
          <p className="mt-4 font-display text-headline-md leading-tight  text-on-surface ">
            {preview.name || 'Your name'}
          </p>
          <p className="mt-1 text-label-md text-on-surface-variant ">{preview.email}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {user.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary-container px-2 py-1 text-label-sm font-bold text-primary ">
                <ShieldCheck className="size-2.5" strokeWidth={2} />
                Verified
              </span>
            )}
            <span className="rounded-full bg-surface-container px-2 py-1 text-label-sm font-bold text-on-surface-variant ">
              {INTENT_LABELS[preview.intent]}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 divide-x divide-outline-variant rounded-xl bg-surface-container/70 py-3 text-left ">
            <div className="px-3">
              <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                Member since
              </p>
              <p className="mt-1 text-label-sm font-semibold text-on-surface-variant ">
                {formatMemberSince(user.memberSince)}
              </p>
            </div>
            <div className="px-3">
              <p className="text-label-sm font-bold uppercase  text-on-surface-variant ">
                Account
              </p>
              <p className="mt-1 text-label-sm font-semibold text-on-surface-variant ">Buyer</p>
            </div>
          </div>
        </section>

        <section className="surface rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-on-surface-variant ">Profile completeness</p>
            <span className="font-display text-headline-sm  text-primary ">
              {completion.percent}%
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-container ">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-sheet "
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          <div className="mt-4 space-y-2.5">
            {completion.fields.map((field) => (
              <div className="flex items-center gap-2.5" key={field.label}>
                <span
                  className={cn(
 'grid size-4 shrink-0 place-items-center rounded-full',
                    field.complete
                      ? 'bg-primary text-on-primary '
                      : 'border border-dashed border-outline-variant ',
                  )}
                >
                  {field.complete && <Check className="size-2.5" strokeWidth={2.6} />}
                </span>
                <span
                  className={cn(
 'text-label-md font-medium',
                    field.complete
                      ? 'text-on-surface-variant line-through decoration-outline/40 '
                      : 'text-on-surface-variant ',
                  )}
                >
                  {field.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-2xl p-5">
          <p className="eyebrow text-on-surface-variant ">Contact verification</p>
          <div className="mt-3 space-y-3">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-primary-container text-primary ">
                <Mail className="size-3.5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-label-md font-bold text-on-surface ">Email</p>
                <p className="truncate text-label-sm text-on-surface-variant ">{user.email}</p>
              </div>
              {user.verified ? (
                <span className="text-label-sm font-bold text-primary ">Verified</span>
              ) : (
                <button
                  className="text-label-sm font-bold text-primary underline decoration-primary/30 underline-offset-2 "
                  onClick={verificationToast}
                  type="button"
                >
                  Verify
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-primary-container text-primary ">
                <Phone className="size-3.5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-label-md font-bold text-on-surface ">Mobile</p>
                <p className="truncate text-label-sm text-on-surface-variant ">
                  {user.phone || 'Not added'}
                </p>
              </div>
              <button
                className="text-label-sm font-bold text-primary underline decoration-primary/30 underline-offset-2 "
                onClick={verificationToast}
                type="button"
              >
                Verify
              </button>
            </div>
            <div className="flex items-start gap-1.5 rounded-xl bg-surface-container/70 p-2.5 text-label-sm leading-relaxed text-on-surface-variant ">
              <Sparkles className="mt-0.5 size-2.5 shrink-0" strokeWidth={2} />
              Verification controls are visual only. No messages are sent.
            </div>
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-2xl border border-dashed border-outline-variant px-4 py-3 text-label-sm leading-relaxed text-on-surface-variant ">
          <MapPin className="mt-0.5 size-3 shrink-0" strokeWidth={1.8} />
          KSN advisors cover Bacolod to Sipalay. Your location helps tailor suggestions.
        </div>
      </aside>
      </div>
    </div>
  );
}
