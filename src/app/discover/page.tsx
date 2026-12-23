'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { filterAndSearchEvents } from '@/lib/search';
import { WorkshopCard } from '@/components/workshops/WorkshopCard';
import { PastEventsSection } from '@/components/workshops/PastEventsSection';
import { Footer } from '@/components/layout/Footer';

function DiscoverContent() {
  const { events, categories } = useAppStore();
  const linked = useSearchParams().get('category') ?? 'All';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(linked);
  // Craft links elsewhere on the site open this page already filtered.
  useEffect(() => setCategory(linked), [linked]);
  const [skillLevel, setSkillLevel] = useState('All');
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [city, setCity] = useState('All');
  const [sortBy, setSortBy] = useState<'soonest' | 'price_asc' | 'price_desc' | 'popular'>(
    'soonest'
  );
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeCategoryNames = useMemo(
    () => ['All', ...categories.filter((c) => c.active).map((c) => c.name)],
    [categories]
  );

  const availableCities = useMemo(
    () => ['All', ...Array.from(new Set(events.map((e) => e.location.city)))],
    [events]
  );

  const filteredUpcoming = useMemo(
    () =>
      filterAndSearchEvents(events, {
        query,
        category,
        skillLevel,
        maxPrice,
        city,
        includePast: false,
        sortBy,
      }),
    [events, query, category, skillLevel, maxPrice, city, sortBy]
  );

  const pastEvents = useMemo(
    () => events.filter((e) => e.status === 'expired' && e.showInPastShowcase),
    [events]
  );

  const hasExtraFilters =
    skillLevel !== 'All' || maxPrice !== null || city !== 'All' || sortBy !== 'soonest';

  function clearFilters() {
    setQuery('');
    setCategory('All');
    setSkillLevel('All');
    setMaxPrice(null);
    setCity('All');
    setSortBy('soonest');
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Top Search & Filter Header — matches Design Page 2 */}
      <section className="bg-white">
        <div className="mx-auto max-w-[1060px] px-5 pb-8 pt-10 sm:px-8 sm:pt-12">
          <h1 className="font-serif text-[34px] font-semibold tracking-tight text-ink sm:text-[40px]">
            Discover hands on workshops
          </h1>
          <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-ink-body">
            Browse upcoming pottery, watercolor, printmaking, and textile sessions hosted by
            local studios.
          </p>

          {/* Normal Keyword Search Input */}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-[520px]">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search workshops, crafts, or studios..."
                className="w-full rounded-full border border-blush-border bg-white py-2.5 pl-10 pr-10 text-[13.5px] text-ink placeholder:text-ink-subtle outline-none transition-colors focus:border-kiln focus:ring-2 focus:ring-kiln/10"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-ink-subtle hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 self-start rounded-full border px-4 py-2 text-[12.5px] font-medium transition-colors sm:self-auto ${
                filtersOpen || hasExtraFilters
                  ? 'border-kiln/40 bg-blush text-kiln'
                  : 'border-blush-border bg-white text-ink-body hover:border-kiln/40'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {hasExtraFilters && (
                <span className="ml-0.5 h-1.5 w-1.5 rounded-full bg-kiln" />
              )}
            </button>
          </div>

          {/* Expandable Extra Criteria Filters */}
          {filtersOpen && (
            <div className="mt-4 grid max-w-[780px] grid-cols-1 gap-3 rounded-2xl border border-blush-border bg-blush/60 p-4 sm:grid-cols-4">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Skill level
                </label>
                <select
                  value={skillLevel}
                  onChange={(e) => setSkillLevel(e.target.value)}
                  className="kc-input py-2 text-[13px]"
                >
                  <option value="All">All levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="All Levels">Open / All Levels</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Max price
                </label>
                <select
                  value={maxPrice ?? ''}
                  onChange={(e) =>
                    setMaxPrice(e.target.value ? Number(e.target.value) : null)
                  }
                  className="kc-input py-2 text-[13px]"
                >
                  <option value="">Any price</option>
                  <option value="60">Under $60</option>
                  <option value="75">Under $75</option>
                  <option value="100">Under $100</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  City
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="kc-input py-2 text-[13px]"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Sort by
                </label>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'soonest' | 'price_asc' | 'price_desc' | 'popular'
                    )
                  }
                  className="kc-input py-2 text-[13px]"
                >
                  <option value="soonest">Soonest first</option>
                  <option value="price_asc">Price: Low to high</option>
                  <option value="price_desc">Price: High to low</option>
                  <option value="popular">Most booked</option>
                </select>
              </div>
            </div>
          )}

          {/* Category Filter Pills — matches Design Page 2 */}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {activeCategoryNames.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-full px-4 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? 'bg-kiln text-white'
                      : 'border border-blush-border bg-white text-ink-body hover:border-kiln/40 hover:text-kiln'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Results List on Blush Surface — matches Design Page 2 */}
      <section className="border-t border-blush-border/60 bg-blush">
        <div className="mx-auto max-w-[1060px] px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] text-ink-muted">
              {filteredUpcoming.length}{' '}
              {filteredUpcoming.length === 1 ? 'studio session' : 'studio sessions'}
            </p>
            {(query || category !== 'All' || hasExtraFilters) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-medium text-kiln hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {filteredUpcoming.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-blush-border bg-white px-6 py-14 text-center">
              <p className="font-serif text-[22px] text-ink">
                No matching upcoming workshops
              </p>
              <p className="mt-1.5 text-[13px] text-ink-body">
                Try broadening your search terms or browse our past sessions below to see
                what studios host here.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="kc-btn-primary mt-5"
              >
                Show all workshops
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              {filteredUpcoming.map((event) => (
                <WorkshopCard
                  key={event.id}
                  event={event}
                  showStudioInEyebrow
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Past / Expired Events Showcase at Bottom */}
      <PastEventsSection events={pastEvents} />

      <Footer />
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <DiscoverContent />
    </Suspense>
  );
}
