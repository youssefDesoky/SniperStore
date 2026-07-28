export default function geoErrorMessage(err) {
  if (err instanceof GeolocationPositionError) {
    switch (err.code) {
      case err.PERMISSION_DENIED:
        return "Location permission denied. Enable location services to check in.";
      case err.POSITION_UNAVAILABLE:
        return "Location unavailable. Please try again outdoors or near a window.";
      case err.TIMEOUT:
        return "Location request timed out. Please try again.";
    }
  }
  return err instanceof Error ? err.message : "Unable to determine your location.";
}
