'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  CheckCircle2,
  Minus,
  Plus,
  Bell,
  Check,
  Star,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { fetchPhotos, fetchRecapPhotos } from '@/lib/cloud';
import { formatCurrency } from '@/lib/format';
import { getCategories, getSeatsLeft } from '@/lib/search';
import { NO_PHOTO } from '@/lib/images';
import { Footer } from '@/components/layout/Footer';
import { SaveButton } from '@/components/workshops/SaveButton';
import type { Booking, EventMedia } from '@/lib/types';

export default function EventDetailPage() {
  const params = useParams<{ slug: string }>();
  const { events, currentUser, bookEvent, subscribeSeriesAlert, hydrated } = useAppStore();

  const event = useMemo(
    () => events.find((e) => e.slug === params.slug || e.id === params.slug),
    [events, params.slug]
  );

  const [seats, setSeats] = useState(1);
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [lightboxMedia, setLightboxMedia] = useState<EventMedia | null>(null);

  const [uploaded, setUploaded] = useState<EventMedia[]>([]);
  const photoSetId = event?.photoSetId;
  useEffect(() => {
    setUploaded([]);
    if (photoSetId) fetchPhotos(photoSetId).then(setUploaded).catch(console.error);
  }, [photoSetId]);

  // Recap photos uploaded for this run and for earlier ones.
  const [recaps, setRecaps] = useState<Record<string, EventMedia[]>>({});
  const recapKey = event
    ? [
        ...(event.postEventRecap?.photoCount ? [event.id] : []),
        ...event.previousEditions.flatMap((ed) => (ed.recapSetId ? [ed.recapSetId] : [])),
      ].join(',')
    : '';
  const recapVersion = event?.postEventRecap?.publishedAt;
  useEffect(() => {
    if (!recapKey) return;
    recapKey.split(',').forEach((id) =>
      fetchRecapPhotos(id)
        .then((photos) => setRecaps((prev) => ({ ...prev, [id]: photos })))
        .catch(console.error)
    );
  }, [recapKey, recapVersion]);

  // Visitors who came from the Admin Panel go back there.
  const [fromHost, setFromHost] = useState(false);
  useEffect(() => {
    setFromHost(new URLSearchParams(window.location.search).get('from') === 'admin');
  }, []);
  const backHref = fromHost ? '/admin?tab=events' : '/discover';
  const backLabel = fromHost ? 'Back to Admin Panel' : 'Back to Discover';

  // Sign-in can finish after the page has loaded.
  useEffect(() => {
    if (!currentUser) return;
    setFullName((v) => v || currentUser.name);
    setEmail((v) => v || currentUser.email);
  }, [currentUser]);

  if (!event && !hydrated) {
    return <div className="min-h-screen bg-white p-24 text-center text-ink-muted">Loading…</div>;
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-white">
        <div className="mx-auto max-w-[1060px] px-5 py-24 text-center sm:px-8">
          <h1 className="font-serif text-[32px] text-ink">Workshop not found</h1>
          <p className="mt-2 text-[14px] text-ink-body">
            This session may have been removed or moved.
          </p>
          <Link href={backHref} className="kc-btn-primary mt-6">
            {backLabel}
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const seatsLeft = getSeatsLeft(event);
  const isExpired = event.status === 'expired';
  const totalPrice = event.price * seats;
  const categories = getCategories(event);
  const otherTags = event.tags.filter((t) => !categories.includes(t));
  const cover = uploaded[0]?.url ?? (event.coverImage === NO_PHOTO ? null : event.coverImage);
  // Only the photos beyond the cover belong in the studio section.
  const extraPhotos = [
    ...uploaded.slice(1),
    ...event.locationPhotos,
    ...(event.galleryImages ?? []),
  ].filter(
    (p) =>
      p.url !== event.coverImage &&
      !(event.id.startsWith('evt-') && p.url === '/images/studio-hearthstone.svg')
  );
  const recapPhotos = [...(recaps[event.id] ?? []), ...(event.postEventRecap?.photos ?? [])];

  async function handleReserve(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    const res = await bookEvent({
      eventId: event.id,
      attendeeName: fullName,
      attendeeEmail: email,
      seats,
    });

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setConfirmedBooking(res.booking);
  }

  function handleNotify(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    const res = subscribeSeriesAlert(event.id, email);
    setAlertMessage(res.message);
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-[1060px] px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
        {/* Back link — matches Design Page 3 */}
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-body transition-colors hover:text-kiln"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </Link>

        {/* Two-column Detail Layout — matches Design Page 3 */}
        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Main Content */}
          <div className="lg:col-span-7">
            {/* Soft Blush Framed Hero Photo */}
            {cover && (
              <div className="mb-7 overflow-hidden rounded-2xl border border-blush-border bg-blush p-6 sm:p-10">
                <div className="mx-auto aspect-[4/3] max-w-[460px] overflow-hidden rounded-xl bg-white/40">
                  <img src={cover} alt={event.coverAlt} className="h-full w-full object-cover" />
                </div>
              </div>
            )}

            {/* Eyebrow & Title */}
            <div>
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-ink-muted">
                {event.dateDisplay.split('·')[0]?.trim()} · {event.timeRangeDisplay} ·{' '}
                {event.hostStudio.toUpperCase()}
              </p>

              <h1 className="mt-2 font-serif text-[34px] font-semibold leading-tight tracking-tight text-ink sm:text-[40px]">
                {event.title}
              </h1>

              <div className="mt-3">
                <SaveButton eventId={event.id} withLabel />
              </div>

              {/* Criteria Badges */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {categories.map((name) => (
                  <span
                    key={name}
                    className="rounded-full bg-kiln px-3 py-0.5 text-[11px] font-medium text-white"
                  >
                    {name}
                  </span>
                ))}
                {otherTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-blush-border bg-blush px-3 py-0.5 text-[11px] font-medium text-ink-body"
                  >
                    {tag}
                  </span>
                ))}
                {isExpired && (
                  <span className="rounded-full bg-ink px-3 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                    Past Event
                  </span>
                )}
              </div>

              <p className="mt-5 text-[14.5px] leading-[1.7] text-ink-body">
                {event.description}
              </p>
            </div>

            {/* What's Included */}
            <div hidden={event.includedItems.length === 0} className="mt-9 border-t border-blush-border pt-7">
              <h2 className="font-sans text-[15px] font-semibold text-ink">
                What&apos;s included
              </h2>
              <ul className="mt-4 space-y-2.5">
                {event.includedItems.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-ink-body"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Studio / Location Photos (per user description) */}
            <div className="mt-9 border-t border-blush-border pt-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-sans text-[15px] font-semibold text-ink">
                  {extraPhotos.length > 0 ? <>Studio &amp; location photos</> : 'Location'}
                </h2>
                <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
                  {event.location.district}, {event.location.city}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-ink-body">
                {event.location.venueName} — {event.location.address}
                {event.location.directionsNote ? `. ${event.location.directionsNote}` : ''}
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {extraPhotos.map((photo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxMedia(photo)}
                    className="group overflow-hidden rounded-xl border border-blush-border bg-blush text-left transition-all hover:border-kiln/40"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={photo.url}
                        alt={photo.alt}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    {photo.caption && (
                      <p className="px-3 py-2 text-[11.5px] text-ink-body">
                        {photo.caption}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Previous Editions (if exists) — per user description */}
            {event.previousEditions.length > 0 && (
              <div className="mt-9 border-t border-blush-border pt-7">
                <div className="flex items-center justify-between">
                  <h2 className="font-sans text-[15px] font-semibold text-ink">
                    Previous editions of this workshop
                  </h2>
                  <span className="rounded-full bg-sage-tint px-2.5 py-0.5 font-mono text-[10px] text-sage">
                    {event.previousEditions.length} past{' '}
                    {event.previousEditions.length === 1 ? 'run' : 'runs'}
                  </span>
                </div>

                <div className="mt-4 space-y-5">
                  {event.previousEditions.map((ed) => (
                    <div
                      key={ed.id}
                      className="rounded-2xl border border-blush-border bg-blush/50 p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-serif text-[17px] font-medium text-ink">
                            {ed.editionLabel}
                          </p>
                          <p className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
                            {ed.dateLabel} · {ed.attendeeCount} makers attended
                          </p>
                        </div>
                        <span hidden={!ed.ratingAvg} className="inline-flex items-center gap-1 rounded-full border border-blush-border bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-ink">
                          <Star className="h-3 w-3 fill-kiln text-kiln" />
                          {ed.ratingAvg.toFixed(1)}
                        </span>
                      </div>
                      <p className="mt-2.5 text-[13px] leading-relaxed text-ink-body">
                        {ed.notes}
                      </p>
                      <div className="mt-3 grid grid-cols-2 gap-3">
                        {(ed.recapSetId && recaps[ed.recapSetId]?.length
                          ? recaps[ed.recapSetId]
                          : ed.photos
                        ).map((photo, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setLightboxMedia(photo)}
                            className="group overflow-hidden rounded-xl border border-blush-border bg-white"
                          >
                            <div className="aspect-[4/3] overflow-hidden">
                              <img
                                src={photo.url}
                                alt={photo.alt}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Post-event recap for expired events */}
            {event.postEventRecap && (
              <div className="mt-9 border-t border-blush-border pt-7">
                <h2 className="font-sans text-[15px] font-semibold text-ink">
                  Photos &amp; recap from this session
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-ink-body">
                  {event.postEventRecap.summary}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {recapPhotos.map((photo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxMedia(photo)}
                      className="overflow-hidden rounded-xl border border-blush-border bg-blush text-left"
                    >
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={photo.url}
                          alt={photo.alt}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      {photo.caption && (
                        <p className="px-3 py-2 text-[11.5px] text-ink-body">
                          {photo.caption}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Hosted By Card — matches Design Page 3 */}
            <div className="mt-9 border-t border-blush-border pt-7">
              <h2 className="font-sans text-[15px] font-semibold text-ink">
                Hosted by
              </h2>
              <div className="mt-4 flex items-center gap-4 rounded-2xl border border-blush-border bg-blush p-4 sm:p-5">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-white bg-white shadow-sm">
                  <img
                    src={event.hostAvatarUrl}
                    alt={event.hostName}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-ink">
                    {event.hostName} · {event.hostStudio}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-body">
                    {event.hostBio}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sticky Booking Card — matches Design Page 3 */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl border border-blush-border bg-blush p-6">
              {/* Price + seats left */}
              <div className="flex items-baseline justify-between gap-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-serif text-[28px] font-semibold text-ink">
                    {formatCurrency(event.price, event.currency)}
                  </span>
                  <span className="text-[13px] text-ink-muted">per seat</span>
                </div>
                <span className="font-mono text-[11.5px] font-medium text-kiln">
                  {isExpired
                    ? 'Event ended'
                    : seatsLeft === 0
                      ? 'Sold out'
                      : `${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} left`}
                </span>
              </div>

              {/* Date & Location rows */}
              <div className="mt-5 space-y-2.5 text-[13px] text-ink-body">
                <div className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 shrink-0 text-ink-muted" />
                  <span>{event.fullDateDisplay}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-ink-muted" />
                  <span>
                    {event.location.address} · {event.location.district}
                  </span>
                </div>
              </div>

              {isExpired ? (
                <form onSubmit={handleNotify} className="mt-6 space-y-3 border-t border-blush-border pt-5">
                  <p className="text-[13px] leading-relaxed text-ink-body">
                    This workshop has concluded, but we&apos;ll notify you if{' '}
                    <span className="font-medium text-ink">{event.hostStudio}</span> opens
                    another date.
                  </p>
                  {alertMessage ? (
                    <div className="flex items-center gap-2 rounded-xl border border-sage/25 bg-sage-tint px-3.5 py-2.5 text-[13px] font-medium text-sage">
                      <Check className="h-4 w-4 shrink-0" />
                      <span>{alertMessage}</span>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="mb-1.5 block text-[12px] font-medium text-ink">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="elena@example.com"
                          className="kc-input"
                        />
                      </div>
                      <button type="submit" className="kc-btn-primary w-full gap-2">
                        <Bell className="h-4 w-4" />
                        Notify me when this returns
                      </button>
                    </>
                  )}
                </form>
              ) : confirmedBooking ? (
                <div className="mt-6 rounded-xl border border-sage/30 bg-white p-5">
                  <div className="flex items-center gap-2 text-sage">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-serif text-[19px] font-semibold">
                      Seat reserved!
                    </span>
                  </div>
                  <p className="mt-1.5 text-[13px] text-ink-body">
                    Confirmation sent to{' '}
                    <span className="font-medium text-ink">
                      {confirmedBooking.attendeeEmail}
                    </span>
                    .
                  </p>
                  <div className="mt-4 space-y-1.5 rounded-lg bg-blush p-3.5 font-mono text-[11.5px] text-ink">
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Ticket Code</span>
                      <span className="font-semibold text-kiln">
                        {confirmedBooking.ticketCode}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Seats</span>
                      <span>{confirmedBooking.seats}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-muted">Total Paid</span>
                      <span>{formatCurrency(confirmedBooking.totalAmount)}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link href="/bookings" className="kc-btn-primary w-full text-center">
                      View My Bookings
                    </Link>
                    <button
                      type="button"
                      onClick={() => setConfirmedBooking(null)}
                      className="text-[12px] font-medium text-ink-muted hover:text-kiln"
                    >
                      Book another seat
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleReserve} className="mt-6 space-y-4">
                  {/* Seats Stepper */}
                  <div className="flex items-center justify-between rounded-xl border border-blush-border bg-white px-4 py-2.5">
                    <span className="text-[13px] font-semibold text-ink">Seats</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSeats((s) => Math.max(1, s - 1))}
                        disabled={seats <= 1}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-blush-border text-ink-body transition-colors hover:border-kiln hover:text-kiln disabled:opacity-35"
                        aria-label="Decrease seats"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-4 text-center font-mono text-[13px] font-semibold text-ink">
                        {seats}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSeats((s) => Math.min(Math.max(1, seatsLeft), s + 1))}
                        disabled={seats >= seatsLeft || seatsLeft === 0}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-blush-border text-ink-body transition-colors hover:border-kiln hover:text-kiln disabled:opacity-35"
                        aria-label="Increase seats"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="attendee-name"
                      className="mb-1.5 block text-[12px] font-semibold text-ink"
                    >
                      Full name
                    </label>
                    <input
                      id="attendee-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Elena Vance"
                      className="kc-input"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="attendee-email"
                      className="mb-1.5 block text-[12px] font-semibold text-ink"
                    >
                      Email
                    </label>
                    <input
                      id="attendee-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="elena@example.com"
                      className="kc-input"
                    />
                  </div>

                  {error && (
                    <p className="rounded-lg border border-kiln/25 bg-kiln-tint px-3 py-2 text-[12.5px] text-kiln">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={seatsLeft === 0}
                    className="kc-btn-primary w-full py-3.5 text-[13.5px] font-semibold"
                  >
                    {seatsLeft === 0
                      ? 'Sold out'
                      : `Reserve ${seats} ${seats === 1 ? 'seat' : 'seats'} · ${formatCurrency(
                          totalPrice,
                          event.currency
                        )}`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox Modal for Location & Past Edition Photos */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4 backdrop-blur-sm"
          onClick={() => setLightboxMedia(null)}
        >
          <div
            className="relative max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              aria-label="Close photo"
              className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-ink hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxMedia.url}
              alt={lightboxMedia.alt}
              className="max-h-[75vh] w-full object-contain bg-blush"
            />
            {lightboxMedia.caption && (
              <p className="px-5 py-3 text-[13px] text-ink-body">
                {lightboxMedia.caption}
              </p>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
