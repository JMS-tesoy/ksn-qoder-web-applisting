import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  ChevronDown,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { CITY_LIST, PROPERTY_TYPES } from '../lib/filters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { submitSellerRequest } from '../lib/sellerRequests';
import { Button } from './Button';
import { fieldClass, labelClass } from './FormStyles';
import { Modal } from './Modal';

interface SellerModalProps {
  open: boolean;
  onClose: () => void;
}

export function SellerModal({ open, onClose }: SellerModalProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [landType, setLandType] = useState('');
  const [area, setArea] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setError('');
    setBusy(false);
    setName(user?.name ?? '');
    setPhone(user?.phone ?? '');
    setCity('');
    setLandType('');
    setArea('');
    setNotes('');
  }, [open, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await submitSellerRequest({ name, phone, city, landType, area, notes });
      setSubmitted(true);
      showToast('Valuation request sent. A KSN advisor will follow up.');
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : 'Unable to send your request. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal className="sm:max-w-[620px]" label="List your land with KSN" onClose={onClose} open={open}>
      <div className="relative overflow-hidden">
        <div className="relative p-6 sm:p-8">
          {submitted ? (
            <div className="py-8 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-primary-container text-primary ">
                <CalendarCheck2 className="size-7" strokeWidth={1.6} />
              </div>
              <p className="eyebrow mt-6 flex justify-center text-center text-on-surface-variant ">Request sent</p>
              <h2 className="mx-auto mt-3 max-w-md font-display text-headline-lg   text-on-surface ">
                Thank you{name ? `, ${name.trim().split(' ')[0]}` : ''}.
              </h2>
              <p className="mx-auto mt-4 max-w-sm text-body-md leading-relaxed text-on-surface-variant ">
                Your valuation request was sent to the KSN team. A local advisor will follow up
                using the mobile number you provided.
              </p>
              <div className="mx-auto mt-6 flex max-w-sm items-center gap-3 rounded-2xl bg-surface-container p-4 text-left ">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-low text-primary ">
                  <MapPin className="size-[18px]" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-on-surface ">{city || 'Negros Island'}</p>
                  <p className="mt-0.5 text-body-md text-on-surface-variant ">
                    {landType || 'Land'} · {area || 'Area to confirm'}
                  </p>
                </div>
              </div>
              <Button className="mt-7 w-full sm:w-auto" onClick={onClose} size="lg">
                Back to browsing
                <ArrowRight className="size-4" strokeWidth={1.8} />
              </Button>
            </div>
          ) : (
            <>
              <div className="pr-10">
                <p className="eyebrow text-on-surface-variant ">For landowners</p>
                <h2 className="mt-3 font-display text-headline-lg   text-on-surface ">
                  List your land with KSN.
                </h2>
                <p className="mt-3 max-w-md text-body-md leading-relaxed text-on-surface-variant ">
                  Tell us about your land and a local KSN advisor will follow up to discuss
                  valuation, documents, and listing it with KSN.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                {['Free valuation', 'No upfront fee', 'Local buyers'].map((item) => (
                  <span
                    className="inline-flex items-center gap-1.5 text-body-md font-semibold text-on-surface-variant "
                    key={item}
                  >
                    <span className="grid size-4 place-items-center rounded-full bg-primary-container text-primary ">
                      <Check className="size-2.5" strokeWidth={2.5} />
                    </span>
                    {item}
                  </span>
                ))}
              </div>

              <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="seller-name">
                      Your name
                    </label>
                    <input
                      className={fieldClass}
                      id="seller-name"
                      maxLength={120}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Juan dela Cruz"
                      required
                      type="text"
                      value={name}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="seller-phone">
                      Mobile number
                    </label>
                    <input
                      className={fieldClass}
                      id="seller-phone"
                      maxLength={24}
                      minLength={7}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+63 917 000 0000"
                      required
                      type="tel"
                      value={phone}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="seller-city">
                      Location
                    </label>
                    <div className="relative">
                      <select
                        className={`${fieldClass} appearance-none pr-10`}
                        id="seller-city"
                        onChange={(event) => setCity(event.target.value)}
                        required
                        value={city}
                      >
                        <option value="">Select a city</option>
                        {CITY_LIST.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant " />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="seller-type">
                      Land type
                    </label>
                    <div className="relative">
                      <select
                        className={`${fieldClass} appearance-none pr-10`}
                        id="seller-type"
                        onChange={(event) => setLandType(event.target.value)}
                        required
                        value={landType}
                      >
                        <option disabled value="">
                          Select a type
                        </option>
                        {PROPERTY_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant " />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label className={labelClass} htmlFor="seller-area">
                      Approx. area
                    </label>
                    <input
                      className={fieldClass}
                      id="seller-area"
                      maxLength={60}
                      onChange={(event) => setArea(event.target.value)}
                      placeholder="e.g. 1,200 m²"
                      required
                      type="text"
                      value={area}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="seller-notes">
                      Anything we should know?
                    </label>
                    <input
                      className={fieldClass}
                      id="seller-notes"
                      maxLength={500}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Title status, access, or your plans"
                      type="text"
                      value={notes}
                    />
                  </div>
                </div>

                {error && (
                  <p
                    className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-container px-3.5 py-2.5 text-label-md leading-relaxed text-on-error-container"
                    role="alert"
                  >
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.9} />
                    {error}
                  </p>
                )}

                <Button className="mt-1 w-full" disabled={busy} size="lg" type="submit">
                  {busy ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" strokeWidth={1.8} />
                      Sending request…
                    </>
                  ) : (
                    <>
                      Request a free valuation
                      <ArrowRight className="size-4" strokeWidth={1.8} />
                    </>
                  )}
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-center text-label-md leading-relaxed text-on-surface-variant ">
                  <ShieldCheck className="size-3" />
                  We only use these details to follow up on your land request.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
