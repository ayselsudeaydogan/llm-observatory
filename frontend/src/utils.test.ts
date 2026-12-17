import { describe, expect, it } from 'vitest';
import { compact, money } from './utils';

describe('display formatting', () => {
  it('formats estimated USD costs with extra precision for small values', () => {
    expect(money(0.0034)).toBe('$0.0034');
    expect(money(2.5)).toBe('$2.50');
  });
  it('formats token totals compactly', () => {
    expect(compact(2400)).toBe('2.4K');
  });
});
