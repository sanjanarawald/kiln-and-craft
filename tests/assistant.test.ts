import { describe, expect, it } from 'vitest';
import { cardsFor, proposeBooking, searchWorkshops } from '@/lib/assistant';
import { SEED_EVENTS } from '@/lib/seed-data';

const now = new Date('2026-01-01T00:00:00Z');

describe('assistant search', () => {
  it('applies price and date limits', () => {
    const all = searchWorkshops(SEED_EVENTS, {}, now);
    expect(all.totalMatches).toBeGreaterThan(0);

    const { date, priceUsd } = all.workshops[0];
    const narrowed = searchWorkshops(
      SEED_EVENTS,
      { date_from: date, date_to: date, max_price: priceUsd },
      now
    );
    expect(narrowed.workshops.length).toBeGreaterThan(0);
    expect(narrowed.workshops.every((w) => w.date === date && w.priceUsd <= priceUsd)).toBe(true);
  });

  it('leaves out workshops that have already started', () => {
    expect(searchWorkshops(SEED_EVENTS, {}, new Date('2100-01-01')).totalMatches).toBe(0);
  });
});

describe('assistant booking', () => {
  const event = SEED_EVENTS.find((e) => e.status === 'published' && e.capacity - e.bookedCount > 1)!;

  it('describes a booking without making it', () => {
    const before = event.bookedCount;
    const outcome = proposeBooking(SEED_EVENTS, { slug: event.slug, seats: 2 }, now);
    expect(outcome).toMatchObject({ proposal: { seats: 2, totalUsd: event.price * 2 } });
    expect(event.bookedCount).toBe(before);
  });

  it('refuses too many seats and unknown workshops', () => {
    const tooMany = event.capacity - event.bookedCount + 1;
    expect(proposeBooking(SEED_EVENTS, { slug: event.slug, seats: tooMany }, now)).toHaveProperty('error');
    expect(proposeBooking(SEED_EVENTS, { slug: 'nope', seats: 1 }, now)).toHaveProperty('error');
  });
});

describe('assistant cards', () => {
  const [one] = searchWorkshops(SEED_EVENTS, {}, now).workshops;
  const many = { totalMatches: 7, workshops: [one, one, one, one, one] };

  it('waits until three or fewer match, unless asked to show some', () => {
    expect(cardsFor(many)).toEqual([]);
    expect(cardsFor(many, true)).toHaveLength(3);
    expect(cardsFor({ totalMatches: 2, workshops: [one, one] })).toHaveLength(2);
  });
});
