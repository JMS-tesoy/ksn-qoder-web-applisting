import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Heart, Images, Share2, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { ksnPill } from '../lib/ksnMobile';
import { Dialog } from './Dialog';
import { IconButton } from './IconButton';
import { PropertyImage } from './PropertyImage';
import { imageSrcSet } from '../lib/images';

interface GalleryProps {
  images: string[];
  title: string;
}

function useLightbox(imagesLength: number) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        setLightboxIndex((index) => (index === null ? null : (index + 1) % imagesLength));
      }
      if (event.key === 'ArrowLeft') {
        setLightboxIndex((index) =>
          index === null ? null : (index - 1 + imagesLength) % imagesLength,
        );
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [imagesLength, lightboxIndex]);

  return [lightboxIndex, setLightboxIndex] as const;
}

function GalleryLightbox({
  images,
  title,
  activeIndex,
  onSelect,
  onClose,
}: {
  images: string[];
  title: string;
  activeIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  return (
    <Dialog
      ariaLabel={`${title} photo gallery`}
      closeOnBackdrop={false}
      onClose={onClose}
      open
      overlayClassName="z-[110]"
      panelClassName="flex h-full w-full flex-col bg-deep text-white animate-fade-in"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <p className="text-label-sm font-bold uppercase  text-white/60">Photo gallery</p>
          <p className="mt-0.5 truncate text-body-md font-semibold text-white/85">{title}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="whitespace-nowrap text-label-md font-medium tabular-nums text-white/70">
            {activeIndex + 1} / {images.length}
          </span>
          <IconButton
            className="border border-white/15 hover:border-white/30"
            label="Close gallery"
            onClick={onClose}
            tone="onDark"
          >
            <X className="size-5" strokeWidth={1.6} />
          </IconButton>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-16">
        <IconButton
          className="absolute left-3 z-20 border border-white/15 bg-black/25  hover:bg-surface-low/15 sm:left-5"
          label="Previous photo"
          onClick={() => onSelect((activeIndex - 1 + images.length) % images.length)}
          tone="onDark"
        >
          <ChevronLeft className="size-5" strokeWidth={1.6} />
        </IconButton>
        <div className="relative z-10 h-[64vh] w-full max-w-6xl">
          <PropertyImage
            alt={`${title}, photo ${activeIndex + 1}`}
            className="!bg-transparent"
            fit="contain"
            priority
            sizes="(min-width: 1024px) 70vw, 100vw"
            src={images[activeIndex]}
          />
        </div>
        <IconButton
          className="absolute right-3 z-20 border border-white/15 bg-black/25  hover:bg-surface-low/15 sm:right-5"
          label="Next photo"
          onClick={() => onSelect((activeIndex + 1) % images.length)}
          tone="onDark"
        >
          <ChevronRight className="size-5" strokeWidth={1.6} />
        </IconButton>
      </div>

      <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 no-scrollbar sm:py-5">
        {images.map((image, index) => (
          <button
            aria-label={`Go to photo ${index + 1}`}
            className={cn(
 'relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-14 sm:w-20',
              index === activeIndex
                ? 'border-warm-sand opacity-100'
                : 'border-transparent opacity-40 hover:opacity-75',
            )}
            key={image}
            onClick={() => onSelect(index)}
            type="button"
          >
            <img
              alt=""
              className="h-full w-full object-cover"
              sizes="80px"
              src={image}
              srcSet={imageSrcSet(image)}
            />
          </button>
        ))}
      </div>
    </Dialog>
  );
}

export function Gallery({ images, title }: GalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useLightbox(images.length);
  const activeIndex = lightboxIndex ?? 0;

  if (images.length === 0) {
    return (
      <div className="relative h-[260px] overflow-hidden rounded-2xl border border-outline-variant bg-surface-container sm:h-[440px] lg:h-[520px]">
        <PropertyImage alt={title} sizes="(min-width: 640px) 100vw, 100vw" />
        <div className="absolute inset-x-0 bottom-0 bg-deep/45 px-4 py-3 text-label-md font-semibold text-white">
          Photos not provided by the seller — verify the site in person.
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="relative hidden h-[440px] grid-cols-[1.6fr_0.8fr] grid-rows-2 gap-2 sm:grid lg:h-[520px]">
        <button
          aria-label={`View photo 1 of ${images.length}`}
          className="group relative row-span-2 overflow-hidden rounded-2xl text-left"
          onClick={() => setLightboxIndex(0)}
          type="button"
        >
          <PropertyImage
            alt={`${title}, main photo`}
            imgClassName=""
            priority
            sizes="(min-width: 640px) 62vw, 100vw"
            src={images[0]}
          />
          <div className="absolute inset-0 bg-deep/0 transition-colors duration-sheet group-hover:bg-deep/5" />
        </button>
        {images.slice(1, 3).map((image, index) => (
          <button
            aria-label={`View photo ${index + 2} of ${images.length}`}
            className="group relative overflow-hidden rounded-3xl text-left"
            key={image}
            onClick={() => setLightboxIndex(index + 1)}
            type="button"
          >
            <PropertyImage
              alt={`${title}, photo ${index + 2}`}
              imgClassName=""
              sizes="(min-width: 640px) 28vw, 100vw"
              src={image}
            />
          </button>
        ))}
        <button
          className="absolute bottom-4 right-4 z-20 inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-deep/40 px-4 text-label-md font-semibold text-white  transition hover:bg-deep/60"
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
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-2xl"
          onClick={() => setLightboxIndex(0)}
          type="button"
        >
          <PropertyImage alt={`${title}, main photo`} sizes="100vw" src={images[0]} />
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-deep/40 px-2.5 py-1.5 text-label-sm font-semibold text-white ">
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
              <PropertyImage alt={`${title}, photo ${index + 1}`} sizes="25vw" src={image} />
              {index === images.length - 1 && (
                <span className="absolute inset-0 grid place-items-center bg-deep/45 text-label-md font-bold text-white -[1px]">
                  +{images.length - 1}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {lightboxIndex !== null && (
        <GalleryLightbox
          activeIndex={activeIndex}
          images={images}
          onClose={() => setLightboxIndex(null)}
          onSelect={(index) => setLightboxIndex(index)}
          title={title}
        />
      )}
    </>
  );
}

const heroIconClass =
  'grid size-10 shrink-0 place-items-center rounded-full bg-surface/95 text-on-surface shadow-soft backdrop-blur transition-colors duration-tap ease-stitch hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

export function MobileGalleryHero({
  images,
  title,
  saved,
  onToggleSave,
  onShare,
}: {
  images: string[];
  title: string;
  saved: boolean;
  onToggleSave: () => void;
  onShare: () => void;
}) {
  const navigate = useNavigate();
  const [lightboxIndex, setLightboxIndex] = useLightbox(images.length);
  const activeIndex = lightboxIndex ?? 0;

  const goBack = () => {
    const historyState = window.history.state as { idx?: number } | null;
    if ((historyState?.idx ?? 0) > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <>
      <div className="relative h-[300px] w-full overflow-hidden bg-surface-container sm:h-[380px]">
        {images.length > 0 ? (
          <button
            aria-label={`Open photo gallery for ${title}`}
            className="absolute inset-0 block text-left"
            onClick={() => setLightboxIndex(0)}
            type="button"
          >
            <PropertyImage
              alt={`${title}, main photo`}
              priority
              sizes="100vw"
              src={images[0]}
            />
          </button>
        ) : (
          <PropertyImage alt={title} sizes="100vw" />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-deep/35 to-transparent"
        />

        <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8">
          <button aria-label="Go back" className={heroIconClass} onClick={goBack} type="button">
            <ArrowLeft className="size-[18px]" strokeWidth={1.9} />
          </button>
          <div className="flex items-center gap-2">
            <button
              aria-label="Share listing"
              className={heroIconClass}
              onClick={onShare}
              type="button"
            >
              <Share2 className="size-[17px]" strokeWidth={1.9} />
            </button>
            <button
              aria-label={saved ? 'Remove from saved parcels' : 'Save this parcel'}
              aria-pressed={saved}
              className={cn(heroIconClass, saved && 'text-error')}
              onClick={onToggleSave}
              type="button"
            >
              <Heart
                className={cn('size-[18px]', saved && 'fill-current')}
                strokeWidth={1.9}
              />
            </button>
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-4 z-20 flex items-end justify-between gap-2 sm:inset-x-8">
          <span className={ksnPill('sand', 'shadow-soft')}>For Sale</span>
          {images.length > 0 && (
            <button
              aria-label={`View all ${images.length} photos`}
              className="inline-flex items-center gap-1.5 rounded-full bg-deep/65 px-3 py-1.5 text-label-md font-semibold text-white backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              onClick={() => setLightboxIndex(0)}
              type="button"
            >
              <Images className="size-4" strokeWidth={1.8} />
              1 / {images.length} · View all
            </button>
          )}
        </div>

        {images.length === 0 && (
          <div className="absolute inset-x-0 bottom-14 bg-deep/45 px-4 py-3 text-label-md font-semibold text-white">
            Photos not provided by the seller — verify the site in person.
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 pt-2 sm:px-8">
          {images.map((image, index) => (
            <button
              aria-label={`View photo ${index + 1} of ${images.length}`}
              className={cn(
                'relative h-[64px] w-[88px] shrink-0 overflow-hidden rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                index === activeIndex ? 'border-primary' : 'border-outline-variant',
              )}
              key={image}
              onClick={() => setLightboxIndex(index)}
              type="button"
            >
              <PropertyImage
                alt={`${title}, photo ${index + 1}`}
                sizes="88px"
                src={image}
              />
            </button>
          ))}
        </div>
      )}

      {lightboxIndex !== null && (
        <GalleryLightbox
          activeIndex={activeIndex}
          images={images}
          onClose={() => setLightboxIndex(null)}
          onSelect={(index) => setLightboxIndex(index)}
          title={title}
        />
      )}
    </>
  );
}
