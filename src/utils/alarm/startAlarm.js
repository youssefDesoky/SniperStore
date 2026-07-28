import stopAlarm from "./stopAlarm";
import { setAudio } from "./state";
import { sendNotification } from "./sendNotification";
export default function startAlarm(id, deviceName) {
  stopAlarm();
  const a = new Audio("/alarm/alarm.mp3");
  a.loop = true;
  a.volume = 1;
  a.play().catch(() => {});
  setAudio(a);
  sendNotification(id, "Timer ended", `${deviceName} session time is up!`);
}
