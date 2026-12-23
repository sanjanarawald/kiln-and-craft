import { describe, expect, it } from 'vitest';
import { dayKey, monthCells } from '@/lib/calendar';

describe('calendar', () => {
  it('pads a month into whole weeks starting on Monday', () => {
    // 1 March 2027 is a Monday and March has 31 days.
    const march = monthCells(2027, 2);
    expect(march[0]?.getDate()).toBe(1);
    expect(march).toHaveLength(35);
    expect(march.filter(Boolean)).toHaveLength(31);
  });

  it('leaves blanks before a month that starts later in the week', () => {
    // 1 August 2027 is a Sunday.
    expect(monthCells(2027, 7).slice(0, 6)).toEqual([null, null, null, null, null, null]);
  });

  it('keys a date by its local day', () => {
    expect(dayKey(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05');
  });
});
