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
    label: 'Viewing reminders',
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
    description: 'Only when a parcel on your shortlist changes.',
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
        'relative h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-sun dark:focus-visible:ring-offset-night-card',
        checked
          ? 'border-forest bg-forest dark:border-sun dark:bg-sun'
          : 'border-ink/15 bg-ink/[0.08] dark:border-white/15 dark:bg-white/10',
      )}
      onClick={onChange}
      role="switch"
      type="button"
    >
      <span
        className={cn(
          'absolute top-1/2 size-4 -translate-y-1/2 rounded-full bg-white shadow-sm transition-[left] duration-200 dark:bg-night-card',
          checked ? 'left-[23px] dark:bg-forest-950' : 'left-1',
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updatePreferences(draft);
    showToast('Land preferences saved for this session.');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.42fr)_minmax(300px,0.58fr)]">
      <form className="space-y-5" onSubmit={handleSubmit}>
        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <p className="eyebrow text-moss dark:text-sage">Your search</p>
            <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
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
                      'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                      active
                        ? 'border-forest bg-forest text-canvas dark:border-sun dark:bg-sun dark:text-forest-950'
                        : 'border-ink/10 bg-white text-ink/55 hover:border-forest/25 hover:text-forest dark:border-white/10 dark:bg-white/[0.025] dark:text-canvas/45 dark:hover:border-sun/25 dark:hover:text-sun',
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
                  <label className="mb-1.5 block text-[9px] font-semibold text-ink/35 dark:text-canvas/30" htmlFor="budget-min">
                    Minimum
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[12px] font-bold text-ink/30 dark:text-canvas/25">
                      ₱
                    </span>
                    <input
                      className="h-11 w-full rounded-xl border border-ink/10 bg-white pl-8 pr-4 text-[12px] font-semibold text-ink outline-none transition focus:border-forest focus:ring-4 focus:ring-forest/[0.06] dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas dark:focus:border-sun/50 dark:focus:ring-sun/[0.06]"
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
                  <label className="mb-1.5 block text-[9px] font-semibold text-ink/35 dark:text-canvas/30" htmlFor="budget-max">
                    Maximum
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[12px] font-bold text-ink/30 dark:text-canvas/25">
                      ₱
                    </span>
                    <input
                      className="h-11 w-full rounded-xl border border-ink/10 bg-white pl-8 pr-4 text-[12px] font-semibold text-ink outline-none transition focus:border-forest focus:ring-4 focus:ring-forest/[0.06] dark:border-white/10 dark:bg-white/[0.04] dark:text-canvas dark:focus:border-sun/50 dark:focus:ring-sun/[0.06]"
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
              <p className="mt-2 text-[9px] text-ink/30 dark:text-canvas/25">
                Currently set to {formatCompactPeso(draft.minBudget || 0)} –{' '}
                {formatCompactPeso(draft.maxBudget || 0)}.
              </p>
            </div>
          </div>
        </section>

        <section className="surface overflow-hidden rounded-[1.6rem]">
          <div className="border-b border-ink/[0.06] px-5 py-4 dark:border-white/[0.06]">
            <p className="eyebrow text-moss dark:text-sage">Contact & alerts</p>
            <h2 className="mt-1.5 font-display text-[1.55rem] leading-none tracking-[-0.035em] text-ink dark:text-canvas">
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
                      'flex items-start gap-2.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest dark:focus-visible:ring-sun',
                      active
                        ? 'border-forest bg-forest/[0.055] dark:border-sun/45 dark:bg-sun/[0.07]'
                        : 'border-ink/10 bg-white hover:border-forest/25 dark:border-white/10 dark:bg-white/[0.025] dark:hover:border-sun/25',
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
                        active ? 'text-forest dark:text-sun' : 'text-ink/30 dark:text-canvas/25',
                      )}
                      strokeWidth={1.8}
                    />
                    <span>
                      <span
                        className={cn(
                          'block text-[10.5px] font-bold',
                          active ? 'text-forest dark:text-sun' : 'text-ink/60 dark:text-canvas/50',
                        )}
                      >
                        {option.label}
                      </span>
                      <span className="mt-0.5 block text-[8.5px] text-ink/35 dark:text-canvas/30">
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <p className={labelClass}>Notifications</p>
              <div className="divide-y divide-ink/[0.06] rounded-xl border border-ink/[0.07] dark:divide-white/[0.06] dark:border-white/[0.07]">
                {NOTIFICATION_OPTIONS.map((option) => (
                  <div className="flex items-center gap-3 p-3" key={option.key}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest/[0.05] text-forest dark:bg-sun/10 dark:text-sun">
                      <Bell className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-bold text-ink dark:text-canvas">
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-[9px] leading-relaxed text-ink/35 dark:text-canvas/30">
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

            <div className="mt-5 flex flex-col-reverse gap-2.5 border-t border-ink/[0.06] pt-5 dark:border-white/[0.06] sm:flex-row sm:items-center sm:justify-between">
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
        <section className="relative overflow-hidden rounded-[1.6rem] bg-forest-950 p-5 text-canvas shadow-card">
          <div className="absolute -right-8 -top-8 size-32 rounded-full bg-sun/10 blur-2xl" />
          <div className="relative">
            <span className="grid size-10 place-items-center rounded-full bg-white/[0.07] text-sun">
              <SlidersHorizontal className="size-4" strokeWidth={1.8} />
            </span>
            <p className="mt-4 font-display text-[1.5rem] leading-[1.02] tracking-[-0.035em]">
              Your preference, <span className="italic text-sage">remembered.</span>
            </p>
            <p className="mt-3 text-[11px] leading-relaxed text-canvas/50">
              In the full product, these settings would shape the parcels and field notes you see.
              Here, they only last for this session.
            </p>
            <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
              <div className="flex items-center justify-between gap-3 text-[9.5px]">
                <span className="text-canvas/40">Property types</span>
                <span className="font-semibold text-canvas/75">
                  {draft.propertyTypes.length || 'None'} selected
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-[9.5px]">
                <span className="text-canvas/40">Budget</span>
                <span className="font-semibold text-canvas/75">
                  {formatCompactPeso(draft.minBudget || 0)} – {formatCompactPeso(draft.maxBudget || 0)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 text-[9.5px]">
                <span className="text-canvas/40">Best contact</span>
                <span className="font-semibold capitalize text-canvas/75">
                  {draft.contactPreference}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="surface rounded-[1.6rem] p-5">
          <p className="eyebrow flex items-center gap-2 text-moss dark:text-sage">
            <Sparkles className="size-3" strokeWidth={2} />
            Good to know
          </p>
          <p className="mt-2.5 text-[10.5px] leading-relaxed text-ink/40 dark:text-canvas/35">
            You can change these preferences at any time. None of them trigger real emails, calls,
            or messages in this prototype.
          </p>
        </section>
      </aside>
    </div>
  );
}
