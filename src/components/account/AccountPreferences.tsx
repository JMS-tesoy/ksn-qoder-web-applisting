import { useEffect, useState, type FormEvent } from 'react';
import { Bell, Check, Mail, MessageCircle, Phone, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { ContactPreference, PropertyType, UserPreferences, UserProfile } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PROPERTY_TYPE_OPTIONS } from '../../lib/account';
import { cn, formatCompactPeso } from '../../lib/utils';
import { Button } from '../Button';
import { labelClass } from '../FormStyles';

const CONTACT_OPTIONS: Array<{
  value: ContactPreference;
  label: string;
  description: string;
  icon: typeof Mail;
}> = [
  { value: 'email', label: 'Email', description: 'A written record', icon: Mail },
  { value: 'phone', label: 'Phone', description: 'A quick call', icon: Phone },
  { value: 'either', label: 'Either', description: 'Whatever is faster', icon: MessageCircle },
];

const NOTIFICATION_OPTIONS: Array<{
  key: 'viewingReminders' | 'newListings' | 'priceDrops' | 'advisorNotes';
  label: string;
  description: string;
}> = [
  {
    key: 'viewingReminders',
    label: 'Visit reminders',
    description: 'A note the day before, with directions and what to bring.',
  },
  {
    key: 'newListings',
    label: 'New parcels',
    description: 'A short alert when land matches your search.',
  },
  {
    key: 'priceDrops',
    label: 'Price changes',
    description: 'Only when a parcel in Saved changes.',
  },
  {
    key: 'advisorNotes',
    label: 'Advisor notes',
    description: 'Field notes on title, access, and the ground itself.',
  },
];

function Toggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      aria-checked={checked}
      aria-label={label}
      className={cn(
 'relative h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background ',
        checked
          ? 'border-primary bg-primary '
          : 'border-outline-variant bg-surface-container ',
      )}
      onClick={onChange}
      role="switch"
      type="button"
    >
      <span
        className={cn(
 'absolute top-1/2 size-4 -translate-y-1/2 rounded-full bg-surface-low  transition-[left] duration-200 ',
          checked ? 'left-[23px] ' : 'left-1',
        )}
      />
    </button>
  );
}

function clonePreferences(preferences: UserPreferences): UserPreferences {
  return { ...preferences, propertyTypes: [...preferences.propertyTypes] };
}

