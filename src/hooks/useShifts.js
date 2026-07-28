import { useEffect, useState } from "react";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "@/config/firebase";

/**
 * Subscribes to all shifts in attendance/{dateId}/shifts, ordered by checkIn.
 * Used by StatsPage for history views and financial summaries.
 *
 * Returns { shifts, loading }
 */
export default function useShifts(dateId) {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db || !dateId) {
      setLoading(false);
      return;
    }
    const colRef = collection(db, "attendance", dateId, "shifts");
    const q = query(colRef, orderBy("checkIn", "asc"));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setShifts(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        console.error("[useShifts] onSnapshot error:", err);
        setLoading(false);
      }
    );
    return unsub;
  }, [dateId]);

  return { shifts, loading };
}
