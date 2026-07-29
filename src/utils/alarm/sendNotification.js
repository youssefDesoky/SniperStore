let sentId = null;
export function sendNotification(id, title, body) {
  if (sentId === id) return;
  sentId = id;
  try {
    if (!("Notification" in window)) return;
    if (Notification.permission === "granted") {
      new Notification(title, { body, icon: "/icon.svg", tag: id });
    } else if (Notification.permission !== "denied") {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          try { new Notification(title, { body, icon: "/icon.svg", tag: id }); } catch {}
        }
      });
    }
  } catch {}
}
export function clearNotification() {
  sentId = null;
}
