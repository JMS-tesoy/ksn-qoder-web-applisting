import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Clock3, MapPin } from 'lucide-react';
import type { Listing, Viewing } from '../../types';
import { TIME_SLOTS, formatViewingDate, formatViewingTime } from '../../lib/schedule';
import { useListingAvailability } from '../../lib/useListingAvailability';
import { cn, listingLocation } from '../../lib/utils';
import { useToast } from '../../context/ToastContext';
import { useViewings } from '../../context/ViewingsContext';
import { Button } from '../Button';
import { Modal } from '../Modal';
import { PropertyImage } from '../PropertyImage';
import { ViewingCalendar } from '../ViewingCalendar';

export function RescheduleVisitModal({
  open,
  viewing,
  listing,
  onClose,
}: {
  open: boolean;
  viewing: Viewing;
  listing: Listing;
  onClose: () => void;
}) {
  const { rescheduleViewing } = useViewings();
  const { showToast } = useToast();
  const [selectedDate, setSelectedDate] = useState(viewing.dateKey);
  const [selectedTime, setSelectedTime] = useState(viewing.time);
  const [busy, setBusy] = useState(false);
  const availability = useListingAvailability(listing.id, open);

  useEffect(() => {
    if (!open) return;
    setSelectedDate(viewing.dateKey);
    setSelectedTime(viewing.time);
    setBusy(false);
  }, [open, viewing.id, viewing.dateKey, viewing.time]);

  const slots = useMemo(
    () => (selectedDate ? availability.slotsByDate[selectedDate] ?? [] : []),
    [selectedDate, availability.slotsByDate],
  );
  const unchanged = selectedDate === viewing.dateKey && selectedTime === viewing.time;
  const canSave = Boolean(
    !busy && selectedDate && selectedTime && slots.includes(selectedTime) && !unchanged,
  );

  const handleDateSelect = (dateKey: string) => {
    setSelectedDate(dateKey);
    if (!(availability.slotsByDate[dateKey] ?? []).includes(selectedTime)) setSelectedTime('');
  };

  const handleSave = async () => {
    if (!canSave || !selectedDate || !selectedTime) return;

    setBusy(true);
    try {
      await rescheduleViewing(
        viewing.id,
        {
          dateKey: selectedDate,
          time: selectedTime,
          contactName: viewing.contactName,
          contactEmail: viewing.contactEmail,
          contactPhone: viewing.contactPhone,
          note: viewing.note,
        },
        'advisor',
      );
      showToast('New time saved. The buyer has been notified in KSN.');
      availability.reload();
      onClose();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to reschedule this visit.', 'info');
      availability.reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      className="sm:max-w-[760px]"
      label={`Reschedule visit for ${listing.title}`}
      onClose={onClose}
      open={open}
    >
      <div className="p-6 sm:p-8">
        <div className="pr-9">
          <p className="eyebrow text-on-surface-variant">Agent workspace · Visit request</p>
          <h2 className="mt-3 font-display text-headline-lg text-on-surface">
            Propose a new time.
          </h2>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-low p-2.5 max-lg:bg-surface">
          <div className="h-[58px] w-[76px] shrink-0 overflow-hidden rounded-lg">
            <PropertyImage alt="" sizes="76px" src={listing.images[0]} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-label-lg font-medium text-on-surface">
              {listing.title}
            </p>
            <p className="mt-0.5 flex items-center gap-1 text-label-sm text-on-surface-variant">
              <MapPin className="size-2.5" />
              {listingLocation(listing)} · {viewing.reference}
            </p>
            <p className="mt-1 text-label-md font-semibold text-on-surface-variant">
              Current: {formatViewingDate(viewing.dateKey)} at {formatViewingTime(viewing.time)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <ViewingCalendar
            loading={availability.loading}
            onSelect={handleDateSelect}
            selectedDate={selectedDate}
            slotsByDate={availability.slotsByDate}
          />

          <div>
            {selectedDate ? (
              <>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="eyebrow text-on-surface-variant">Available times</p>
                    <p className="mt-1.5 text-body-md font-semibold text-on-surface">
                      {formatViewingDate(selectedDate)}
                    </p>
                  </div>
                  <p className="text-label-sm font-medium text-on-surface-variant">PHT</p>
                </div>
                {availability.error ? (
                  <div className="mt-3 rounded-xl bg-error-container p-3 text-label-md font-semibold text-on-error-container">
                    <p>{availability.error}</p>
                    <button
                      className="mt-2 underline underline-offset-4"
                      onClick={availability.reload}
                      type="button"
                    >
                      Try again
                    </button>
                  </div>
                ) : availability.loading ? (
                  <p className="mt-3 rounded-xl bg-surface-container p-3 text-label-md text-on-surface-variant">
                    Checking live availability…
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const available = slots.includes(slot.value);
                      const selected = selectedTime === slot.value;
                      const current = selectedDate === viewing.dateKey && slot.value === viewing.time;
                      return (
                        <button
                          aria-pressed={selected}
                          className={cn(
                            'flex min-h-[58px] flex-col items-start justify-center rounded-xl border px-3.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed',
                            selected
                              ? 'border-primary bg-primary text-on-primary'
                              : available
                                ? 'border-outline-variant bg-surface-low text-on-surface hover:border-primary/35 hover:bg-primary-container max-lg:bg-surface'
                                : 'border-outline-variant bg-surface-container text-on-surface-variant',
                          )}
                          disabled={!available}
                          key={slot.value}
                          onClick={() => setSelectedTime(slot.value)}
                          type="button"
                        >
                          <span className="text-body-md font-bold">{slot.label}</span>
                          <span
                            className={cn(
                              'mt-0.5 text-label-sm font-bold uppercase',
                              selected
                                ? 'text-white/60'
                                : available
                                  ? 'text-on-surface-variant'
                                  : 'text-on-surface/15',
                            )}
                          >
                            {current
                              ? selected
                                ? 'Current · Selected'
                                : 'Current'
                              : selected
                                ? 'Selected'
                                : available
                                  ? 'Available'
                                  : 'Taken'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="mt-4 rounded-xl bg-surface-container p-3 text-label-md leading-relaxed text-on-surface-variant">
                  <Clock3 className="mr-1 inline size-3" strokeWidth={1.9} />
                  The buyer gets a KSN notification with the updated time.
                </p>
              </>
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-3xl border border-dashed border-outline-variant bg-surface-container/40 p-6 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-primary-container text-primary">
                  <CalendarDays className="size-5" strokeWidth={1.7} />
                </span>
                <p className="mt-4 font-display text-headline-sm leading-tight text-on-surface">
                  Pick a day to see times.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5 sm:flex-row sm:justify-end">
          <Button disabled={busy} onClick={onClose} variant="outline">
            Keep current time
          </Button>
          <Button disabled={!canSave} onClick={handleSave}>
            {busy ? 'Saving…' : 'Save new time'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
