/**
 * Countdown alarm built on the Web Audio API — no audio asset needed.
 * Plays a repeating two-tone beep until stopped.
 */
let ctx: AudioContext | null = null;
let interval: ReturnType<typeof setInterval> | null = null;

function beep(audio: AudioContext, freq: number, startAt: number, dur = 0.35) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.4, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(startAt);
  osc.stop(startAt + dur + 0.05);
}

export function startAlarm() {
  stopAlarm();
  ctx = ctx ?? new AudioContext();
  void ctx.resume();
  const cycle = () => {
    if (!ctx) return;
    const t = ctx.currentTime;
    beep(ctx, 880, t);
    beep(ctx, 660, t + 0.4);
    beep(ctx, 880, t + 0.8);
  };
  cycle();
  interval = setInterval(cycle, 1500);
}

export function stopAlarm() {
  if (interval) {
    clearInterval(interval);
    interval = null;
  }
}
