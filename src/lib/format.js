/** Formatting + misc helpers shared across tabs. */

export const fmtMoney = (n) =>
  `${n.toFixed(2)}`;

export const fmtTime = (ts) =>
  ts
    ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    : '—';

export const fmtDate = (ts) =>
  ts ? new Date(ts).toLocaleDateString() : '—';

export const fmtDateTime = (ts) =>
  ts ? `${fmtDate(ts)} ${fmtTime(ts)}` : '—';

/**
 * Local date string used as the attendance/shift document id.
 * The "business day" ends at 5 AM — hours 0-4 belong to the
 * previous calendar day so a shift that runs past midnight is
 * still attributed to the day it started.
 */
export function dateId(d = new Date()) {
  const c = new Date(d);
  if (c.getHours() < 5) {
    c.setDate(c.getDate() - 1);
  }
  const y = c.getFullYear();
  const m = String(c.getMonth() + 1).padStart(2, '0');
  const day = String(c.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Milliseconds → "H:MM:SS" clock string for timers. */
export function fmtClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const round2 = (n) => Math.round(n * 100) / 100;

export const uid = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
