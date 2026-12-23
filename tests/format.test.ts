import { describe, expect, it } from 'vitest';
import { formatCurrency, generateTicketCode, slugify } from '@/lib/format';

describe('format helpers', () => {
  it('shows cents only when needed', () => {
    expect(formatCurrency(65)).toBe('$65');
    expect(formatCurrency(65.5)).toBe('$65.50');
  });

  it('makes URL-safe slugs', () => {
    expect(slugify('  Wheel Throwing: Basics! ')).toBe('wheel-throwing-basics');
  });

  it('makes ticket codes without look-alike characters', () => {
    expect(generateTicketCode()).toMatch(/^KC-[A-HJ-NP-Z2-9]{6}$/);
  });
});