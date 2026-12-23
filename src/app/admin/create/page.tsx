'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { fetchPhotos } from '@/lib/cloud';
import { formatCurrency } from '@/lib/format';
import { NO_PHOTO, resizePhotos } from '@/lib/images';
import { getCategories } from '@/lib/search';
import { Footer } from '@/components/layout/Footer';
import type { EventMedia, PreviousEdition, WorkshopEvent } from '@/lib/types';

const MAX_PHOTOS = 5;
const CUSTOM = 'Custom';
const DEFAULT_STUDIO_PHOTO = '/images/studio-hearthstone.svg';

type Mode = 'create' | 'edit' | 'next';
type SkillLevel = WorkshopEvent['skillLevel'];

// Adds the slashes while the user types: 07112027 -> 07/11/2027.
function formatDateInput(value: string): string {
  const d = value.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
}

// Returns null unless the text is a real dd/mm/yyyy date.
function parseStart(date: string, time: string): Date | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(date);
  if (!match || !time) return null;
  const [day, month, year] = match.slice(1).map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  const result = new Date(year, month - 1, day, hours, minutes);
  return result.getDate() === day && result.getMonth() === month - 1 ? result : null;
}

const pad = (n: number) => String(n).padStart(2, '0');
const toDateInput = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const toTimeInput = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const formatTime = (d: Date) =>
  d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

// The photos a workshop already has, cover first.
function existingPhotos(event: WorkshopEvent): EventMedia[] {
  const fromForm = event.id.startsWith('evt-');
  const all = [
    ...(event.coverImage === NO_PHOTO ? [] : [{ url: event.coverImage, alt: event.coverAlt }]),
    ...event.locationPhotos.filter((p) => !(fromForm && p.url === DEFAULT_STUDIO_PHOTO)),
    ...(event.galleryImages ?? []),
  ];
  return all.filter((p, i) => all.findIndex((q) => q.url === p.url) === i).slice(0, MAX_PHOTOS);
}

// Carries a finished run into the history of the next one.
function editionsAfter(source: WorkshopEvent, isLive: boolean): PreviousEdition[] {
  const ran =
    source.postEventRecap ||
    source.status === 'expired' ||
    new Date(source.endAtIso).getTime() < Date.now();
  if (!ran) return source.previousEditions;
  const recap = source.postEventRecap;
  return [
    {
      id: `ed-${Date.now()}`,
      editionLabel: 'Previous Edition',
      dateLabel: source.dateDisplay.split('·')[0]?.trim() || 'Past Run',
      attendeeCount: source.bookedCount,
      ratingAvg: source.ratingAvg,
      notes: recap?.summary ?? '',
      photos: recap?.photos?.length
        ? recap.photos
        : source.coverImage === NO_PHOTO
          ? []
          : [{ url: source.coverImage, alt: source.title }],
      ...(isLive && recap?.photoCount ? { recapSetId: source.id } : {}),
    },
    ...source.previousEditions,
  ];
}

function Notice({ text }: { text: string }) {
  return (
    <div className="min-h-screen bg-white px-5 py-24 text-center text-ink-muted">
      <p>{text}</p>
      <Link href="/admin?tab=events" className="kc-btn-primary mt-6">
        Back to Admin Panel
      </Link>
    </div>
  );
}

const loading = <div className="min-h-screen p-24 text-center text-ink-muted">Loading…</div>;

// Works out whether this is a new workshop, an edit, or the next run of an old one.
function WorkshopLoader() {
  const params = useSearchParams();
  const editId = params.get('edit');
  const nextId = params.get('next');
  const sourceId = editId ?? nextId;
  const mode: Mode = editId ? 'edit' : nextId ? 'next' : 'create';
  const { events, hydrated, currentUser } = useAppStore();
  const source = sourceId ? events.find((e) => e.id === sourceId) : undefined;
  const photoSetId = source?.photoSetId;

  const [stored, setStored] = useState<{ id: string; photos: EventMedia[] } | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    if (!photoSetId) return;
    setLoadError(false);
    fetchPhotos(photoSetId)
      .then((photos) => setStored({ id: photoSetId, photos }))
      .catch((e) => {
        console.error(e);
        setLoadError(true);
      });
  }, [photoSetId]);

  if (!hydrated) return loading;
  if (sourceId && source?.hostId !== currentUser?.id) {
    return <Notice text="This workshop is not available to change from your account." />;
  }
  if (loadError) return <Notice text="Could not load the photos. Please try again." />;
  if (photoSetId && stored?.id !== photoSetId) return loading;

  return (
    <WorkshopForm
      key={`${mode}-${sourceId ?? ''}`}
      mode={mode}
      source={source}
      initialPhotos={photoSetId ? stored!.photos : source ? existingPhotos(source) : []}
    />
  );
}

