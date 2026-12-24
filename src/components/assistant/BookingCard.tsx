'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { BookingProposal } from '@/lib/assistant';
import { isFirebaseConfigured } from '@/lib/firebase';
import { useAppStore } from '@/lib/store';

interface Props {
  proposal: BookingProposal;
  onBooked: (summary: string) => void;
  onDismiss: () => void;
}

const input =
  'w-full rounded-full border border-blush-border bg-white px-4 py-2 text-[13.5px] text-ink';

// The only place the assistant's bookings are made: the user has to press the button.
export function BookingCard({ proposal, onBooked, onDismiss }: Props) {
  const { currentUser, bookEvent } = useAppStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Booking live workshops needs an account. Demo mode does not.
  const needsSignIn = isFirebaseConfigured && !currentUser;
  const attendeeName = name || currentUser?.name || '';
  const attendeeEmail = email || currentUser?.email || '';
  const seats = `${proposal.seats} ${proposal.seats === 1 ? 'seat' : 'seats'}`;

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    const result = await bookEvent({
      eventId: proposal.eventId,
      attendeeName,
      attendeeEmail,
      seats: proposal.seats,
    });
    setSaving(false);
    if (!result.ok) return setError(result.error);
    onBooked(
      `Booked ${seats} for ${proposal.title}. Your ticket code is ${result.booking.ticketCode}.`
    );
  }

  return (
    <form
      onSubmit={confirm}
      className="space-y-3 rounded-2xl border border-blush-border bg-white px-4 py-4 text-[13.5px] text-ink"
    >
      <p className="font-semibold">Confirm your booking</p>
      <p className="text-ink-body">
        {proposal.title}
        <br />
        {proposal.when}
        <br />
        {seats} · ${proposal.totalUsd}
      </p>

      {needsSignIn ? (
        <p>
          <Link href="/auth?mode=signin" target="_blank" className="underline">
            Sign in in a new tab
          </Link>{' '}
          to book. This chat stays here.
        </p>
      ) : (
        <>
          <input
            required
            value={attendeeName}
            onChange={(e) => setName(e.target.value)}
            aria-label="Your name"
            placeholder="Your name"
            className={input}
          />
          <input
            required
            type="email"
            value={attendeeEmail}
            onChange={(e) => setEmail(e.target.value)}
            aria-label="Your email"
            placeholder="Your email"
            className={input}
          />
        </>
      )}

      {error && <p role="alert">{error}</p>}

      <div className="flex gap-3">
        {!needsSignIn && (
          <button type="submit" disabled={saving} className="kc-btn-primary">
            {saving ? 'Booking…' : 'Confirm booking'}
          </button>
        )}
        <button type="button" onClick={onDismiss} disabled={saving} className="underline">
          Not now
        </button>
      </div>
    </form>
  );
}
