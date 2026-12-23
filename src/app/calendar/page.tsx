'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { dayKey, monthCells } from '@/lib/calendar';
import { WorkshopCard } from '@/components/workshops/WorkshopCard';
import { Footer } from '@/components/layout/Footer';
import type { WorkshopEvent } from '@/lib/types';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const firstOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const monthName = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

export default function CalendarPage() {
  const { events, hydrated } = useAppStore();
  const [chosenMonth, setChosenMonth] = useState<Date | null>(null);
  const [day, setDay] = useState<string | null>(null);

  const listed = useMemo(
    () =>
      events
        .filter((e) => ['published', 'sold_out', 'expired'].includes(e.status))
        .sort((a, b) => new Date(a.startAtIso).getTime() - new Date(b.startAtIso).getTime()),
    [events]
  );

  const byDay = useMemo(() => {
    const map = new Map<string, WorkshopEvent[]>();
    listed.forEach((e) => {
      const key = dayKey(new Date(e.startAtIso));
      map.set(key, [...(map.get(key) ?? []), e]);
    });
    return map;
  }, [listed]);

  // Open on the month of the next workshop, or this month if none is coming.
  const today = new Date();
  const next = listed.find((e) => new Date(e.startAtIso) >= today);
  const month = chosenMonth ?? firstOfMonth(next ? new Date(next.startAtIso) : today);

  const inMonth = listed.filter(
    (e) => firstOfMonth(new Date(e.startAtIso)).getTime() === month.getTime()
  );
  const shown = day ? (byDay.get(day) ?? []) : inMonth;

  // Somewhere to jump to when the month on screen is empty.
  const nearest =
    listed.find((e) => new Date(e.startAtIso) > month) ??
    [...listed].reverse().find((e) => new Date(e.startAtIso) < month);

  function show(date: Date) {
    setChosenMonth(firstOfMonth(date));
    setDay(null);
  }

  const arrowClass =
    'rounded-full border border-blush-border bg-white p-2 text-ink-body transition-colors hover:border-kiln/40 hover:text-kiln';

  return (
    <div className="min-h-screen bg-blush/45">
      <div className="mx-auto max-w-[1060px] px-5 pb-20 pt-10 sm:px-8">
        <h1 className="font-serif text-[34px] font-semibold tracking-tight text-ink">
          Workshop calendar
        </h1>
        <p className="mt-1.5 text-[13.5px] text-ink-body">
          See what is on and pick a day that suits you.
        </p>

        <div className="mt-8 rounded-2xl border border-blush-border bg-white p-3 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => show(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className={arrowClass}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 aria-live="polite" className="font-serif text-[22px] font-medium text-ink">
              {monthName(month)}
            </h2>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => show(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className={arrowClass}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center font-mono text-[10px] uppercase tracking-wider text-ink-muted">
            {WEEKDAYS.map((name) => (
              <div key={name}>{name}</div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {monthCells(month.getFullYear(), month.getMonth()).map((date, i) => {
              if (!date) return <div key={`blank-${i}`} />;
              const key = dayKey(date);
              const items = byDay.get(key) ?? [];
              const selected = day === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={items.length === 0}
                  onClick={() => setDay(selected ? null : key)}
                  aria-pressed={selected}
                  aria-label={`${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}, ${items.length} workshops`}
                  className={`flex min-h-[52px] min-w-0 flex-col items-start gap-1 rounded-lg border p-1.5 text-left transition-colors sm:min-h-[88px] ${
                    selected
                      ? 'border-kiln bg-blush'
                      : items.length
                        ? 'border-blush-border bg-blush/45 hover:border-kiln/40'
                        : 'border-blush-border/50'
                  }`}
                >
                  <span
                    className={`text-[12px] ${
                      key === dayKey(today)
                        ? 'rounded-full bg-kiln px-1.5 font-medium text-white'
                        : items.length
                          ? 'font-medium text-ink'
                          : 'text-ink-subtle'
                    }`}
                  >
                    {date.getDate()}
                  </span>
                  {/* Small screens show a dot, wider ones the titles. */}
                  {items.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-kiln sm:hidden" />}
                  {items.slice(0, 2).map((e) => (
                    <span
                      key={e.id}
                      className={`hidden w-full truncate text-[11px] sm:block ${
                        e.status === 'expired' ? 'text-ink-subtle' : 'text-kiln'
                      }`}
                    >
                      {e.title}
                    </span>
                  ))}
                  {items.length > 2 && (
                    <span className="hidden text-[10px] text-ink-muted sm:block">
                      +{items.length - 2} more
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] text-ink-muted">
            {shown.length} {shown.length === 1 ? 'workshop' : 'workshops'}
            {day ? ' on this day' : ' this month'}
          </p>
          {day && (
            <button
              type="button"
              onClick={() => setDay(null)}
              className="text-[12px] font-medium text-kiln hover:underline"
            >
              Show the whole month
            </button>
          )}
        </div>

        {!hydrated ? (
          <p className="mt-4 text-[13px] text-ink-muted">Loading…</p>
        ) : shown.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-blush-border bg-white px-6 py-10 text-center">
            <p className="text-[13px] text-ink-body">No workshops in {monthName(month)}.</p>
            {nearest && (
              <button
                type="button"
                onClick={() => show(new Date(nearest.startAtIso))}
                className="kc-btn-outline mt-4"
              >
                Go to {monthName(new Date(nearest.startAtIso))}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            {shown.map((event) => (
              <WorkshopCard key={event.id} event={event} showStudioInEyebrow />
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
