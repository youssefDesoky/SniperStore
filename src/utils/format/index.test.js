import { describe, it, expect } from 'vitest';
import { fmtMoney, dateId, round2 } from './index';

describe('Format Utilities', () => {
  describe('fmtMoney', () => {
    it('formats a number to 2 decimal places', () => {
      expect(fmtMoney(10)).toBe('10.00');
      expect(fmtMoney(10.5)).toBe('10.50');
      expect(fmtMoney(10.123)).toBe('10.12');
    });
  });

  describe('round2', () => {
    it('rounds a number to 2 decimal places', () => {
      expect(round2(10.123)).toBe(10.12);
      expect(round2(10.125)).toBe(10.13);
      expect(round2(10.129)).toBe(10.13);
    });
  });

  describe('dateId', () => {
    it('returns the current date in YYYY-MM-DD format if after 5 AM', () => {
      // Create a date after 5 AM
      const date = new Date(2023, 10, 15, 10, 0, 0); // Nov 15, 2023, 10:00 AM
      expect(dateId(date)).toBe('2023-11-15');
    });

    it('returns the previous date if before 5 AM (business logic)', () => {
      // Create a date before 5 AM
      const date = new Date(2023, 10, 15, 4, 0, 0); // Nov 15, 2023, 4:00 AM
      expect(dateId(date)).toBe('2023-11-14');
    });
  });
});
