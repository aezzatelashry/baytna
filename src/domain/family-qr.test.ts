import { describe, expect, test } from 'vitest';

import { familyQrPayload, parseFamilyQr } from './family-qr';

describe('familyQrPayload', () => {
  test('wraps the house code so the scanner knows it is Baytna', () => {
    expect(familyQrPayload('ab12cd34')).toBe('baytna://join/AB12CD34');
  });
});

describe('parseFamilyQr', () => {
  test('reads the code out of a Baytna join link', () => {
    expect(parseFamilyQr('baytna://join/AB12CD34')).toBe('AB12CD34');
  });

  test('is forgiving about case and surrounding spaces', () => {
    expect(parseFamilyQr('  baytna://join/ab12cd34 \n')).toBe('AB12CD34');
  });

  test('accepts a bare eight-character house code', () => {
    expect(parseFamilyQr('ab12cd34')).toBe('AB12CD34');
  });

  test('refuses any other link or text', () => {
    expect(parseFamilyQr('https://example.com/join/AB12CD34')).toBeNull();
    expect(parseFamilyQr('baytna://join/SHORT')).toBeNull();
    expect(parseFamilyQr('baytna://join/AB12CD34/extra')).toBeNull();
    expect(parseFamilyQr('')).toBeNull();
  });

  test('refuses a code with characters a house code never has', () => {
    expect(parseFamilyQr('baytna://join/ZZZZZZZZ')).toBeNull();
  });
});
