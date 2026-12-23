import { describe, expect, it } from 'vitest';
import { filterAndSearchEvents, getCategories, getSeatsLeft } from '@/lib/search';
import { SEED_EVENTS } from '@/lib/seed-data';
import type { SearchFilterState } from '@/lib/types';

const filters: SearchFilterState = {
  query: '',
  category: 'All',
  skillLevel: 'All',
  maxPrice: null,
  city: 'All',
  includePast: false,
  sortBy: 'soonest',
};

describe('search', () => {
  it('hides past workshops unless asked for', () => {
    expect(filterAndSearchEvents(SEED_EVENTS, filters).some((e) => e.status === 'expired')).toBe(false);
    const withPast = filterAndSearchEvents(SEED_EVENTS, { ...filters, includePast: true });
    expect(withPast.some((e) => e.status === 'expired')).toBe(true);
  });

  it('requires every search word to match', () => {
    expect(filterAndSearchEvents(SEED_EVENTS, { ...filters, query: 'zzzz-nothing' })).toEqual([]);
  });

  it('applies the price limit and price sort', () => {
    const prices = filterAndSearchEvents(SEED_EVENTS, {
      ...filters,
      maxPrice: 80,
      sortBy: 'price_asc',
    }).map((e) => e.price);
    expect(prices.every((p) => p <= 80)).toBe(true);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('prefers the categories the host picked', () => {
    const event = { ...SEED_EVENTS[0], categories: ['Pottery', 'Glass'] };
    expect(getCategories(event)).toEqual(['Pottery', 'Glass']);
  });

  it('never reports negative seats', () => {
    expect(getSeatsLeft({ ...SEED_EVENTS[0], capacity: 4, bookedCount: 6 })).toBe(0);
  });
});