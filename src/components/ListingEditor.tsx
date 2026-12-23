import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ChevronDown, ImagePlus } from 'lucide-react';
import type { AgentListing, PropertyType } from '../types';
import { CITY_LIST, PROPERTY_TYPES } from '../lib/filters';
import { cn } from '../lib/utils';
import { imageSrcSet } from '../lib/images';
import {
  agentListingErrorMessage,
  useAgentListings,
  type AgentListingInput,
} from '../context/AgentListingsContext';
import { useToast } from '../context/ToastContext';
import { Button } from './Button';
import { fieldClass, labelClass, textareaClass } from './FormStyles';
import { Modal } from './Modal';

export const TITLE_STATUS_OPTIONS = [
 'Clean title · TCT',
 'Tax Declaration',
 'Transfer in progress',
 'Mother title · for segregation',
];

const IMAGE_CHOICES = [
 '/images/hills-2.jpg',
 '/images/beach-2.jpg',
 '/images/farm-sun.jpg',
 '/images/house-white.jpg',
 '/images/forest-aerial.jpg',
 '/images/lawn-house.jpg',
];

interface EditorForm {
  title: string;
  city: string;
  barangay: string;
  propertyType: PropertyType;
  price: string;
  areaSqm: string;
  titleStatus: string;
  description: string;
  image: string;
}

const EMPTY_FORM: EditorForm = {
  title: '',
  city: '',
  barangay: '',
  propertyType: 'Residential Lot',
  price: '',
  areaSqm: '',
  titleStatus: TITLE_STATUS_OPTIONS[0],
  description: '',
  image: IMAGE_CHOICES[0],
};

