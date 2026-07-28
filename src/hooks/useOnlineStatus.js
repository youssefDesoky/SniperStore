import { useEffect, useRef, useState } from "react";

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
const LS_KEY = "sp_offline_since";

/**
 * Tracks internet connectivity and enforces a 6-hour offline timeout.
 *
 * - Uses navigator.onLine + online/offline events for real-time detection
 * - Persists offlineSince to localStorage so the timer survives page reloads
 * - Computes isOfflineTooLong when offline duration exceeds 6 hours
 *
 * Returns { isOnline, isOfflineTooLong, offlineSince }
 */
export default function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [offlineSince, setOfflineSince] = useState(() => {
    // Restore persisted offline timestamp
    const stored = localStorage.getItem(LS_KEY);
    if (stored) {
      const ts = Number(stored);
      // If we're currently online, clear the stale value
      if (navigator.onLine) {
        localStorage.removeItem(LS_KEY);
        return null;
      }
      return ts;
    }
    // If offline right now but nothing stored, record it
    if (!navigator.onLine) {
      const now = Date.now();
      localStorage.setItem(LS_KEY, String(now));
      return now;
    }
    return null;
  });

  // Track whether we've exceeded the 6-hour limit
  const [isOfflineTooLong, setIsOfflineTooLong] = useState(() => {
    if (navigator.onLine || !offlineSince) return false;
    return Date.now() - offlineSince >= SIX_HOURS_MS;
  });

  const timerRef = useRef(null);

  // Listen for online/offline events
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setOfflineSince(null);
      setIsOfflineTooLong(false);
      localStorage.removeItem(LS_KEY);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      const now = Date.now();
      setOfflineSince((prev) => {
        if (prev) return prev; // already tracking
        localStorage.setItem(LS_KEY, String(now));
        return now;
      });
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Set up a timer to trigger isOfflineTooLong at exactly the 6-hour mark
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (isOnline || !offlineSince) return;

    const elapsed = Date.now() - offlineSince;

    if (elapsed >= SIX_HOURS_MS) {
      setIsOfflineTooLong(true);
      return;
    }

    // Schedule the exact moment we exceed the limit
    const remaining = SIX_HOURS_MS - elapsed;
    timerRef.current = setTimeout(() => {
      setIsOfflineTooLong(true);
    }, remaining);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isOnline, offlineSince]);

  return { isOnline, isOfflineTooLong, offlineSince };
}
