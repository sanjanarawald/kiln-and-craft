'use client';

import Link from 'next/link';
import { Calendar, Ticket } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency } from '@/lib/format';
import { Footer } from '@/components/layout/Footer';

export default function BookingsPage() {
  const { bookings, currentUser, cancelBooking } = useAppStore();

  const visibleBookings = currentUser
    ? bookings.filter(
        (b) =>
          b.attendeeEmail.toLowerCase() === currentUser.email.toLowerCase() ||
          b.userId === currentUser.id
      )
    : bookings.slice(0, 6);

  return (
    <div className="flex min-h-[calc(100svh-79px)] flex-col bg-blush/45">
      <div className="mx-auto w-full max-w-[1060px] flex-1 px-5 pb-20 pt-10 sm:px-8">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
          {currentUser ? currentUser.email : 'Sample Reservation History'}
        </p>
        <h1 className="mt-1 font-serif text-[34px] font-semibold tracking-tight text-ink">
          My bookings
        </h1>
        <p className="mt-1.5 text-[13.5px] text-ink-body">
          Keep track of your upcoming workshop reservations, ticket codes, and past
          sessions.
        </p>

        {visibleBookings.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-blush-border bg-white px-6 py-14 text-center">
            <Ticket className="mx-auto h-7 w-7 text-ink-subtle" />
            <h2 className="mt-3 font-serif text-[22px] text-ink">
              No reservations yet
            </h2>
            <p className="mt-1 text-[13px] text-ink-body">
              Explore upcoming pottery, clay, painting, and craft classes.
            </p>
            <Link href="/discover" className="kc-btn-primary mt-5">
              Browse workshops
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {visibleBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-blush-border bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] uppercase tracking-wider text-ink-muted">
                      {b.eventDateDisplay}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                        b.status === 'checked_in'
                          ? 'bg-sage-tint text-sage'
                          : b.status === 'cancelled'
                            ? 'bg-kiln-tint text-kiln'
                            : 'bg-blush text-ink-body'
                      }`}
                    >
                      {b.status.replace('_', ' ')}
                    </span>
                  </div>
                  <h2 className="mt-1 font-serif text-[21px] font-medium text-ink">
                    {b.eventTitle}
                  </h2>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] text-ink-muted">
                    <Calendar className="h-3.5 w-3.5" />
                    {b.hostStudio} · {b.seats} {b.seats === 1 ? 'seat' : 'seats'} ·{' '}
                    <span className="font-mono text-kiln">{b.ticketCode}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-serif text-[20px] font-semibold text-ink">
                    {formatCurrency(b.totalAmount)}
                  </span>
                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={() => cancelBooking(b.id)}
                      className="kc-btn-outline px-4 py-1.5 text-[12px]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer compact />
    </div>
  );
}
