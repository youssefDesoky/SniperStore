import { fmtClock, fmtMoney, fmtTime } from "@/utils/format";
import { Button } from "@/components/ui/button";
import {
  UtensilsCrossed,
  BellOff,
  Pencil,
  X,
} from "@/components/icons";
export default function ActiveSessionBody({
  session,
  now,
  alarming,
  onDismissAlarm,
  onAddItems,
  onCheckout,
  onEditTimer,
  onCancel,
  onStopTimer,
  bill,
  readOnly,
  checkedInName
}) {
  const isCountdown = session.timerMode === "countdown" && session.durationMinutes;
  const end = session.startTime + (session.durationMinutes ?? 0) * 6e4;
  const display = isCountdown ? end - now : now - session.startTime;
  const overtime = isCountdown && now > end;
  const within15 = now - session.startTime < 15 * 60000;
  return <div className="mt-3 flex-1 space-y-2.5">
      <div className="text-center">
        <p
    className={`font-mono text-3xl font-bold tabular-nums ${overtime ? "animate-pulse text-destructive" : ""}`}
  >
          {overtime ? `-${fmtClock(now - end)}` : fmtClock(display)}
        </p>
        <p className="text-xs text-muted-foreground">
          {session.customerName && `${session.customerName} \xB7 `}
          started {fmtTime(session.startTime)}
          {isCountdown && ` \xB7 ends ${fmtTime(end)}`}
        </p>
      </div>

      <div className="flex justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs">
        <span>
          Time {fmtMoney(bill.timeTotal)} + Items {fmtMoney(bill.itemsT)}
        </span>
        <span className="font-bold">{fmtMoney(bill.total)}</span>
      </div>

      {overtime && <Button
    variant="destructive"
    className="w-full animate-pulse"
    onClick={onStopTimer}
  >
          <BellOff className="mr-1.5 h-4 w-4" /> Stop timer
        </Button>}

      {!readOnly && <div className="grid grid-cols-2 gap-2">
        {!overtime && <Button variant="outline" size="sm" onClick={onAddItems}>
          <UtensilsCrossed className="mr-1 h-3.5 w-3.5" /> Menu
        </Button>}
        {isCountdown && !overtime && <Button variant="outline" size="sm" onClick={onEditTimer}>
            <Pencil className="mr-1 h-3.5 w-3.5" /> Timer
          </Button>}
        <Button size="sm" className={overtime ? "col-span-2" : ""} onClick={onCheckout}>
          Checkout
        </Button>
        {!overtime && <Button variant="destructive" size="sm" className={!isCountdown ? "col-span-2" : ""} onClick={() => onCancel(session)}>
            <X className="mr-1 h-3.5 w-3.5" /> Cancel
          </Button>}
      </div>}
      {readOnly && <p className="text-center text-xs text-muted-foreground">
          Read-only. Managed by {checkedInName || "another employee"}
        </p>}
    </div>;
}
