import { describe, it, expect } from 'vitest';
import haversineMeters from './haversineMeters';

describe('Geo Utilities', () => {
  describe('haversineMeters', () => {
    it('calculates the distance between two identical points as 0', () => {
      const dist = haversineMeters(30.3047651, 31.7183537, 30.3047651, 31.7183537);
      expect(dist).toBe(0);
    });

    it('calculates distance between two different points accurately', () => {
      // Cairo (30.0444, 31.2357) to Alexandria (31.2001, 29.9187)
      // Distance is roughly 180km
      const dist = haversineMeters(30.0444, 31.2357, 31.2001, 29.9187);
      
      // Expected distance in meters is approx 179500
      expect(dist).toBeGreaterThan(178000);
      expect(dist).toBeLessThan(181000);
    });
  });
});