export default function CreateWorkshopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <WorkshopLoader />
    </Suspense>
  );
}

function WorkshopForm({
  mode,
  source,
  initialPhotos,
}: {
  mode: Mode;
  source?: WorkshopEvent;
  initialPhotos: EventMedia[];
}) {
  const router = useRouter();
  const { events, categories, createEvent, editEvent, currentUser, isLiveFirebase } =
    useAppStore();
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');

  const activeCategories = categories.filter((c) => c.active);
  const [initialCategories] = useState(() => {
    if (!source) return { selected: ['Pottery'], custom: '' };
    const known = activeCategories.map((c) => c.name);
    const own = getCategories(source);
    const custom = own.find((n) => !known.includes(n)) ?? '';
    return {
      selected: [...own.filter((n) => known.includes(n)), ...(custom ? [CUSTOM] : [])],
      custom,
    };
  });
  // A new run needs its own date, so only an edit starts with the old one.
  const [initialDate] = useState(() =>
    mode === 'edit' && source ? toDateInput(new Date(source.startAtIso)) : ''
  );
  const [initialTime] = useState(() =>
    source ? toTimeInput(new Date(source.startAtIso)) : '15:00'
  );

  const [title, setTitle] = useState(source?.title ?? 'Stoneware Bowl Glazing');
  const [selected, setSelected] = useState<string[]>(initialCategories.selected);
  const [customCategory, setCustomCategory] = useState(initialCategories.custom);
  const [categoryError, setCategoryError] = useState('');
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(initialTime);
  const [dateError, setDateError] = useState('');

  const start = parseStart(date, time);
  const dateChanged = date !== initialDate || time !== initialTime || mode !== 'edit';
  const dateLabel = !dateChanged
    ? source!.dateDisplay
    : start
      ? `${start
          .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
          .toUpperCase()} · ${formatTime(start)}`
      : 'DATE TO BE SET';

  const toggleCategory = (name: string) => {
    setCategoryError('');
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };
  const [studioName, setStudioName] = useState(
    source?.hostStudio ??
      events.find((e) => e.hostId === currentUser?.id)?.hostStudio ??
      currentUser?.studioName ??
      ''
  );
  const [price, setPrice] = useState(String(source?.price ?? 72));
  const [seats, setSeats] = useState(String(source?.capacity ?? 8));
  const [description, setDescription] = useState(
    source?.description ??
      'Dip, brush, and layer mineral glazes on two bisque-fired stoneware bowls.'
  );
  const [included, setIncluded] = useState(source?.includedItems.join('\n') ?? '');
  // Seats already sold cannot be taken away by an edit.
  const minSeats = mode === 'edit' ? Math.max(1, source!.bookedCount) : 1;

  const [showMore, setShowMore] = useState(mode !== 'create');
  const [address, setAddress] = useState(source?.location.address ?? '418 Alder St, Suite 2B');
  const [district, setDistrict] = useState(source?.location.district ?? 'Arts District');
  const [city, setCity] = useState(source?.location.city ?? 'Portland');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(source?.skillLevel ?? 'All Levels');
  const [photos, setPhotos] = useState<EventMedia[]>(initialPhotos);
  const [photosChanged, setPhotosChanged] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const previewImage = photos[0]?.url;

  async function handlePhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ''; // lets the same file be picked again
    const room = MAX_PHOTOS - photos.length;
    const tried = files.slice(0, room);
    const urls = await resizePhotos(tried);
    if (urls.length) {
      setPhotos((prev) =>
        [...prev, ...urls.map((url) => ({ url, alt: `${title.trim()} photo` }))].slice(0, MAX_PHOTOS)
      );
      setPhotosChanged(true);
    }
    if (urls.length < tried.length) {
      setPhotoError('Some files could not be read. Use JPG, PNG or WebP images.');
    } else if (files.length > room) {
      setPhotoError(`You can add up to ${MAX_PHOTOS} photos. The extra ones were skipped.`);
    } else {
      setPhotoError('');
    }
  }

  const numericPrice = Math.max(0, Number(price) || 0);
  const numericSeats = Math.max(1, Number(seats) || 1);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const custom = customCategory.trim();
    if (selected.includes(CUSTOM) && !custom) {
      setCategoryError('Type your custom category, or unselect Custom.');
      return;
    }
    const chosen = Array.from(new Set(selected.map((n) => (n === CUSTOM ? custom : n))));
    if (chosen.length === 0) {
      setCategoryError('Select at least one category.');
      return;
    }
    // An edit may keep a past date, but a date that is new has to be in the future.
    if (dateChanged && (!start || start.getTime() < Date.now())) {
      setDateError('Enter a future date as dd/mm/yyyy.');
      return;
    }
    if (isLiveFirebase && !currentUser) {
      setPublishError('Sign in to publish a workshop.');
      return;
    }

    // Make sure the browser has room, otherwise the workshop would vanish on reload.
    if (!isLiveFirebase) {
      try {
        window.localStorage.setItem('kc_space_check', JSON.stringify(photos));
        window.localStorage.removeItem('kc_space_check');
      } catch {
        setShowMore(true);
        setPhotoError('Not enough browser storage for these photos. Remove some and try again.');
        return;
      }
    }

    let schedule = null;
    if (dateChanged && start) {
      const end = new Date(start.getTime() + 2.5 * 60 * 60 * 1000);
      const timeRange = `${formatTime(start)} – ${formatTime(end)}`;
      const longDate = start.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      });
      schedule = {
        dateDisplay: dateLabel,
        timeRangeDisplay: timeRange,
        fullDateDisplay: `${longDate} · ${timeRange}`,
        startAtIso: start.toISOString(),
        endAtIso: end.toISOString(),
      };
    }

    const studio = studioName.trim() || 'Hearthstone Clay Studio';
    const details = {
      title: title.trim(),
      category: chosen[0],
      categories: chosen,
      tags: [...chosen.slice(1), skillLevel],
      skillLevel,
      price: numericPrice,
      capacity: numericSeats,
      shortDescription: description.trim(),
      description: description.trim(),
      includedItems: included
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      hostStudio: studio,
    };
    const place = {
      venueName: studio,
      address: address.trim(),
      district: district.trim(),
      city: city.trim(),
    };

    setPublishing(true);
    setPublishError('');
    try {
      if (mode === 'edit') {
        await editEvent(
          source!.id,
          {
            ...details,
            coverAlt: details.title,
            location: { ...source!.location, ...place },
            // Giving an ended workshop a new date opens it for booking again.
            ...(schedule
              ? {
                  ...schedule,
                  ...(source!.status === 'expired'
                    ? { status: 'published' as const, showInPastShowcase: false }
                    : {}),
                }
              : {}),
          },
          photosChanged ? photos : null
        );
        router.push('/admin?tab=events');
        return;
      }

      const created = await createEvent({
        ...details,
        ...place,
        ...schedule!,
        hostName: source?.hostName ?? currentUser?.name ?? 'Maya Lin',
        costPerEvent: source?.costPerEvent ?? 0,
        costPerAttendee: source?.costPerAttendee ?? 0,
        coverImage: previewImage ?? NO_PHOTO,
        locationPhotos: photos,
        status: 'published',
        ...(source
          ? {
              seriesId: source.seriesId,
              previousEditions: editionsAfter(source, isLiveFirebase),
            }
          : {}),
      });
      router.push(`/events/${created.slug}?from=admin`);
    } catch (err) {
      console.error(err);
      const message = (err as Error).message ?? '';
      setPublishError(
        /seats are already booked|browser storage|no longer exists/.test(message)
          ? message
          : 'Could not save. Check your connection and try again.'
      );
      setPublishing(false);
    }
  }

  const heading =
    mode === 'edit' ? 'Edit workshop' : mode === 'next' ? 'Run the next edition' : 'Create a workshop';
  const intro =
    mode === 'edit'
      ? 'Change any detail and save. Bookings already made are kept.'
      : mode === 'next'
        ? 'Pick the new date and time, and update anything else that has changed.'
        : 'Share your craft with local makers. Set your session details, seat limit, and materials included.';
  const action =
    mode === 'edit' ? 'Save changes' : mode === 'next' ? 'Publish next edition' : 'Publish workshop';

  return (
    <div className="flex min-h-[calc(100svh-79px)] flex-col bg-white">
      <div className="mx-auto w-full max-w-[1060px] flex-1 px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
        <Link
          href="/admin?tab=events"
          className="mb-4 inline-block text-[12.5px] font-medium text-ink-body hover:text-kiln"
        >
          ← Back to Admin Panel
        </Link>
        <h1 className="font-serif text-[34px] font-semibold tracking-tight text-ink sm:text-[40px]">
          {heading}
        </h1>
        <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-ink-body">{intro}</p>

        {/* Two-column layout matching Design Page 4 */}
        <div className="mt-9 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Form Card */}
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-blush-border bg-blush/55 p-6 sm:p-7 lg:col-span-7"
          >
            <div className="space-y-5">
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                  Workshop title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Stoneware Bowl Glazing"
                  className="kc-input"
                />
              </div>

              {/* Craft category pills */}
              <div>
                <label className="mb-2 block text-[12px] font-semibold text-ink">
                  Craft categories (select one or more)
                </label>
                <div className="flex flex-wrap gap-2">
                  {[...activeCategories.map((c) => c.name), CUSTOM].map((name) => {
                    const active = selected.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCategory(name)}
                        className={`rounded-full px-4 py-1.5 text-[12px] font-medium transition-colors ${
                          active
                            ? 'bg-kiln text-white'
                            : 'border border-blush-border bg-white text-ink-body hover:border-kiln/40 hover:text-kiln'
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
                {selected.includes(CUSTOM) && (
                  <input
                    type="text"
                    autoFocus
                    maxLength={30}
                    value={customCategory}
                    onChange={(e) => {
                      setCustomCategory(e.target.value);
                      setCategoryError('');
                    }}
                    placeholder="Type your category"
                    aria-label="Custom category"
                    className="kc-input mt-2"
                  />
                )}
                {categoryError && (
                  <p role="alert" className="mt-1 text-[12px] text-kiln">
                    {categoryError}
                  </p>
                )}
              </div>

              {/* Date & Studio */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Date &amp; time
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={date}
                      onChange={(e) => {
                        setDate(formatDateInput(e.target.value));
                        setDateError('');
                      }}
                      placeholder="dd/mm/yyyy"
                      aria-label="Date (dd/mm/yyyy)"
                      className="kc-input min-w-0 flex-1"
                    />
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => {
                        setTime(e.target.value);
                        setDateError('');
                      }}
                      aria-label="Start time"
                      className="kc-input !w-[7.5rem] shrink-0"
                    />
                  </div>
                  {dateError && (
                    <p role="alert" className="mt-1 text-[12px] text-kiln">
                      {dateError}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Studio name
                  </label>
                  <input
                    type="text"
                    required
                    value={studioName}
                    onChange={(e) => setStudioName(e.target.value)}
                    placeholder="Hearthstone Clay Studio"
                    className="kc-input"
                  />
                </div>
              </div>

              {/* Price & Seats */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    Price per seat ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="kc-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                    {mode === 'edit' ? 'Total seats' : 'Available seats'}
                  </label>
                  <input
                    type="number"
                    min={minSeats}
                    max="100"
                    required
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    className="kc-input"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-ink">
                  Description
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="kc-input resize-y"
                />
              </div>

              <div>
                <label
                  htmlFor="included"
                  className="mb-1.5 block text-[12px] font-semibold text-ink"
                >
                  What&apos;s included (one item per line)
                </label>
                <textarea
                  id="included"
                  rows={4}
                  value={included}
                  onChange={(e) => setIncluded(e.target.value)}
                  placeholder={'All clay, glazes and tools\nKiln firing\nTea and snacks'}
                  className="kc-input resize-y"
                />
              </div>

              {/* Optional Studio Details */}
              <div className="border-t border-blush-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowMore((p) => !p)}
                  className="flex w-full items-center justify-between text-[12.5px] font-medium text-ink-body hover:text-kiln"
                >
                  <span>Location &amp; photo details (optional)</span>
                  {showMore ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {showMore && (
                  <div className="mt-4 space-y-4">
                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-ink">
                        Studio &amp; location photos (optional, up to {MAX_PHOTOS})
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        aria-label="Upload workshop photos"
                        onChange={handlePhotos}
                        disabled={photos.length >= MAX_PHOTOS}
                        className="block w-full text-[12.5px] text-ink-body file:mr-3 file:cursor-pointer file:rounded-full file:border file:border-blush-border file:bg-white file:px-4 file:py-1.5 file:text-[12px] file:font-medium file:text-kiln disabled:opacity-50"
                      />
                      <p className="mt-1 text-[11.5px] text-ink-muted">
                        {photos.length} of {MAX_PHOTOS} added. The first is the cover; the others
                        appear under Studio &amp; location photos.
                      </p>
                      {photoError && (
                        <p role="alert" className="mt-1 text-[12px] text-kiln">
                          {photoError}
                        </p>
                      )}
                      {photos.length > 0 && (
                        <ul className="mt-2 flex flex-wrap gap-2">
                          {photos.map((photo, i) => (
                            <li key={i} className="relative h-20 w-20">
                              <img
                                src={photo.url}
                                alt={`Uploaded photo ${i + 1}`}
                                className="h-full w-full rounded-lg border border-blush-border object-cover"
                              />
                              {i === 0 && (
                                <span className="absolute bottom-1 left-1 rounded bg-white/90 px-1 text-[10px] font-medium text-ink">
                                  Cover
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setPhotos((prev) => prev.filter((_, j) => j !== i));
                                  setPhotosChanged(true);
                                  setPhotoError('');
                                }}
                                aria-label={`Remove photo ${i + 1}`}
                                className="absolute right-1 top-1 rounded-full bg-white/90 p-0.5 text-ink hover:text-kiln"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-[12px] font-medium text-ink">
                        Skill level
                      </label>
                      <select
                        value={skillLevel}
                        onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                        className="kc-input"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="All Levels">All Levels</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-ink">
                          Street address
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          className="kc-input"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-ink">
                          District
                        </label>
                        <input
                          type="text"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          className="kc-input"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[12px] font-medium text-ink">
                          City
                        </label>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="kc-input"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2">
                {publishError && (
                  <p role="alert" className="mb-2 text-[12.5px] text-kiln">
                    {publishError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={publishing}
                  className="kc-btn-primary px-8 py-3 font-semibold"
                >
                  {publishing ? 'Saving…' : action}
                </button>
              </div>
            </div>
          </form>

          {/* Right Live Listing Preview — matches Design Page 4 */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-ink-muted">
              Live Listing Preview
            </p>
            <div className="mt-3 overflow-hidden rounded-2xl border border-blush-border bg-white p-5 shadow-card">
              {previewImage && (
                <div className="mb-5 overflow-hidden rounded-xl bg-blush p-4">
                  <div className="mx-auto aspect-[4/3] max-w-[300px] overflow-hidden rounded-lg">
                    <img
                      src={previewImage}
                      alt={title || 'Workshop preview'}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              )}

              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-ink-muted">
                  {dateLabel} ·{' '}
                  {(studioName || 'HEARTHSTONE CLAY STUDIO').toUpperCase()}
                </p>
                <h2 className="mt-1.5 font-sans text-[19px] font-bold tracking-tight text-ink">
                  {title || 'Untitled Workshop'}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-body">
                  {description || 'Describe what makers will create and take home.'}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-blush-border pt-4">
                  <span className="font-mono text-[11.5px] text-ink-muted">
                    {mode === 'edit' ? Math.max(0, numericSeats - source!.bookedCount) : numericSeats}{' '}
                    seats left
                  </span>
                  <span className="text-[16px] font-bold text-kiln">
                    {formatCurrency(numericPrice)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer compact />
    </div>
  );
}
