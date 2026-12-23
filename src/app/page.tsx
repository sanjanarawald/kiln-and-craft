'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { WorkshopCard } from '@/components/workshops/WorkshopCard';
import { PastEventsSection } from '@/components/workshops/PastEventsSection';
import { Footer } from '@/components/layout/Footer';
import { BrowseByCraft, Faq, FeaturedStudio, HowItWorks } from '@/components/home/HomeSections';

export default function HomePage() {
  const { events } = useAppStore();

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.status === 'published' || e.status === 'sold_out')
        .sort(
          (a, b) =>
            new Date(a.startAtIso).getTime() - new Date(b.startAtIso).getTime()
        ),
    [events]
  );

  const pastEvents = useMemo(
    () =>
      events.filter((e) => e.status === 'expired' && e.showInPastShowcase),
    [events]
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Split Hero — matches Design Page 1 */}
      {/* Fills the first screen below the 78px header. */}
      <section className="flex min-h-[calc(100svh-78px)] items-center overflow-hidden bg-white">
        <div className="mx-auto grid w-full max-w-[1240px] grid-cols-1 items-center gap-10 px-5 py-14 sm:px-12 md:grid-cols-12 md:translate-x-4 md:pb-28">
          <div className="md:col-span-7">
            <h1 className="font-serif text-[34px] font-normal leading-[1.18] tracking-[-0.015em] text-ink sm:text-[43px] md:text-[34px] lg:text-[47px] xl:text-[52px]">
              Discover <strong className="font-bold">hands-on</strong>
              <br />
              <strong className="font-bold">workshops</strong> for makers
              <br />
              with{' '}
              <span className="relative inline-block font-bold">
                Kiln <span className="italic font-semibold">&amp;</span> Craft
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1.5 left-0 right-0 h-[5px] bg-sage"
                />
              </span>
            </h1>
          </div>

          <div className="flex justify-center md:col-span-5 md:justify-end">
            <div className="relative aspect-square w-full max-w-[470px] overflow-hidden rounded-full bg-white">
              <img
                src="/images/hero-craft.jpg"
                alt="Overhead watercolor ceramic tray with pottery vase, wooden paint palette, brushes, and botanical clay stamps"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
        </div>
      </section>

      <BrowseByCraft upcoming={upcomingEvents} />

      {/* Upcoming Studio Sessions — matches Design Page 1 blush section */}
      <section className="border-t border-blush-border/60 bg-blush">
        <div className="mx-auto max-w-[1060px] px-5 py-14 sm:px-8 sm:py-16">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-serif text-[26px] font-semibold tracking-tight text-ink sm:text-[30px]">
                Upcoming studio sessions
              </h2>
              <p className="mt-1 text-[13px] text-ink-body">
                Small-group classes hosted by independent ceramicists, painters, and
                printmakers.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-4">
            {upcomingEvents.slice(0, 4).map((event) => (
              <WorkshopCard key={event.id} event={event} />
            ))}
            {upcomingEvents.length === 0 && (
              <p className="rounded-2xl border border-blush-border bg-white px-6 py-10 text-center text-[13px] text-ink-body">
                New dates are on the way. Check back soon.
              </p>
            )}
          </div>

          <div className="mt-7 text-center">
            <Link
              href="/discover"
              className="inline-flex items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.06em] text-kiln hover:underline"
            >
              View all upcoming workshops
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <HowItWorks />
      <FeaturedStudio upcoming={upcomingEvents} />

      {/* Bottom Expired / Past Events Showcase */}
      <PastEventsSection events={pastEvents} />

      <Faq />
      <Footer />
    </div>
  );
}
