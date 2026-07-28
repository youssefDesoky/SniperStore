export default function fmtDate(ts) {
  return ts ? new Date(ts).toLocaleDateString() : "\u2014";
}
