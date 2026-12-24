// Runs the assistant's workshop search against the workshops already loaded in the browser.
import { filterAndSearchEvents, getCategories, getSeatsLeft } from './search';
import type { WorkshopEvent } from './types';

export interface WorkshopSearch {
  query?: string;
  category?: string;
  skill_level?: string;
  max_price?: number;
  city?: string;
  date_from?: string; // YYYY-MM-DD, inclusive
  date_to?: string; // YYYY-MM-DD, inclusive
  show_top?: boolean; // show the first few even though many match
}

const MAX_RESULTS = 5;
const MAX_CARDS = 3;

export function searchWorkshops(
  events: WorkshopEvent[],
  input: WorkshopSearch,
  now: Date = new Date()
) {
  const category = input.category?.toLowerCase();
  const matches = filterAndSearchEvents(events, {
    query: input.query ?? '',
    category: 'All', // checked below, because a workshop can have several categories
    skillLevel: input.skill_level ?? 'All',
    maxPrice: input.max_price ?? null,
    city: input.city ?? 'All',
    includePast: false,
    sortBy: 'soonest',
  }).filter((event) => {
    const day = event.startAtIso.slice(0, 10);
    return (
      new Date(event.startAtIso) >= now &&
      (!input.date_from || day >= input.date_from) &&
      (!input.date_to || day <= input.date_to) &&
      (!category || getCategories(event).some((c) => c.toLowerCase() === category))
    );
  });

  return {
    totalMatches: matches.length,
    workshops: matches.slice(0, MAX_RESULTS).map((event) => ({
      slug: event.slug,
      title: event.title,
      categories: getCategories(event),
      skillLevel: event.skillLevel,
      when: event.fullDateDisplay,
      date: event.startAtIso.slice(0, 10),
      venue: event.location.venueName,
      district: event.location.district,
      city: event.location.city,
      priceUsd: event.price,
      seatsLeft: getSeatsLeft(event),
    })),
  };
}

export type WorkshopResult = ReturnType<typeof searchWorkshops>['workshops'][number];

// Cards appear only once the choice is small, or when the user wants to see some anyway.
export function cardsFor(
  result: ReturnType<typeof searchWorkshops>,
  showTop = false
): WorkshopResult[] {
  if (result.totalMatches > MAX_CARDS && !showTop) return [];
  return result.workshops.slice(0, MAX_CARDS);
}

export interface BookingProposal {
  eventId: string;
  title: string;
  when: string;
  seats: number;
  totalUsd: number;
}

// Checks a booking and describes it. Nothing is reserved until the user confirms on screen.
export function proposeBooking(
  events: WorkshopEvent[],
  input: { slug?: string; seats?: number },
  now: Date = new Date()
): { error: string } | { proposal: BookingProposal } {
  const event = events.find((e) => e.slug === input.slug);
  if (!event || (event.status !== 'published' && event.status !== 'sold_out')) {
    return { error: 'That workshop is not open for booking. Search again.' };
  }
  if (new Date(event.startAtIso) < now) return { error: 'That workshop has already started.' };
  const seats = Number(input.seats);
  const left = getSeatsLeft(event);
  if (!Number.isInteger(seats) || seats < 1) return { error: 'Ask how many seats they want.' };
  if (left === 0) return { error: 'That workshop is sold out.' };
  if (seats > left) return { error: `Only ${left} seats are left.` };
  return {
    proposal: {
      eventId: event.id,
      title: event.title,
      when: event.fullDateDisplay,
      seats,
      totalUsd: event.price * seats,
    },
  };
}
