import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { dateId } from '@/lib/format';
import type { Attendance } from '@/types';

/**
 * Subscribes to today's attendance document.
 * `shift` is non-null when someone is checked in today; `shift.checkOut`
 * tells whether the shift is still open. The shift id (the local date
 * string) is stamped on every session, sale and tournament created while
 * the shift is open, which is what ties the Statistics tab to the
 * check-in → check-out window.
 */
export function useShift(date: string = dateId()) {
  const [shift, setShift] = useState<Attendance | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(doc(db, 'attendance', date), (snap) => {
      setShift(
        snap.exists()
          ? ({ id: snap.id, ...(snap.data() as object) } as Attendance)
          : null,
      );
      setLoading(false);
    });
    return unsub;
  }, [date]);

  const isOpen = Boolean(shift && shift.checkOut === null);
  return { shift, isOpen, loading };
}
