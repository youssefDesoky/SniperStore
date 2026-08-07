import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

export const ALARM_CHANNEL_ID = "session-alarms";
export const SESSION_CHANNEL_ID = "active-sessions";

let ready = false;

export async function ensureChannels() {
  if (ready || !Capacitor.isNativePlatform()) return;
  ready = true;
  try {
    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: "session-actions",
          actions: [
            { id: "checkout", title: "Checkout" },
            { id: "cancel", title: "Cancel session" }
          ]
        }
      ]
    });
  } catch {}
  try {
    await LocalNotifications.createChannel({
      id: ALARM_CHANNEL_ID,
      name: "Session timers",
      description: "Rings when a countdown timer ends",
      importance: 4,
      vibration: true,
      lights: true,
      sound: "alarm.mp3"
    });
  } catch {}
  try {
    await LocalNotifications.createChannel({
      id: SESSION_CHANNEL_ID,
      name: "Active sessions",
      description: "Current open sessions with quick actions",
      importance: 2,
      vibration: false,
      lights: false,
      sound: null
    });
  } catch {}
}
