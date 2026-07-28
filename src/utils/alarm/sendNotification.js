let sentId = null;
export function sendNotification(id, title, body) {
  if (sentId === id) return;
  sentId = id;
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "/icon.svg", tag: id });
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then((perm) => {
      if (perm === "granted") {
        new Notification(title, { body, icon: "/icon.svg", tag: id });
      }
    });
  }
}
export function clearNotification() {
  sentId = null;
}
