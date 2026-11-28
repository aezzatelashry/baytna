import { describe, expect, it } from 'vitest';

import { parsePrice } from './budget';
import { arabicKey } from './catalog';
import { weekStartOf } from './week';

describe('parsePrice', () => {
  it('reads thousands separators and both digit sets', () => {
    expect(parsePrice('1,250')).toBe(1250);
    expect(parsePrice('١٬٢٥٠')).toBe(1250);
    expect(parsePrice('۱۲')).toBe(12);
    expect(parsePrice('7,25')).toBe(7.25);
  });

  it('rejects number forms nobody types as a price', () => {
    expect(parsePrice('0x10')).toBeNull();
    expect(parsePrice('1e3')).toBeNull();
    expect(parsePrice('abc')).toBeNull();
  });
});

describe('arabicKey', () => {
  it('keeps sizes typed in Arabic digits', () => {
    expect(arabicKey('أرز ٥ كيلو')).toBe(arabicKey('ارز 5 كيلو'));
  });

  it('folds the other hamza seats', () => {
    expect(arabicKey('مؤونة')).toBe(arabicKey('موونه'));
    expect(arabicKey('جبنة رومي قائم')).toBe(arabicKey('جبنه رومي قايم'));
  });
});

describe('weekStartOf', () => {
  it('steps back by calendar days', () => {
    expect(weekStartOf(new Date(2026, 2, 13), 6)).toBe('2026-03-07');
    expect(weekStartOf(new Date(2026, 10, 28), 6)).toBe('2026-11-28');
  });
});
