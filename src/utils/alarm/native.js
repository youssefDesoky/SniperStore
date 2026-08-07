import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { ensureChannels, ALARM_CHANNEL_ID } from "@/utils/notificationChannels";

const scheduled = new Set();

const hashId = (sessionId) => {
  let h = 0;
  for (let i = 0; i < sessionId.length; i++) h = (h * 31 + sessionId.charCodeAt(i)) | 0;
  return Math.abs(h) % 2000000000 + 1;
};

const isNative = () => Capacitor.isNativePlatform();

export async function requestNotificationPermission() {
  if (!isNative()) return null;
  try {
    const { display } = await LocalNotifications.requestPermissions();
    return display;
  } catch {
    return null;
  }
}

export async function scheduleAlarm({ id, deviceName, endAt }) {
  if (!isNative() || !endAt || endAt <= Date.now()) return false;
  try {
    await ensureChannels();
    const { display } = await LocalNotifications.checkPermissions();
    if (display !== "granted") return false;
    await LocalNotifications.schedule({
      notifications: [
        {
          id: hashId(id),
          title: "Timer ended",
          body: `${deviceName} session time is up!`,
          sound: "alarm.mp3",
          channelId: ALARM_CHANNEL_ID,
          schedule: { at: new Date(endAt), allowWhileIdle: true }
        }
      ]
    });
    scheduled.add(id);
    return true;
  } catch {
    return false;
  }
}

export async function cancelAlarm(id) {
  scheduled.delete(id);
  if (!isNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: hashId(id) }] });
  } catch {}
}

export const isScheduledNatively = (id) => scheduled.has(id);
