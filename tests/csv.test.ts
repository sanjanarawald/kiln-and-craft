import { describe, expect, it } from 'vitest';
import { csvCell, toCsv } from '@/lib/csv';

describe('toCsv', () => {
  it('joins rows and quotes commas and quotes', () => {
    expect(toCsv([['a', 'b,c'], ['say "hi"', 2]])).toBe('a,"b,c"\n"say ""hi""",2');
  });

  it('neutralises spreadsheet formulas typed as text', () => {
    expect(csvCell('=1+1')).toBe("'=1+1");
    expect(csvCell('@cmd')).toBe("'@cmd");
  });

  it('leaves numbers alone', () => {
    expect(csvCell(-5)).toBe('-5');
  });
});