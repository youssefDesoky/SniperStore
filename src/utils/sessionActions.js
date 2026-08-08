import { doc, getDoc, updateDoc, writeBatch } from "firebase/firestore";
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
  const batch = writeBatch(db);
  for (const item of s.items) {
    const itemRef = doc(db, "menuItems", item.itemId);
    const is = await getDoc(itemRef);
    if (!is.exists()) continue;
    const data = is.data() ?? {};
    const hasSizes = !!data.hasSizes && Array.isArray(data.sizes);
    if (hasSizes && item.sizeName) {
      const sizes = (data.sizes ?? []).map((x) => ({ ...x }));
      const idx = sizes.findIndex((x) => x.name === item.sizeName);
      if (idx < 0) continue;
      const avail = sizes[idx].stock !== undefined ? sizes[idx].stock : (data.stock ?? 0);
      sizes[idx] = { ...sizes[idx], stock: Math.max(0, avail + item.qty) };
      const total = sizes.reduce((acc, x) => acc + (x.stock ?? 0), 0);
      batch.update(itemRef, { sizes, stock: total });
    } else {
      batch.update(itemRef, { stock: Math.max(0, (data.stock ?? 0) + item.qty) });
    }
  }
  batch.delete(doc(db, "sessions", sessionId));
  await batch.commit();
  await updateDoc(doc(db, "devices", s.deviceId), { status: "available" }).catch(() => {});
  cleanup(sessionId);
}
