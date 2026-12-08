import { describe, expect, it } from 'vitest';
import { lbToKg, parseDurationSec, parseNumber, volumeKg } from './units';

describe('units', () => {
  it('parses numbers with comma or dot decimals', () => {
    expect(parseNumber('82.5')).toBe(82.5);
    expect(parseNumber('82,5')).toBe(82.5);
    expect(parseNumber('')).toBeUndefined();
    expect(parseNumber('abc')).toBeUndefined();
  });

  it('parses durations', () => {
    expect(parseDurationSec('1h 5m')).toBe(3900);
    expect(parseDurationSec('45m')).toBe(2700);
    expect(parseDurationSec('01:05:00')).toBe(3900);
    expect(parseDurationSec('90')).toBe(90);
  });

  it('converts pounds', () => {
    expect(lbToKg(100)).toBeCloseTo(45.359, 3);
  });

  it('excludes warmups from volume', () => {
    expect(
      volumeKg([
        { type: 'warmup', weightKg: 40, reps: 10 },
        { type: 'normal', weightKg: 100, reps: 5 },
      ]),
    ).toBe(500);
  });
});
