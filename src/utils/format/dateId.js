export default function dateId(d = new Date()) {
  const c = new Date(d);
  if (c.getHours() < 5) {
    c.setDate(c.getDate() - 1);
  }
  const y = c.getFullYear();
  const m = String(c.getMonth() + 1).padStart(2, "0");
  const day = String(c.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
