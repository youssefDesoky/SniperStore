import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import { fmtTime } from "@/utils/format";
import { ensureChannels, SESSION_CHANNEL_ID } from "@/utils/notificationChannels";

const scheduled = new Set();

const hashSession = (id) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 37 + id.charCodeAt(i)) | 0;
  return 2000000000 + (Math.abs(h) % 100000000) + 1;
};

export const sessionNotificationId = (sessionId) => hashSession(sessionId);

const buildBody = (s) => {
  const customer = s.customerName ? `${s.customerName} · ` : "";
  const started = fmtTime(s.startTime);
  return `Active since ${started} — tap to open, or use the actions below.`;
};

export async function syncSessionNotifications(sessions) {
  if (!Capacitor.isNativePlatform()) return;
  await ensureChannels();
  const activeIds = new Set(sessions.map((s) => s.id));
  for (const id of [...scheduled]) {
    if (!activeIds.has(id)) {
      scheduled.delete(id);
      try {
        await LocalNotifications.cancel({
          notifications: [{ id: sessionNotificationId(id) }]
        });
      } catch {}
    }
  }
  for (const s of sessions) {
    if (scheduled.has(s.id)) continue;
    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            id: sessionNotificationId(s.id),
            title: s.deviceName,
            body: buildBody(s),
            channelId: SESSION_CHANNEL_ID,
            extra: { sessionId: s.id },
            actionTypeId: "session-actions",
            ongoing: true,
            autoCancel: false
          }
        ]
      });
      scheduled.add(s.id);
    } catch {}
  }
}

export async function cancelSessionNotification(sessionId) {
  scheduled.delete(sessionId);
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.cancel({
      notifications: [{ id: sessionNotificationId(sessionId) }]
    });
  } catch {}
}