export function AccountPreferences({ user }: { user: UserProfile }) {
  const { updatePreferences } = useAuth();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<UserPreferences>(() => clonePreferences(user.preferences));

  useEffect(() => {
    setDraft(clonePreferences(user.preferences));
  }, [user]);

  const togglePropertyType = (type: PropertyType) => {
    setDraft((current) => ({
      ...current,
      propertyTypes: current.propertyTypes.includes(type)
        ? current.propertyTypes.filter((value) => value !== type)
        : [...current.propertyTypes, type],
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await updatePreferences(draft);
      showToast('Land preferences saved to your account.');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to save preferences.', 'info');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <section className="surface overflow-hidden rounded-2xl">
          <div className="border-b border-outline-variant px-5 py-4 ">
            <p className="eyebrow text-on-surface-variant ">Your search</p>
            <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
              What you&apos;re looking for
            </h2>
          </div>

          <div className="p-5">
            <p className={labelClass}>Property types</p>
            <div className="flex flex-wrap gap-2">
              {PROPERTY_TYPE_OPTIONS.map((type) => {
                const active = draft.propertyTypes.includes(type);
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
 'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-label-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                      active
                        ? 'border-primary bg-primary text-on-primary '
                        : 'border-outline-variant bg-surface-low text-on-surface-variant hover:border-primary/30 hover:text-primary ',
                    )}
                    key={type}
                    onClick={() => togglePropertyType(type)}
                    type="button"
                  >
                    {active && <Check className="size-2.5" strokeWidth={2.8} />}
                    {type}
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <p className={labelClass}>Working budget</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-label-sm font-semibold text-on-surface-variant " htmlFor="budget-min">
                    Minimum
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-body-md font-bold text-on-surface-variant ">
                      ₱
                    </span>
                    <input
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface-low pl-8 pr-4 text-body-md font-semibold text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/[0.06] "
                      id="budget-min"
                      max={draft.maxBudget}
                      min={0}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          minBudget: Number(event.target.value),
                        }))
                      }
                      required
                      step={100000}
                      type="number"
                      value={draft.minBudget}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-label-sm font-semibold text-on-surface-variant " htmlFor="budget-max">
                    Maximum
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-body-md font-bold text-on-surface-variant ">
                      ₱
                    </span>
                    <input
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface-low pl-8 pr-4 text-body-md font-semibold text-on-surface outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/[0.06] "
                      id="budget-max"
                      min={draft.minBudget}
                      onChange={(event) =>
                        setDraft((current) => ({
                          ...current,
                          maxBudget: Number(event.target.value),
                        }))
                      }
                      required
                      step={100000}
                      type="number"
                      value={draft.maxBudget}
                    />
                  </div>
                </div>
              </div>
              <p className="mt-2 text-label-sm text-on-surface-variant ">
                Currently set to {formatCompactPeso(draft.minBudget || 0)} –{' '}
                {formatCompactPeso(draft.maxBudget || 0)}.
              </p>
            </div>
          </div>
        </section>

        <section className="surface overflow-hidden rounded-2xl">
          <div className="border-b border-outline-variant px-5 py-4 ">
            <p className="eyebrow text-on-surface-variant ">Contact & alerts</p>
            <h2 className="mt-1.5 font-display text-headline-md leading-none  text-on-surface ">
              Keep it quiet and useful
            </h2>
          </div>

          <div className="p-5">
            <p className={labelClass}>Best way to reach you</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {CONTACT_OPTIONS.map((option) => {
                const active = draft.contactPreference === option.value;
                const Icon = option.icon;
                return (
                  <button
                    aria-pressed={active}
                    className={cn(
 'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ',
                      active
                        ? 'border-primary bg-primary-container '
                        : 'border-outline-variant bg-surface-low hover:border-primary/30 ',
                    )}
                    key={option.value}
                    onClick={() =>
                      setDraft((current) => ({ ...current, contactPreference: option.value }))
                    }
                    type="button"
                  >
                    <Icon
                      className={cn(
 'mt-0.5 size-3.5 shrink-0',
                        active ? 'text-primary ' : 'text-on-surface-variant ',
                      )}
                      strokeWidth={1.8}
                    />
                    <span>
                      <span
                        className={cn(
 'block text-label-md font-bold',
                          active ? 'text-primary ' : 'text-on-surface-variant ',
                        )}
                      >
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-label-sm text-on-surface-variant ">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <p className={labelClass}>Notifications</p>
              <div className="divide-y divide-outline-variant rounded-xl border border-outline-variant ">
                {NOTIFICATION_OPTIONS.map((option) => (
                  <div className="flex items-center gap-3 p-3" key={option.key}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-container text-primary ">
                      <Bell className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-label-md font-bold text-on-surface ">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-label-sm leading-relaxed text-on-surface-variant ">
                        {option.description}
                      </p>
                    </div>
                    <Toggle
                      checked={draft[option.key]}
                      label={option.label}
                      onChange={() =>
                        setDraft((current) => ({
                          ...current,
                          [option.key]: !current[option.key],
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5  sm:flex-row sm:items-center sm:justify-between">
              <Button
                onClick={() => setDraft(clonePreferences(user.preferences))}
                type="button"
                variant="ghost"
              >
                Reset
              </Button>
              <Button type="submit">
                Save preferences
                <Check className="size-4" strokeWidth={2} />
              </Button>
            </div>
          </div>
        </section>
      </form>

      <aside className="space-y-5">
        <section className="relative overflow-hidden rounded-2xl bg-deep p-5 text-white ">
          <div className="relative">
            <span className="grid size-10 place-items-center rounded-full bg-surface-low/[0.07] text-warm-sand">
              <SlidersHorizontal className="size-4" strokeWidth={1.8} />
            </span>
            <p className="mt-4 font-display text-headline-md ">
              Your preference, <span className="italic text-warm-sand">remembered.</span>
            </p>
            <p className="mt-3 text-body-md leading-relaxed text-white/60">
              These preferences are saved to your account for future listing recommendations.
            </p>
            <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3 text-label-sm">
                <span className="text-white/60">Property types</span>
                <span className="font-semibold text-white/75">
                  {draft.propertyTypes.length || 'None'} selected
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-label-sm">
                <span className="text-white/60">Budget</span>
                <span className="font-semibold text-white/75">
                  {formatCompactPeso(draft.minBudget || 0)} – {formatCompactPeso(draft.maxBudget || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-label-sm">
                <span className="text-white/60">Best contact</span>
                <span className="font-semibold capitalize text-white/75">
                  {draft.contactPreference}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="surface rounded-2xl p-5">
          <p className="eyebrow flex items-center gap-2 text-on-surface-variant ">
            <Sparkles className="size-3" strokeWidth={2} />
            Good to know
          </p>
          <p className="mt-2.5 text-label-md leading-relaxed text-on-surface-variant ">
            You can change these preferences at any time. None of them trigger real emails, calls,
            or messages in this prototype.
          </p>
        </section>
      </aside>
    </div>
  );
}
