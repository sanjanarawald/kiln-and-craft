import Link from 'next/link';
import { formatCurrency } from '@/lib/format';
import { getSeatsLeft } from '@/lib/search';
import { SaveButton } from '@/components/workshops/SaveButton';
import type { WorkshopEvent } from '@/lib/types';

interface WorkshopCardProps {
  event: WorkshopEvent;
  showStudioInEyebrow?: boolean;
  variant?: 'upcoming' | 'past';
}

export function WorkshopCard({
  event,
  showStudioInEyebrow = false,
  variant = 'upcoming',
}: WorkshopCardProps) {
  const seatsLeft = getSeatsLeft(event);
  const isPast = variant === 'past' || event.status === 'expired';
  const eyebrow = showStudioInEyebrow
    ? `${event.dateDisplay} · ${event.hostStudio.toUpperCase()}`
    : event.dateDisplay;

  return (
    <div
      className={`group relative flex flex-col gap-4 rounded-2xl border border-blush-border bg-white p-4 transition-all duration-200 hover:border-kiln/30 hover:shadow-card-hover sm:flex-row sm:items-center sm:gap-6 sm:p-5 ${
        isPast ? 'opacity-95' : ''
      }`}
    >
      {/* Left Thumbnail */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-blush sm:w-[148px]">
        <img
          src={event.coverImage}
          alt={event.coverAlt}
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
            isPast ? 'saturate-[0.85]' : ''
          }`}
        />
        {isPast && (
          <span className="absolute left-2 top-2 rounded-full bg-ink/80 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white">
            Past
          </span>
        )}
      </div>

      {/* Middle Content */}
      <div className="min-w-0 flex-1">
        <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-muted">
          {eyebrow}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <h3 className="font-sans text-[16.5px] font-semibold tracking-tight text-ink transition-colors group-hover:text-kiln">
            <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          {isPast ? (
            <span className="rounded-full border border-blush-border bg-blush px-2 py-0.5 text-[10px] font-medium text-ink-muted">
              {event.category}
            </span>
          ) : (
            event.previousEditions.length > 0 && (
              <span className="rounded-full border border-sage/20 bg-sage-tint px-2 py-0.5 text-[10px] font-medium text-sage">
                Returning series
              </span>
            )
          )}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-body">
          {event.shortDescription}
        </p>
      </div>

      {/* Right Price & Seats */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-blush-border/60 pt-3 sm:flex-col sm:items-end sm:justify-center sm:border-t-0 sm:pt-0 sm:text-right">
        <span className={`text-[15.5px] font-semibold ${isPast ? 'text-ink-muted' : 'text-kiln'}`}>
          {formatCurrency(event.price, event.currency)}
        </span>
        <span className="font-mono text-[11px] text-ink-muted whitespace-nowrap sm:mt-0.5">
          {isPast
            ? `${event.bookedCount} attended`
            : seatsLeft === 0
              ? 'Sold out'
              : `${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} left`}
        </span>
        <SaveButton eventId={event.id} />
      </div>
    </div>
  );
}
