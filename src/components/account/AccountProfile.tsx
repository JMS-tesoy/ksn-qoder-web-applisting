import { useEffect, useState, type FormEvent } from 'react';
import { Check, Mail, MapPin, Phone, ShieldCheck, Sparkles } from 'lucide-react';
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
import { cn } from '../../lib/utils';
import { Button } from '../Button';
import { fieldClass, labelClass, textareaClass } from '../FormStyles';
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

export function AccountProfile({ user }: { user: UserProfile }) {
  const { updateProfile } = useAuth();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(user));

  useEffect(() => {
    setDraft(toDraft(user));
  }, [user]);

  const preview = { ...user, ...draft };
  const completion = getProfileCompletion(preview);

  const update = <Field extends keyof ProfileDraft>(field: Field, value: ProfileDraft[Field]) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateProfile({
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      location: draft.location.trim(),
      bio: draft.bio.trim(),
      avatarTone: draft.avatarTone,
      intent: draft.intent,
    });
    showToast('Profile details saved for this session.');
  };

  const verificationToast = () =>
    showToast('Verification is a UI demo. No email or SMS is sent.', 'info');

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <section className="surface overflow-hidden rounded-[1.6rem]">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
          <div>
            <p className="eyebrow text-moss dark:text-sage">Profile details</p>
            <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
              How KSN knows you
            </h2>
          </div>
          <span className="rounded-full border border-forest/15 bg-forest/[0.04] px-2.5 py-1 text-[8.5px] font-bold uppercase tracking-[0.12em] text-forest dark:border-sun/20 dark:bg-sun/[0.06] dark:text-sun">
            Saved this session
          </span>
        </div>

        <form className="p-5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4 rounded-[1.2rem] bg-canvas/70 p-4 dark:bg-white/[0.025] sm:flex-row sm:items-center">
            <UserAvatar name={draft.name} size="lg" tone={draft.avatarTone} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink/45 dark:text-canvas/40">
                Avatar colour
              </p>
              <p className="mt-1 text-[10px] leading-relaxed text-ink/35 dark:text-canvas/30">
                Pick a tone. Uploads are intentionally left out of this prototype.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {AVATAR_TONES.map((tone) => {
                  const active = draft.avatarTone === tone.value;
                  return (
                    <button
                      aria-label={`Use ${tone.label} avatar`}
                      aria-pressed={active}
                      className={cn(
                        'grid size-8 place-items-center rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:focus-visible:ring-sun dark:focus-visible:ring-offset-night-card',
                        tone.className,
                        active && 'ring-2 ring-forest ring-offset-2 ring-offset-canvas dark:ring-sun dark:ring-offset-night-card',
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
                onChange={(event) => update('email', event.target.value)}
                required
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
                onChange={(event) => update('phone', event.target.value)}
                placeholder="+63 917 000 0000"
                type="tel"
                value={draft.phone}
              />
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
                      'rounded-xl border px-3 py-2.5 text-left text-[10.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                      active
                        ? 'border-forest bg-forest/[0.055] text-forest dark:border-sun/45 dark:bg-sun/[0.07] dark:text-sun'
                        : 'border-ink/10 bg-white text-ink/55 hover:border-forest/25 dark:border-white/10 dark:bg-white/[0.025] dark:text-canvas/50 dark:hover:border-sun/25',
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
            <p className="mt-1.5 text-[9px] text-ink/30 dark:text-canvas/25">
              Shown only to your advisor in this prototype.
            </p>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-ink/[0.06] pt-5 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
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
        <section className="surface rounded-[1.6rem] p-5 text-center">
          <UserAvatar className="mx-auto" name={preview.name} size="xl" tone={preview.avatarTone} />
          <p className="mt-4 font-display text-[1.55rem] leading-tight tracking-[-0.03em] text-ink dark:text-canvas">
            {preview.name || 'Your name'}
          </p>
          <p className="mt-1 text-[10.5px] text-ink/40 dark:text-canvas/35">{preview.email}</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
            {user.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-forest/[0.06] px-2 py-1 text-[8.5px] font-bold text-forest dark:bg-sun/10 dark:text-sun">
                <ShieldCheck className="size-2.5" strokeWidth={2} />
                Verified
              </span>
            )}
            <span className="rounded-full bg-ink/[0.04] px-2 py-1 text-[8.5px] font-bold text-ink/40 dark:bg-white/[0.05] dark:text-canvas/35">
              {INTENT_LABELS[preview.intent]}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 divide-x divide-ink/[0.07] rounded-xl bg-canvas/70 py-3 text-left dark:divide-white/[0.07] dark:bg-white/[0.025]">
            <div className="px-3">
              <p className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                Member since
              </p>
              <p className="mt-1 text-[9px] font-semibold text-ink/65 dark:text-canvas/55">
                {formatMemberSince(user.memberSince)}
              </p>
            </div>
            <div className="px-3">
              <p className="text-[7.5px] font-bold uppercase tracking-[0.12em] text-ink/30 dark:text-canvas/25">
                Account
              </p>
              <p className="mt-1 text-[9px] font-semibold text-ink/65 dark:text-canvas/55">Buyer</p>
            </div>
          </div>
        </section>

        <section className="surface rounded-[1.6rem] p-5">
          <div className="flex items-center justify-between">
            <p className="eyebrow text-moss dark:text-sage">Profile completeness</p>
            <span className="font-display text-[1.2rem] tracking-[-0.03em] text-forest dark:text-sun">
              {completion.percent}%
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/[0.06] dark:bg-white/[0.08]">
            <div
              className="h-full rounded-full bg-forest transition-[width] duration-500 dark:bg-sun"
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
                      ? 'bg-forest text-canvas dark:bg-sun dark:text-forest-950'
                      : 'border border-dashed border-ink/20 dark:border-white/20',
                  )}
                >
                  {field.complete && <Check className="size-2.5" strokeWidth={2.6} />}
                </span>
                <span
                  className={cn(
                    'text-[10px] font-medium',
                    field.complete
                      ? 'text-ink/55 line-through decoration-ink/15 dark:text-canvas/45'
                      : 'text-ink/40 dark:text-canvas/35',
                  )}
                >
                  {field.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface rounded-[1.6rem] p-5">
          <p className="eyebrow text-moss dark:text-sage">Contact verification</p>
          <div className="mt-3 space-y-3">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                <Mail className="size-3.5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-ink dark:text-canvas">Email</p>
                <p className="truncate text-[9px] text-ink/35 dark:text-canvas/30">{user.email}</p>
              </div>
              {user.verified ? (
                <span className="text-[8.5px] font-bold text-forest dark:text-sun">Verified</span>
              ) : (
                <button
                  className="text-[8.5px] font-bold text-forest underline decoration-forest/20 underline-offset-2 dark:text-sun dark:decoration-sun/20"
                  onClick={verificationToast}
                  type="button"
                >
                  Verify
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-full bg-forest/[0.06] text-forest dark:bg-sun/10 dark:text-sun">
                <Phone className="size-3.5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold text-ink dark:text-canvas">Mobile</p>
                <p className="truncate text-[9px] text-ink/35 dark:text-canvas/30">
                  {user.phone || 'Not added'}
                </p>
              </div>
              <button
                className="text-[8.5px] font-bold text-forest underline decoration-forest/20 underline-offset-2 dark:text-sun dark:decoration-sun/20"
                onClick={verificationToast}
                type="button"
              >
                Verify
              </button>
            </div>
            <div className="flex items-start gap-1.5 rounded-xl bg-canvas/70 p-2.5 text-[8.5px] leading-relaxed text-ink/30 dark:bg-white/[0.025] dark:text-canvas/25">
              <Sparkles className="mt-0.5 size-2.5 shrink-0" strokeWidth={2} />
              Verification controls are visual only. No messages are sent.
            </div>
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-2xl border border-dashed border-ink/12 px-4 py-3 text-[9px] leading-relaxed text-ink/35 dark:border-white/10 dark:text-canvas/25">
          <MapPin className="mt-0.5 size-3 shrink-0" strokeWidth={1.8} />
          Negros advisors cover Bacolod to Sipalay. Your location helps tailor suggestions.
        </div>
      </aside>
    </div>
  );
}
