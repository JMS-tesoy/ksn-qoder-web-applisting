import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CalendarCheck2, Check, ChevronDown, MapPin, ShieldCheck } from 'lucide-react';
import { CITY_LIST, PROPERTY_TYPES } from '../lib/filters';
import { useToast } from '../context/ToastContext';
import { Button } from './Button';
import { fieldClass, labelClass, textareaClass } from './FormStyles';
import { Modal } from './Modal';

interface SellerModalProps {
  open: boolean;
  onClose: () => void;
}

export function SellerModal({ open, onClose }: SellerModalProps) {
  const { showToast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    if (open) setSubmitted(false);
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    showToast('Valuation request received. An advisor will be in touch.');
  };

  return (
    <Modal className="sm:max-w-[620px]" label="List your land with KSN" onClose={onClose} open={open}>
      <div className="relative overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-sun/15 blur-3xl dark:bg-sun/10" />
        <div className="relative p-6 sm:p-8">
          {submitted ? (
            <div className="py-8 text-center">
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-forest/[0.08] text-forest dark:bg-sun/10 dark:text-sun">
                <CalendarCheck2 className="size-7" strokeWidth={1.6} />
              </div>
              <p className="eyebrow mt-6 flex justify-center text-center text-moss dark:text-sage">Request received</p>
              <h2 className="mx-auto mt-3 max-w-md font-display text-[2.2rem] leading-[1.02] tracking-[-0.04em] text-ink dark:text-canvas">
                Your land is on our radar{name ? `, ${name.split(' ')[0]}` : ''}.
              </h2>
              <p className="mx-auto mt-4 max-w-sm text-sm leading-relaxed text-ink/55 dark:text-canvas/50">
                A local advisor will reach out within one business day to arrange a walk-through and prepare a
                complimentary valuation.
              </p>
              <div className="mx-auto mt-6 flex max-w-sm items-center gap-3 rounded-2xl bg-canvas p-4 text-left dark:bg-white/[0.04]">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-forest shadow-sm dark:bg-night-raised dark:text-sun">
                  <MapPin className="size-[18px]" strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink dark:text-canvas">{city || 'Negros Island'}</p>
                  <p className="mt-0.5 text-[11px] text-ink/45 dark:text-canvas/40">
                    Complimentary title &amp; boundary pre-check included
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
                <p className="eyebrow text-moss dark:text-sage">For landowners</p>
                <h2 className="mt-3 font-display text-[2.25rem] leading-[1] tracking-[-0.045em] text-ink dark:text-canvas">
                  List your land with KSN.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ink/55 dark:text-canvas/50">
                  Tell us a little about your property. We&apos;ll handle the title check, photography, and the search
                  for the right buyer.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                {['Free valuation', 'No upfront fee', 'Local buyers'].map((item) => (
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink/60 dark:text-canvas/55"
                    key={item}
                  >
                    <span className="grid size-4 place-items-center rounded-full bg-forest/10 text-forest dark:bg-sun/10 dark:text-sun">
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
                      placeholder="+63 917 000 0000"
                      required
                      type="tel"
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
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/35 dark:text-canvas/35" />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="seller-type">
                      Land type
                    </label>
                    <div className="relative">
                      <select className={`${fieldClass} appearance-none pr-10`} defaultValue="" id="seller-type" required>
                        <option disabled value="">
                          Select a type
                        </option>
                        {PROPERTY_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-ink/35 dark:text-canvas/35" />
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label className={labelClass} htmlFor="seller-area">
                      Approx. area
                    </label>
                    <input className={fieldClass} id="seller-area" placeholder="e.g. 1,200 m²" required type="text" />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="seller-notes">
                      Anything we should know?
                    </label>
                    <input
                      className={fieldClass}
                      id="seller-notes"
                      placeholder="Title status, access, or your plans"
                      type="text"
                    />
                  </div>
                </div>

                <Button className="mt-1 w-full" size="lg" type="submit">
                  Request a free valuation
                  <ArrowRight className="size-4" strokeWidth={1.8} />
                </Button>

                <p className="flex items-center justify-center gap-1.5 text-center text-[10px] leading-relaxed text-ink/35 dark:text-canvas/30">
                  <ShieldCheck className="size-3" />
                  Your details stay private. No obligation, no listing fee until sold.
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
