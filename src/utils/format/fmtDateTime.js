import fmtDate from "./fmtDate";
import fmtTime from "./fmtTime";
export default function fmtDateTime(ts) {
  return ts ? `${fmtDate(ts)} ${fmtTime(ts)}` : "\u2014";
}
