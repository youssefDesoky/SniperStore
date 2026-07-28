import { round2 } from "@/utils/format";
export default function computeStats(shiftId, sessions, sales, tournaments) {
  const sess = sessions.filter((s) => s.shiftId === shiftId);
  const paidSess = sess.filter((s) => s.status === "paid");
  const direct = sales.filter((s) => s.shiftId === shiftId && !s.returned);
  const tourn = tournaments.filter(
    (t) => t.shiftId === shiftId && t.status === "completed"
  );
  const deviceRevenue = round2(
    paidSess.reduce((s, x) => s + x.timeTotal, 0)
  );
  const sessionItems = paidSess.flatMap((s) => s.items);
  const itemsRevenue = round2(
    sessionItems.reduce((s, i) => s + i.sellingPrice * i.qty, 0) +
      direct.reduce((s, i) => s + i.sellingPrice * i.qty, 0)
  );
  const itemProfit = round2(
    sessionItems.reduce(
      (s, i) => s + (i.sellingPrice - i.purchasePrice - i.additionalCosts) * i.qty,
      0
    ) +
      direct.reduce(
        (s, i) => s + (i.sellingPrice - i.purchasePrice - i.additionalCosts) * i.qty,
        0
      )
  );
  const revenue = round2(deviceRevenue + itemsRevenue);
  return {
    revenue,
    profit: round2(deviceRevenue + itemProfit),
    deviceRevenue,
    itemsRevenue,
    sessions: sess,
    sales: direct,
    tournaments: tourn,
  };
}
