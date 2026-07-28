import { useEffect, useState } from "react";
import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where
} from "firebase/firestore";
import { db } from "@/config/firebase";
import { dateId } from "@/utils/format";
import useAuth from "@/hooks/useAuth";

/**
 * Subscribes to the current user's active shift in the
 * attendance/{dateId}/shifts subcollection.
 *
 * Auto-checkout: if a shift is still open when the clock passes 5 AM
 * (the business-day boundary), it is closed automatically.
 *
 * Returns:
 *   activeShift – the current user's open shift doc (or null)
 *   shifts      – all shifts for the business day
 *   isOpen      – whether the current user has an active shift
 *   loading     – subscription loading state
 */
export default function useShift(date = dateId()) {
  const { user } = useAuth();
  const [activeShift, setActiveShift] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Subscribe to all shifts for this business day
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const colRef = collection(db, "attendance", date, "shifts");
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setShifts(all);

        // Find current user's active shift (checkOut === null)
        const my = user
          ? all.find((s) => s.employeeId === user.uid && s.checkOut === null)
          : null;
        setActiveShift(my ?? null);
        setLoading(false);
      },
      (err) => {
        console.error("[useShift] onSnapshot error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [date, user?.uid]);

  // Auto-checkout stale shifts at 5 AM business-day boundary.
  useEffect(() => {
    if (!db || shifts.length === 0) return;

    const now = new Date();
    const todayFiveAM = new Date(now);
    todayFiveAM.setHours(5, 0, 0, 0);

    for (const s of shifts) {
      if (s.checkOut !== null) continue;
      // Only close shifts whose checkIn was BEFORE today's 5 AM
      if (s.checkIn >= todayFiveAM.getTime()) continue;

      if (now.getTime() >= todayFiveAM.getTime()) {
        updateDoc(doc(db, "attendance", date, "shifts", s.id), {
          checkOut: Date.now()
        });
      } else {
        const delay = todayFiveAM.getTime() - now.getTime();
        const timer = setTimeout(() => {
          updateDoc(doc(db, "attendance", date, "shifts", s.id), {
            checkOut: Date.now()
          });
        }, delay);
        return () => clearTimeout(timer);
      }
    }
  }, [shifts, date]);

  const isOpen = Boolean(activeShift);
  return { activeShift, shifts, isOpen, loading };
}
