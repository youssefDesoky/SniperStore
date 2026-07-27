 function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useEffect, useState } from 'react';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { dateId } from '@/lib/format';


/**
 * Subscribes to today's attendance document.
 * `shift` is non-null when someone is checked in today; `shift.checkOut`
 * tells whether the shift is still open. The shift id (the local date
 * string) is stamped on every session, sale and tournament created while
 * the shift is open, which is what ties the Statistics tab to the
 * check-in → check-out window.
 *
 * Auto-checkout: if a shift is still open when the clock passes 5 AM
 * (the business-day boundary), it is closed automatically.
 */
export function useShift(date = dateId()) {
  const [shift, setShift] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(doc(db, 'attendance', date), (snap) => {
      setShift(
        snap.exists()
          ? ({ id: snap.id, ...(snap.data() ) } )
          : null,
      );
      setLoading(false);
    });
    return unsub;
  }, [date]);

  // Auto-checkout at 5 AM
  useEffect(() => {
    if (!shift || shift.checkOut !== null || !db) return;

    const now = new Date();
    const fiveAM = new Date(now);
    fiveAM.setHours(5, 0, 0, 0);

    if (now.getTime() >= fiveAM.getTime()) {
      updateDoc(doc(db, 'attendance', shift.id), { checkOut: Date.now() });
      return;
    }

    const delay = fiveAM.getTime() - now.getTime();
    const timer = setTimeout(() => {
      updateDoc(doc(db, 'attendance', shift.id), { checkOut: Date.now() });
    }, delay);

    return () => clearTimeout(timer);
  }, [_optionalChain([shift, 'optionalAccess', _ => _.id]), _optionalChain([shift, 'optionalAccess', _2 => _2.checkOut])]);

  const isOpen = Boolean(shift && shift.checkOut === null);
  return { shift, isOpen, loading };
}
