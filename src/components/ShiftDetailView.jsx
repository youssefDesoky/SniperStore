import { fmtMoney, fmtTime, fmtDateTime, fmtClock } from "@/utils/format";
import { Button } from "@/components/ui/button";
import {
  MonitorPlay,
  ShoppingCart,
  Trophy,
  LogIn,
  LogOut,
  Crown,
  RotateCcw,
} from "@/components/icons";
export default function ShiftDetailView({ stats, shifts, totalTime, showReturn, onReturn }) {
  return (
    <div className="space-y-4 text-sm">
      {/* Attendance section */}
      {shifts && shifts.length > 0 && (
        <div className="space-y-1.5">
          {shifts.map((s) => (
            <div key={s.id} className="rounded-lg bg-muted/50 px-3 py-2">
              <p className="font-medium">{s.employeeName}</p>
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <LogIn className="h-3 w-3" /> {fmtDateTime(s.checkIn)}
                <LogOut className="ml-1 h-3 w-3" />{" "}
                {s.checkOut ? fmtDateTime(s.checkOut) : "\u2014"}
              </p>
            </div>
          ))}
          {totalTime && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
              <p className="text-xs font-semibold text-primary">
                {totalTime.lastOut
                  ? `Total: ${fmtClock(totalTime.lastOut - totalTime.firstIn)} (${fmtTime(totalTime.firstIn)} → ${fmtTime(totalTime.lastOut)})`
                  : `Ongoing since ${fmtTime(totalTime.firstIn)}`}
              </p>
            </div>
          )}
        </div>
      )}

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <MonitorPlay className="h-3.5 w-3.5" /> Device usage
        </h3>
        <div className="space-y-1.5">
          {stats.sessions.map((s) => (
            <div
              key={s.id}
              className="rounded-lg border border-border bg-card px-3 py-2"
            >
              <div className="flex justify-between">
                <span className="font-medium">{s.deviceName}</span>
                <span
                  className={`text-xs font-semibold ${
                    s.status === "active" ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {s.status === "active" ? "RUNNING" : fmtMoney(s.total)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {s.type === "multi" ? "Multi" : "Single"} ·{" "}
                {fmtTime(s.startTime)} → {s.paidAt ? fmtTime(s.paidAt) : "now"}
              </p>
            </div>
          ))}
          {stats.sessions.length === 0 && (
            <p className="text-xs text-muted-foreground">No device sessions.</p>
          )}
        </div>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <ShoppingCart className="h-3.5 w-3.5" /> Menu items consumed
        </h3>
        <div className="space-y-1.5">
          {stats.sessions
            .filter((s) => s.items.length > 0)
            .map((s) => (
              <div
                key={s.id}
                className="rounded-lg border border-border bg-card px-3 py-2"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  via {s.deviceName} session
                </p>
                <p>
                  {s.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}
                </p>
              </div>
            ))}
          {stats.sales.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
            >
              <span>
                {s.qty}× {s.name}{" "}
                <span className="text-xs text-muted-foreground">
                  (direct · {fmtTime(s.soldAt)})
                </span>
              </span>
              <span className="flex items-center gap-2">
                <span className="font-medium">
                  {fmtMoney(s.sellingPrice * s.qty)}
                </span>
                {showReturn && onReturn && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    title="Return item"
                    onClick={() => onReturn(s)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                )}
              </span>
            </div>
          ))}
          {stats.sales.length === 0 &&
            stats.sessions.every((s) => s.items.length === 0) && (
              <p className="text-xs text-muted-foreground">Nothing sold.</p>
            )}
        </div>
      </section>

      <section>
        <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Trophy className="h-3.5 w-3.5" /> Tournaments concluded
        </h3>
        <div className="space-y-1.5">
          {stats.tournaments.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
            >
              <div>
                <p className="font-medium">{t.name}</p>
                <p className="text-xs capitalize text-muted-foreground">
                  {t.format} · {fmtDateTime(t.completedAt)}
                </p>
              </div>
              <span className="flex items-center gap-1 font-semibold text-amber-500">
                <Crown className="h-4 w-4" /> {t.winner}
              </span>
            </div>
          ))}
          {stats.tournaments.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No tournaments concluded.
            </p>
          )}
        </div>
      </section>

      <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Device time revenue</span>
            <span>{fmtMoney(stats.deviceRevenue)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Menu items revenue</span>
            <span>{fmtMoney(stats.itemsRevenue)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-1.5 text-base font-bold">
            <span>Total revenue</span>
            <span>{fmtMoney(stats.revenue)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-emerald-500">
            <span>Net profit</span>
            <span>{fmtMoney(stats.profit)}</span>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Profit = total selling prices − (purchase prices + additional costs).
          Running sessions count once checked out.
        </p>
      </div>
    </div>
  );
}
