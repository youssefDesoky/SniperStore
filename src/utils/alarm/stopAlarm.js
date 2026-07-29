import { getCtx, setCtx, setBuffer, getListener, setListener } from "./state";
import { clearNotification } from "./sendNotification";
export default function stopAlarm() {
  const old = getListener();
  if (old) { document.removeEventListener("visibilitychange", old); setListener(null); }
  const ctx = getCtx();
  if (ctx) { ctx.close(); setCtx(null); }
  setBuffer(null);
  clearNotification();
}
