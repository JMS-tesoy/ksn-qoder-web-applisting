import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { PropertyImage } from './PropertyImage';

interface GalleryProps {
  images: string[];
  title: string;
}

export function Gallery({ images, title }: GalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxIndex(null);
      if (event.key === 'ArrowRight') {
        setLightboxIndex((index) => (index === null ? null : (index + 1) % images.length));
      }
      if (event.key === 'ArrowLeft') {
        setLightboxIndex((index) =>
          index === null ? null : (index - 1 + images.length) % images.length,
        );
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
    };
  }, [images.length, lightboxIndex]);

  const activeIndex = lightboxIndex ?? 0;

  return (
    <>
      <div className="relative hidden h-[440px] grid-cols-[1.6fr_0.8fr] grid-rows-2 gap-2 sm:grid lg:h-[520px]">
        <button
          aria-label={`View photo 1 of ${images.length}`}
          className="group relative row-span-2 overflow-hidden rounded-[1.6rem] text-left"
          onClick={() => setLightboxIndex(0)}
          type="button"
        >
          <PropertyImage
            alt={`${title}, main photo`}
            imgClassName="transition-transform duration-[1000ms] group-hover:scale-[1.025]"
            priority
            src={images[0]}
          />
          <div className="absolute inset-0 bg-forest-950/0 transition-colors duration-500 group-hover:bg-forest-950/5" />
        </button>
        {images.slice(1, 3).map((image, index) => (
          <button
            aria-label={`View photo ${index + 2} of ${images.length}`}
            className="group relative overflow-hidden rounded-[1.35rem] text-left"
            key={image}
            onClick={() => setLightboxIndex(index + 1)}
            type="button"
          >
            <PropertyImage
              alt={`${title}, photo ${index + 2}`}
              imgClassName="transition-transform duration-[1000ms] group-hover:scale-[1.035]"
              src={image}
            />
          </button>
        ))}
        <button
          className="absolute bottom-4 right-4 z-20 inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-forest-950/40 px-4 text-[10.5px] font-semibold text-white backdrop-blur-xl transition hover:bg-forest-950/60"
          onClick={() => setLightboxIndex(0)}
          type="button"
        >
          <Images className="size-3.5" strokeWidth={1.9} />
          View all {images.length} photos
        </button>
      </div>

      <div className="sm:hidden">
        <button
          aria-label={`View all ${images.length} photos`}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-[1.5rem]"
          onClick={() => setLightboxIndex(0)}
          type="button"
        >
          <PropertyImage alt={`${title}, main photo`} priority src={images[0]} />
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-forest-950/40 px-2.5 py-1.5 text-[9px] font-semibold text-white backdrop-blur-md">
            <Images className="size-3" />
            1 / {images.length}
          </span>
        </button>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {images.map((image, index) => (
            <button
              aria-label={`View photo ${index + 1} of ${images.length}`}
              className="relative aspect-square overflow-hidden rounded-xl"
              key={image}
              onClick={() => setLightboxIndex(index)}
              type="button"
            >
              <PropertyImage alt={`${title}, photo ${index + 1}`} src={image} />
              {index === images.length - 1 && (
                <span className="absolute inset-0 grid place-items-center bg-forest-950/45 text-[10px] font-bold text-white backdrop-blur-[1px]">
                  +{images.length - 1}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {lightboxIndex !== null &&
        createPortal(
          <div
            aria-label={`${title} photo gallery`}
            aria-modal="true"
            className="fixed inset-0 z-[110] flex flex-col bg-[#09120D] text-white animate-fade-in"
            role="dialog"
          >
            <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/35">Photo gallery</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-white/85">{title}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-medium tabular-nums text-white/45">
                  {activeIndex + 1} / {images.length}
                </span>
                <button
                  aria-label="Close gallery"
                  className="grid size-10 place-items-center rounded-full border border-white/15 text-white/65 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
                  onClick={() => setLightboxIndex(null)}
                  type="button"
                >
                  <X className="size-5" strokeWidth={1.6} />
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-16">
              <div className="absolute inset-0 overflow-hidden opacity-25 blur-3xl">
                <img alt="" className="h-full w-full object-cover" src={images[activeIndex]} />
              </div>
              <button
                aria-label="Previous photo"
                className="absolute left-3 z-20 grid size-11 place-items-center rounded-full border border-white/15 bg-black/25 text-white/75 backdrop-blur-md transition hover:bg-white/15 hover:text-white sm:left-5"
                onClick={() =>
                  setLightboxIndex((activeIndex - 1 + images.length) % images.length)
                }
                type="button"
              >
                <ChevronLeft className="size-5" strokeWidth={1.6} />
              </button>
              <div className="relative z-10 h-[64vh] w-full max-w-6xl">
                <PropertyImage
                  alt={`${title}, photo ${activeIndex + 1}`}
                  className="!bg-transparent"
                  fit="contain"
                  priority
                  src={images[activeIndex]}
                />
              </div>
              <button
                aria-label="Next photo"
                className="absolute right-3 z-20 grid size-11 place-items-center rounded-full border border-white/15 bg-black/25 text-white/75 backdrop-blur-md transition hover:bg-white/15 hover:text-white sm:right-5"
                onClick={() => setLightboxIndex((activeIndex + 1) % images.length)}
                type="button"
              >
                <ChevronRight className="size-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 no-scrollbar sm:py-5">
              {images.map((image, index) => (
                <button
                  aria-label={`Go to photo ${index + 1}`}
                  className={cn(
                    'relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-14 sm:w-20',
                    index === activeIndex
                      ? 'border-sun opacity-100'
                      : 'border-transparent opacity-40 hover:opacity-75',
                  )}
                  key={image}
                  onClick={() => setLightboxIndex(index)}
                  type="button"
                >
                  <img alt="" className="h-full w-full object-cover" src={image} />
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
