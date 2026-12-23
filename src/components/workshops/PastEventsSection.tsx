'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, Check, Camera, ArrowUpRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { WorkshopEvent } from '@/lib/types';

interface PastEventsSectionProps {
  events: WorkshopEvent[];
  title?: string;
  subtitle?: string;
}

export function PastEventsSection({
  events,
  title = 'Past studio sessions',
  subtitle = 'Expired workshops preserved here so you can explore the craft and community hosted on Kiln & Craft.',
}: PastEventsSectionProps) {
  const { subscribeSeriesAlert } = useAppStore();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [notifyTarget, setNotifyTarget] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  if (events.length === 0) return null;

  const categories = ['All', ...Array.from(new Set(events.map((e) => e.category)))];
  const visible =
    selectedCategory === 'All'
      ? events
      : events.filter((e) => e.category === selectedCategory);

  function handleNotifySubmit(eventId: string, e: React.FormEvent) {
    e.preventDefault();
    const res = subscribeSeriesAlert(eventId, email);
    setFeedback((prev) => ({ ...prev, [eventId]: res.message }));
    if (res.ok) {
      setEmail('');
      setNotifyTarget(null);
    }
  }

  return (
    <section className="border-t border-blush-border bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
              Archive &amp; Highlights
            </p>
            <h2 className="mt-1.5 font-serif text-[28px] font-medium tracking-tight text-ink sm:text-[32px]">
              {title}
            </h2>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-ink-body">
              {subtitle}
            </p>
          </div>

          {categories.length > 2 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3.5 py-1 text-[12px] font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-ink text-white'
                      : 'border border-blush-border bg-white text-ink-body hover:border-ink/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((event) => {
            const photoCount =
              (event.postEventRecap?.photos.length || 0) +
              (event.postEventRecap?.photoCount || 0) +
              (event.locationPhotos.length || 0);
            const savedMsg = feedback[event.id];

            return (
              <div
                key={event.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-blush-border bg-blush/45 transition-all hover:border-kiln/30 hover:bg-blush/70"
              >
                <Link
                  href={`/events/${event.slug}`}
                  className="group relative aspect-[4/3] w-full overflow-hidden bg-blush"
                >
                  <img
                    src={event.coverImage}
                    alt={event.coverAlt}
                    className="h-full w-full object-cover saturate-[0.88] transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                    <span className="rounded-full bg-ink/80 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                      Ended
                    </span>
                    {photoCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 font-mono text-[10px] text-ink backdrop-blur-sm">
                        <Camera className="h-3 w-3 text-kiln" />
                        {photoCount}
                      </span>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-ink-muted">
                    {event.dateDisplay} · {event.category}
                  </p>
                  <Link
                    href={`/events/${event.slug}`}
                    className="mt-1.5 inline-flex items-start justify-between gap-2 font-serif text-[19px] font-medium leading-snug text-ink hover:text-kiln"
                  >
                    <span>{event.title}</span>
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-ink-subtle" />
                  </Link>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-body">
                    {event.postEventRecap?.summary || event.shortDescription}
                  </p>

                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-blush-border pt-3 text-[12px]">
                      <span className="font-mono text-[11px] text-ink-muted">
                        {event.bookedCount} makers attended
                      </span>
                      <span className="text-[11.5px] font-medium text-ink-body">
                        {event.hostStudio}
                      </span>
                    </div>

                    {savedMsg ? (
                      <p className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-sage">
                        <Check className="h-3.5 w-3.5" />
                        {savedMsg}
                      </p>
                    ) : notifyTarget === event.id ? (
                      <form
                        onSubmit={(e) => handleNotifySubmit(event.id, e)}
                        className="mt-3 flex gap-2"
                      >
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="min-w-0 flex-1 rounded-full border border-blush-border bg-white px-3 py-1.5 text-[12px] outline-none focus:border-kiln"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-kiln px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-kiln-hover"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setNotifyTarget(event.id)}
                        className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-blush-border bg-white px-3 py-1.5 text-[12px] font-medium text-kiln transition-colors hover:border-kiln/40 hover:bg-blush"
                      >
                        <Bell className="h-3 w-3" />
                        Notify me if this returns
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
