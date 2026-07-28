import { getAudio, setAudio } from "./state";
import { clearNotification } from "./sendNotification";
export default function stopAlarm() {
  const audio = getAudio();
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    setAudio(null);
  }
  clearNotification();
}
