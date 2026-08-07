import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/config/firebase";
import { syncSessionNotifications } from "@/utils/sessionNotifications";
import { checkoutSession, cancelSession } from "@/utils/sessionActions";
import stopAlarm from "@/utils/alarm/stopAlarm";

const NAVIGATE_EVENT = "sniper:navigate";

const isSessionNotif = (notification) =>
  Boolean(notification?.extra?.sessionId);

const handleAction = async ({ actionId, notification }) => {
  const sessionId = notification?.extra?.sessionId;
  if (!sessionId) return;
  if (actionId === "checkout") {
    try {
      await checkoutSession(sessionId);
    } catch {}
  } else if (actionId === "cancel") {
    try {
      await cancelSession(sessionId);
    } catch {}
  } else if (actionId === "tap") {
    window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: "/" }));
  }
  stopAlarm();
};

export default function useActiveSessionNotifications(enabled) {
  useEffect(() => {
    if (!enabled || !db || !Capacitor.isNativePlatform()) return;
    let actionListener;
    let unsub;

    (async () => {
      actionListener = await LocalNotifications.addListener(
        "localNotificationActionPerformed",
        (data) => {
          if (isSessionNotif(data.notification)) handleAction(data);
        }
      );

      const q = query(collection(db, "sessions"), where("status", "==", "active"));
      unsub = onSnapshot(
        q,
        (snap) => {
          const active = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          syncSessionNotifications(active);
        },
        () => {}
      );
    })();

    return () => {
      actionListener?.remove();
      if (unsub) unsub();
    };
  }, [enabled]);
}
