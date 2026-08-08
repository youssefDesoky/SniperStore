import { doc, getDoc, runTransaction, updateDoc } from "firebase/firestore";
import { db } from "@/config/firebase";
import { round2 } from "@/utils/format";
import { cancelAlarm } from "@/utils/alarm/native";
import { cancelSessionNotification } from "@/utils/sessionNotifications";

export const itemsTotal = (items) => round2(items.reduce((s, i) => s + i.sellingPrice * i.qty, 0));

export const billFor = (s, at) => {
  const elapsedMin = (at - s.startTime) / 6e4;
  const baseMinutes = Math.max(
    1,
    Math.ceil(
      s.timerMode === "countdown" && s.durationMinutes ? Math.min(elapsedMin, s.durationMinutes) : elapsedMin
    )
  );
  let billedMinutes = baseMinutes;
  if (s.timerMode === "open" && s.pricePerHour > 0) {
    billedMinutes = Math.max(30, baseMinutes);
  }
  const timeTotal = round2((billedMinutes / 60) * s.pricePerHour);
  const itemsT = itemsTotal(s.items);
  return { billedMinutes, timeTotal, itemsT, total: round2(timeTotal + itemsT) };
};

const cleanup = (sessionId) => {
  cancelSessionNotification(sessionId);
  cancelAlarm(sessionId);
};

export async function checkoutSession(sessionId) {
  if (!db) return;
  const snap = await getDoc(doc(db, "sessions", sessionId));
  const s = snap.exists() ? { id: snap.id, ...snap.data() } : null;
  if (!s || s.status !== "active") {
    cleanup(sessionId);
    return;
  }
  const bill = billFor(s, Date.now());
  await updateDoc(doc(db, "sessions", sessionId), {
    status: "paid",
    paidAt: Date.now(),
    billedMinutes: bill.billedMinutes,
    timeTotal: bill.timeTotal,
    itemsTotal: bill.itemsT,
    total: bill.total
  });
  await updateDoc(doc(db, "devices", s.deviceId), { status: "available" }).catch(() => {});
  cleanup(sessionId);
}

export async function cancelSession(sessionId) {
  if (!db) return;
  const snap = await getDoc(doc(db, "sessions", sessionId));
  const s = snap.exists() ? { id: snap.id, ...snap.data() } : null;
  if (!s || s.status !== "active") {
    cleanup(sessionId);
    return;
  }
  await runTransaction(db, async (tx) => {
    for (const item of s.items) {
      const itemRef = doc(db, "menuItems", item.itemId);
      const is = await tx.get(itemRef);
      if (is.exists()) {
        tx.update(itemRef, { stock: (is.data()?.stock ?? 0) + item.qty });
      }
    }
    tx.delete(doc(db, "sessions", sessionId));
  });
  await updateDoc(doc(db, "devices", s.deviceId), { status: "available" }).catch(() => {});
  cleanup(sessionId);
}