export function ListingEditor({
  open,
  listing,
  onClose,
}: {
  open: boolean;
  listing: AgentListing | null;
  onClose: () => void;
}) {
  const { createListing, updateListing } = useAgentListings();
  const { showToast } = useToast();
  const [form, setForm] = useState<EditorForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      listing
        ? {
            title: listing.title,
            city: listing.city,
            barangay: listing.barangay ?? '',
            propertyType: listing.propertyType,
            price: listing.price != null ? String(listing.price) : '',
            areaSqm: String(listing.areaSqm),
            titleStatus: listing.titleStatus ?? TITLE_STATUS_OPTIONS[0],
            description: listing.description,
            image: listing.image ?? IMAGE_CHOICES[0],
          }
        : EMPTY_FORM,
    );
  }, [open, listing]);

  const update = <K extends keyof EditorForm>(key: K, value: EditorForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const price = Number(form.price);
  const area = Number(form.areaSqm);
  const valid =
    form.title.trim().length >= 8 &&
    Boolean(form.city) &&
    form.barangay.trim().length >= 2 &&
    Number.isFinite(price) &&
    price >= 500_000 &&
    Number.isFinite(area) &&
    area >= 100;

  const toInput = (): AgentListingInput => ({
    title: form.title.trim(),
    city: form.city,
    barangay: form.barangay.trim(),
    propertyType: form.propertyType,
    price,
    areaSqm: area,
    titleStatus: form.titleStatus,
    description:
      form.description.trim() ||
 `A newly listed ${form.propertyType.toLowerCase()} in ${form.barangay.trim()}, ${form.city}.`,
    image: form.image,
  });

  const save = async (status: 'active' | 'draft' | 'edit') => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      if (listing) {
        await updateListing(listing.id, toInput());
        showToast(`${form.title.trim()} updated.`);
      } else {
        const created = await createListing(toInput(), status === 'draft' ? 'draft' : 'active');
        showToast(
          status === 'draft'
            ? `Draft saved as ${created.id}.`
            : `${created.title} is now live in your workspace.`,
        );
      }
      onClose();
    } catch (error) {
      showToast(agentListingErrorMessage(error), 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (listing) void save('edit');
  };

  const imageChoices =
    form.image && !IMAGE_CHOICES.includes(form.image)
      ? [form.image, ...IMAGE_CHOICES]
      : IMAGE_CHOICES;

  const selectWrapper = (children: ReactNode) => (
    <div className="relative">
      {children}
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant " />
    </div>
  );

  return (
    <Modal
      className="sm:max-w-2xl"
      label={listing ? `Edit ${listing.title}` : 'Create listing'}
      onClose={onClose}
      open={open}
    >
      <form className="p-6 sm:p-8" onSubmit={handleSubmit}>
        <div className="pr-9">
          <p className="eyebrow text-on-surface-variant ">
            {listing ? 'Edit parcel' : 'New parcel'}
          </p>
          <h2 className="mt-3 font-display text-headline-lg   text-on-surface  sm:text-headline-lg">
            {listing ? (
              <>
                Refine this <span className="italic text-primary ">listing.</span>
              </>
            ) : (
              <>
                Add land to your <span className="italic text-primary ">workspace.</span>
              </>
            )}
          </h2>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className={labelClass} htmlFor="agent-title">
              Listing title
            </label>
            <input
              className={fieldClass}
              id="agent-title"
              maxLength={90}
              onChange={(event) => update('title', event.target.value)}
              placeholder="e.g. Sunrise Ridge Estate Lot"
              value={form.title}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="agent-city">
                City
              </label>
              {selectWrapper(
                <select
                  className={`${fieldClass} appearance-none pr-10`}
                  id="agent-city"
                  onChange={(event) => update('city', event.target.value)}
                  value={form.city}
                >
                  <option value="">Select a city</option>
                  {CITY_LIST.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>,
              )}
            </div>
            <div>
              <label className={labelClass} htmlFor="agent-barangay">
                Barangay
              </label>
              <input
                className={fieldClass}
                id="agent-barangay"
                maxLength={40}
                onChange={(event) => update('barangay', event.target.value)}
                placeholder="e.g. Alangilan"
                value={form.barangay}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="agent-type">
                Land type
              </label>
              {selectWrapper(
                <select
                  className={`${fieldClass} appearance-none pr-10`}
                  id="agent-type"
                  onChange={(event) => update('propertyType', event.target.value as PropertyType)}
                  value={form.propertyType}
                >
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>,
              )}
            </div>
            <div>
              <label className={labelClass} htmlFor="agent-title-status">
                Title status
              </label>
              {selectWrapper(
                <select
                  className={`${fieldClass} appearance-none pr-10`}
                  id="agent-title-status"
                  onChange={(event) => update('titleStatus', event.target.value)}
                  value={form.titleStatus}
                >
                  {TITLE_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>,
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="agent-price">
                Asking price (₱)
              </label>
              <input
                className={fieldClass}
                id="agent-price"
                inputMode="numeric"
                min={500_000}
                onChange={(event) => update('price', event.target.value)}
                placeholder="4,200,000"
                step={1000}
                type="number"
                value={form.price}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="agent-area">
                Lot area (m²)
              </label>
              <input
                className={fieldClass}
                id="agent-area"
                inputMode="numeric"
                min={100}
                onChange={(event) => update('areaSqm', event.target.value)}
                placeholder="1,050"
                step={10}
                type="number"
                value={form.areaSqm}
              />
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="agent-description">
              Description
            </label>
            <textarea
              className={textareaClass}
              id="agent-description"
              maxLength={500}
              onChange={(event) => update('description', event.target.value)}
              placeholder="What makes this parcel worth walking?"
              value={form.description}
            />
          </div>

          <div>
            <p className={labelClass}>Cover photo</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {imageChoices.map((image) => {
                const selected = form.image === image;
                return (
                  <button
                    aria-label={`Use photo ${image.split('/').pop()}`}
                    aria-pressed={selected}
                    className={cn(
 'relative aspect-[4/3] overflow-hidden rounded-lg border-2 transition',
                      selected
                        ? 'border-primary '
                        : 'border-transparent opacity-75 hover:opacity-100',
                    )}
                    key={image}
                    onClick={() => update('image', image)}
                    type="button"
                  >
                    <img
                      alt=""
                      className="h-full w-full object-cover"
                      sizes="(min-width: 640px) 96px, 30vw"
                      src={image}
                      srcSet={imageSrcSet(image)}
                    />
                    {selected && (
                      <span className="absolute inset-0 bg-primary-container ring-1 ring-inset ring-white/40" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {!valid && (
          <p className="mt-4 flex items-center gap-1.5 text-label-sm font-medium text-on-surface-variant ">
            <ImagePlus className="size-3" strokeWidth={1.8} />
            Add a title, city, barangay, price, and area to continue.
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-outline-variant pt-5  sm:flex-row sm:justify-between">
          <Button disabled={saving} onClick={onClose} type="button" variant="ghost">
            Cancel
          </Button>
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
            {!listing && (
              <Button
                disabled={!valid || saving}
                onClick={() => void save('draft')}
                type="button"
                variant="outline"
              >
                {saving ? 'Saving...' : 'Save as draft'}
              </Button>
            )}
            {listing ? (
              <Button disabled={!valid || saving} type="submit">
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            ) : (
              <Button disabled={!valid || saving} onClick={() => void save('active')} type="button">
                {saving ? 'Publishing...' : 'Publish listing'}
              </Button>
            )}
          </div>
        </div>

        <p className="mt-3 text-center text-label-sm leading-relaxed text-on-surface-variant ">
          Listings are saved to your account — published parcels appear in the public catalog.
        </p>
      </form>
    </Modal>
  );
}
