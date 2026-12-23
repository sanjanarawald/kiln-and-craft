'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { WorkshopCard } from '@/components/workshops/WorkshopCard';
import { Footer } from '@/components/layout/Footer';

export default function SavedPage() {
  const { events, currentUser, savedIds, accessReady } = useAppStore();
  const saved = events.filter((e) => savedIds.includes(e.id));

  return (
    <div className="flex min-h-[calc(100svh-79px)] flex-col bg-blush/45">
      <div className="mx-auto w-full max-w-[1060px] flex-1 px-5 pb-20 pt-10 sm:px-8">
        <h1 className="font-serif text-[34px] font-semibold tracking-tight text-ink">
          Saved workshops
        </h1>
        <p className="mt-1.5 text-[13.5px] text-ink-body">
          Tap the heart on any workshop to keep it here.
        </p>

        {!accessReady ? (
          <p className="mt-8 text-[13px] text-ink-muted">Loading…</p>
        ) : saved.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-blush-border bg-white px-6 py-14 text-center">
            <Heart className="mx-auto h-7 w-7 text-ink-subtle" />
            <h2 className="mt-3 font-serif text-[22px] text-ink">
              {currentUser ? 'Nothing saved yet' : 'Sign in to save workshops'}
            </h2>
            <p className="mt-1 text-[13px] text-ink-body">
              {currentUser
                ? 'Find a class you like and save it for later.'
                : 'Your saved list is kept with your account.'}
            </p>
            <Link href={currentUser ? '/discover' : '/auth'} className="kc-btn-primary mt-5">
              {currentUser ? 'Browse workshops' : 'Sign in'}
            </Link>
          </div>
        ) : (
          <div className="mt-8 flex flex-col gap-4">
            {saved.map((event) => (
              <WorkshopCard key={event.id} event={event} showStudioInEyebrow />
            ))}
          </div>
        )}
      </div>

      <Footer compact />
    </div>
  );
}
