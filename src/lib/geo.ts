/** Geolocation helpers for the attendance geo-fence. */

/** Great-circle distance in meters between two coordinates (Haversine). */
export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000; // Earth radius in meters
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Promise wrapper around the HTML5 Geolocation API. */
export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  });
}

export function geoErrorMessage(err: unknown): string {
  if (err instanceof GeolocationPositionError) {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return 'Location permission denied. Enable location services to check in.';
      case err.POSITION_UNAVAILABLE:
        return 'Location unavailable. Please try again outdoors or near a window.';
      case err.TIMEOUT:
        return 'Location request timed out. Please try again.';
    }
  }
  return err instanceof Error ? err.message : 'Unable to determine your location.';
}
