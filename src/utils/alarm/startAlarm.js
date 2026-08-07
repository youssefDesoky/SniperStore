import stopAlarm from "./stopAlarm";
import { setCtx, setBuffer, getListener, setListener } from "./state";
import { sendNotification } from "./sendNotification";
import { isScheduledNatively } from "./native";
function playAudio(ctx, buf) {
  const play = () => {
    if (!ctx) return;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.connect(ctx.destination);
    s.start();
    s.onended = play;
  };
  play();
}
function loadAndPlay(ctx) {
  fetch("/alarm/alarm.mp3")
    .then((r) => r.arrayBuffer())
    .then((buf) => ctx.decodeAudioData(buf))
    .then((buf) => {
      setBuffer(buf);
      playAudio(ctx, buf);
      ctx.resume();
    })
    .catch(() => {});
}
export default function startAlarm(id, deviceName) {
  stopAlarm();
  if (isScheduledNatively(id)) return;
  sendNotification(id, "Timer ended", `${deviceName} session time is up!`);
  if (document.visibilityState === "hidden") {
    const listener = () => {
      if (document.visibilityState === "visible") {
        document.removeEventListener("visibilitychange", listener);
        setListener(null);
        try {
          const ctx = new AudioContext();
          setCtx(ctx);
          loadAndPlay(ctx);
        } catch {}
      }
    };
    setListener(listener);
    document.addEventListener("visibilitychange", listener);
    return;
  }
  try {
    const ctx = new AudioContext();
    setCtx(ctx);
    loadAndPlay(ctx);
  } catch {}
}
