'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  Coffee,
  Hammer,
  Hand,
  MapPin,
  Palette,
  Scissors,
  Search,
  Sparkles,
  Stamp,
  Ticket,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { getCategories } from '@/lib/search';
import type { WorkshopEvent } from '@/lib/types';

const CRAFT_ICONS: Record<string, typeof Palette> = {
  Pottery: Coffee,
  Clay: Hand,
  Painting: Palette,
  Printmaking: Stamp,
  Textiles: Scissors,
  Woodcraft: Hammer,
};

const heading = 'font-serif text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]';

export function BrowseByCraft({ upcoming }: { upcoming: WorkshopEvent[] }) {
  const { categories } = useAppStore();

  return (
    <section className="border-t border-blush-border/60 bg-white">
      <div className="mx-auto max-w-[1060px] px-5 py-14 sm:px-8 sm:py-16">
        <h2 className={heading}>Browse by craft</h2>
        <p className="mt-1 text-[13px] text-ink-body">Pick a material and see what is coming up.</p>
        <div className="mt-7 grid grid-cols-2 gap-4 md:grid-cols-3">
          {categories
            .filter((c) => c.active)
            .map((category) => {
              const Icon = CRAFT_ICONS[category.name] ?? Sparkles;
              const count = upcoming.filter((e) => getCategories(e).includes(category.name)).length;
              return (
                <Link
                  key={category.id}
                  href={`/discover?category=${encodeURIComponent(category.name)}`}
                  className="group rounded-2xl border border-blush-border bg-blush/45 p-5 transition-all hover:-translate-y-0.5 hover:border-kiln/30 hover:shadow-card-hover"
                >
                  <Icon className="h-5 w-5 text-kiln" />
                  <h3 className="mt-3 font-serif text-[19px] font-medium text-ink group-hover:text-kiln">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink-body">
                    {category.description}
                  </p>
                  <p className="mt-3 font-mono text-[11px] text-ink-muted">
                    {count > 0 ? `${count} upcoming` : 'New dates soon'}
                  </p>
                </Link>
              );
            })}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: Search, title: 'Find a workshop', text: 'Search by craft, studio, price or city.' },
  { icon: CalendarCheck, title: 'Reserve your seat', text: 'Choose how many seats you need. Places are limited.' },
  { icon: Ticket, title: 'Bring your ticket code', text: 'It is kept under My Bookings, ready on the day.' },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-t border-blush-border/60 bg-blush">
      <div className="mx-auto max-w-[1060px] px-5 py-14 sm:px-8 sm:py-16">
        <h2 className={heading}>How booking works</h2>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-blush-border bg-white p-6">
              <div className="flex items-center justify-between">
                <step.icon className="h-5 w-5 text-kiln" />
                <span className="font-mono text-[11px] text-ink-muted">0{i + 1}</span>
              </div>
              <h3 className="mt-4 font-serif text-[19px] font-medium text-ink">{step.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-body">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// The studio with the most workshops coming up.
export function FeaturedStudio({ upcoming }: { upcoming: WorkshopEvent[] }) {
  const studios = new Map<string, WorkshopEvent[]>();
  upcoming.forEach((e) => studios.set(e.hostStudio, [...(studios.get(e.hostStudio) ?? []), e]));
  const top = Array.from(studios.entries()).sort((a, b) => b[1].length - a[1].length)[0];
  if (!top) return null;
  const [studio, workshops] = top;
  const first = workshops[0];

  return (
    <section className="border-t border-blush-border/60 bg-white">
      <div className="mx-auto grid max-w-[1060px] items-center gap-8 px-5 py-14 sm:px-8 sm:py-16 md:grid-cols-2">
        <img
          src={first.coverImage}
          alt={first.coverAlt}
          className="aspect-[4/3] w-full rounded-2xl border border-blush-border bg-blush object-cover"
        />
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">
            Featured studio
          </p>
          <h2 className={`mt-1.5 ${heading}`}>{studio}</h2>
          <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-ink-body">
            <MapPin className="h-3.5 w-3.5 text-kiln" />
            {[first.location.district, first.location.city].filter(Boolean).join(', ')}
          </p>
          <ul className="mt-5 divide-y divide-blush-border/70 border-y border-blush-border/70">
            {workshops.slice(0, 3).map((e) => (
              <li key={e.id}>
                <Link
                  href={`/events/${e.slug}`}
                  className="flex items-center justify-between gap-4 py-3 text-[13.5px] text-ink hover:text-kiln"
                >
                  <span className="font-medium">{e.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">{e.dateDisplay}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/discover" className="kc-btn-outline mt-5 gap-1.5">
            See all workshops
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

const QUESTIONS = [
  {
    q: 'Do I need any experience?',
    a: 'Each workshop shows its skill level. Those marked Beginner or All Levels welcome first-timers.',
  },
  {
    q: 'What should I bring?',
    a: 'Each workshop page lists what is included. Wear clothes you do not mind getting marked.',
  },
  {
    q: 'Do I pay online?',
    a: 'Online payment is not available yet. Reserving holds your seat and gives you a ticket code.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. Open My Bookings and choose Cancel, and the seat is released for someone else.',
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section className="border-t border-blush-border/60 bg-blush">
      <div className="mx-auto max-w-[760px] px-5 py-14 sm:px-8 sm:py-16">
        <h2 className={`text-center ${heading}`}>Good to know</h2>
        <div className="mt-7 divide-y divide-blush-border rounded-2xl border border-blush-border bg-white">
          {QUESTIONS.map((item, i) => (
            <div key={item.q}>
              <button
                type="button"
                onClick={() => setOpen(open === i ? null : i)}
                aria-expanded={open === i}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[14px] font-medium text-ink hover:text-kiln"
              >
                {item.q}
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`}
                />
              </button>
              {open === i && (
                <p className="px-5 pb-4 text-[13px] leading-relaxed text-ink-body">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
