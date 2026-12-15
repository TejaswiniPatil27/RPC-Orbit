import { calculateDistanceMeters, isWithinGeofence } from './geofence.util';

describe('Geofence Utility', () => {
  it('returns 0 meters for identical coordinates', () => {
    expect(calculateDistanceMeters(19.076, 72.8777, 19.076, 72.8777)).toBe(0);
  });

  it('detects point inside geofence radius', () => {
    const res = isWithinGeofence(19.0761, 72.8778, 19.076, 72.8777, 200);
    expect(res.inside).toBe(true);
    expect(res.distanceMeters).toBeLessThanOrEqual(200);
  });

  it('detects point outside geofence radius', () => {
    const res = isWithinGeofence(19.12, 72.9, 19.076, 72.8777, 200);
    expect(res.inside).toBe(false);
    expect(res.distanceMeters).toBeGreaterThan(200);
  });
});
