import type { SearchFilterState, WorkshopEvent } from './types';

// Every category a workshop is tagged with, as opposed to descriptive tags.
export function getCategories(event: WorkshopEvent): string[] {
  if (event.categories?.length) return event.categories;
  const known = ['Pottery', 'Clay', 'Painting', 'Printmaking', 'Textiles', 'Woodcraft'];
  const fromForm = event.id.startsWith('evt-');
  const extra = event.tags.filter((t) => (fromForm ? t !== event.skillLevel : known.includes(t)));
  return Array.from(new Set([event.category, ...extra]));
}

export function getSeatsLeft(event: WorkshopEvent): number {
  return Math.max(0, event.capacity - event.bookedCount);
}

/**
 * Standard keyword + structured filter search (no RAG).
 * Scores matches across title, category, tags, studio, host, location,
 * description, and included materials.
 */
export function filterAndSearchEvents(
  events: WorkshopEvent[],
  filters: SearchFilterState
): WorkshopEvent[] {
  const rawQuery = filters.query.trim().toLowerCase();
  const tokens = rawQuery.split(/\s+/).filter(Boolean);

  const scored = events
    .filter((event) => {
      if (event.status === 'draft' || event.status === 'cancelled') return false;
      if (event.status === 'pending_review') return false;

      if (!filters.includePast && event.status === 'expired') return false;

      if (filters.category && filters.category !== 'All') {
        const target = filters.category.toLowerCase();
        const matchesPrimary = event.category.toLowerCase() === target;
        const matchesTag = event.tags.some((t) => t.toLowerCase() === target);
        if (!matchesPrimary && !matchesTag) return false;
      }

      if (filters.skillLevel && filters.skillLevel !== 'All') {
        if (event.skillLevel !== filters.skillLevel) return false;
      }

      if (filters.maxPrice !== null && event.price > filters.maxPrice) {
        return false;
      }

      if (filters.city && filters.city !== 'All') {
        if (event.location.city.toLowerCase() !== filters.city.toLowerCase()) {
          return false;
        }
      }

      return true;
    })
    .map((event) => {
      if (tokens.length === 0) return { event, score: 0 };

      const title = event.title.toLowerCase();
      const category = event.category.toLowerCase();
      const studio = event.hostStudio.toLowerCase();
      const host = event.hostName.toLowerCase();
      const tags = event.tags.join(' ').toLowerCase();
      const locationText =
        `${event.location.venueName} ${event.location.district} ${event.location.city} ${event.location.address}`.toLowerCase();
      const body =
        `${event.shortDescription} ${event.description} ${event.includedItems.join(' ')}`.toLowerCase();
      const dateText = `${event.dateDisplay} ${event.fullDateDisplay}`.toLowerCase();

      let score = 0;
      let matchedAllTokens = true;

      for (const token of tokens) {
        let tokenScore = 0;
        if (title.includes(token)) tokenScore += 10;
        if (category.includes(token)) tokenScore += 7;
        if (tags.includes(token)) tokenScore += 6;
        if (studio.includes(token) || host.includes(token)) tokenScore += 5;
        if (locationText.includes(token)) tokenScore += 4;
        if (dateText.includes(token)) tokenScore += 3;
        if (body.includes(token)) tokenScore += 2;

        if (tokenScore === 0) {
          matchedAllTokens = false;
        } else {
          score += tokenScore;
        }
      }

      if (!matchedAllTokens) return null;
      return { event, score };
    })
    .filter((entry): entry is { event: WorkshopEvent; score: number } => entry !== null);

  scored.sort((a, b) => {
    if (tokens.length > 0 && b.score !== a.score) return b.score - a.score;

    switch (filters.sortBy) {
      case 'price_asc':
        return a.event.price - b.event.price;
      case 'price_desc':
        return b.event.price - a.event.price;
      case 'popular':
        return b.event.bookedCount - a.event.bookedCount;
      case 'soonest':
      default:
        return (
          new Date(a.event.startAtIso).getTime() - new Date(b.event.startAtIso).getTime()
        );
    }
  });

  return scored.map((entry) => entry.event);
}
