/** Formatting + misc helpers shared across tabs. */

export const fmtMoney = (n: number): string =>
  `${n.toFixed(2)}`;

export const fmtTime = (ts: number | null | undefined): string =>
  ts
    ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    : '—';

export const fmtDate = (ts: number | null | undefined): string =>
  ts ? new Date(ts).toLocaleDateString() : '—';

export const fmtDateTime = (ts: number | null | undefined): string =>
  ts ? `${fmtDate(ts)} ${fmtTime(ts)}` : '—';

/** Local date string used as the attendance/shift document id. */
export function dateId(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Milliseconds → "H:MM:SS" clock string for timers. */
export function fmtClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const round2 = (n: number): number => Math.round(n * 100) / 100;

export const uid = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
