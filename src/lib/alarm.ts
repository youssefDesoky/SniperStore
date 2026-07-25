/**
 * Countdown alarm — loops a custom MP3 file until stopped.
 */
let audio: HTMLAudioElement | null = null;

export function startAlarm() {
  stopAlarm();
  audio = new Audio('/alarm/alarm.mp3');
  audio.loop = true;
  audio.volume = 1;
  audio.play().catch(() => {});
}

export function stopAlarm() {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
    audio = null;
  }
}
