import { useMemo, useState } from "react";
import { doc, runTransaction, increment } from "firebase/firestore";
import { db } from "@/config/firebase";
import useCollection from "@/hooks/useCollection";
import useShift from "@/hooks/useShift";
import useShifts from "@/hooks/useShifts";
import computeStats from "@/utils/statsUtils";
import ShiftDetailView from "@/components/ShiftDetailView";
import PageHeader from "@/components/PageHeader";
import StatsPageSkeleton from "@/components/skeletons/StatsPageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { dateId, fmtTime } from "@/utils/format";
import {
  History,
} from "@/components/icons";

export default function StatsPage() {
  const { activeShift, isOpen, loading } = useShift();
  const { shifts: todayShifts } = useShifts(dateId());
  const { data: sessions, loading: sessionsLoading } = useCollection("sessions", "startTime", "desc");
  const { data: sales, loading: salesLoading } = useCollection("sales", "soldAt", "desc");
  const { data: tournaments, loading: tournamentsLoading } = useCollection(
    "tournaments",
    "createdAt",
    "desc"
  );

  const today = dateId();

  const stats = useMemo(
    () => computeStats(today, sessions, sales, tournaments),
    [today, sessions, sales, tournaments]
  );

  // Total working time: first checkIn → last checkOut across all shifts
  const totalWorkingTime = useMemo(() => {
    if (todayShifts.length === 0) return null;
    const firstIn = Math.min(...todayShifts.map((s) => s.checkIn));
    const lastOut = todayShifts.some((s) => s.checkOut === null)
      ? null
      : Math.max(...todayShifts.map((s) => s.checkOut));
    return { firstIn, lastOut };
  }, [todayShifts]);

  const [histOpen, setHistOpen] = useState(false);
  const [histDate, setHistDate] = useState(dateId());
  const { shifts: histShifts, loading: histLoading } = useShifts(histDate);

  const histStats = useMemo(
    () =>
      histOpen
        ? computeStats(histDate, sessions, sales, tournaments)
        : null,
    [histOpen, histDate, sessions, sales, tournaments]
  );

  const histTotalTime = useMemo(() => {
    if (histShifts.length === 0) return null;
    const firstIn = Math.min(...histShifts.map((s) => s.checkIn));
    const lastOut = histShifts.some((s) => s.checkOut === null)
      ? null
      : Math.max(...histShifts.map((s) => s.checkOut));
    return { firstIn, lastOut };
  }, [histShifts]);

  const [returnTarget, setReturnTarget] = useState(null);

  const handleReturn = async () => {
    if (!returnTarget || !db) return;
    const sale = returnTarget;
    setReturnTarget(null);
    await runTransaction(db, async (tx) => {
      const saleRef = doc(db, "sales", sale.id);
      tx.update(saleRef, { returned: true });
      const miRef = doc(db, "menuItems", sale.itemId);
      tx.update(miRef, { stock: increment(sale.qty) });
    });
  };

  if (sessionsLoading || salesLoading || tournamentsLoading) return <StatsPageSkeleton />;

  const subtitle = (() => {
    if (loading) return "";
    if (todayShifts.length === 0) return "No shifts today";
    if (totalWorkingTime?.lastOut) {
      return `${todayShifts.length} shift(s) · ends ${fmtTime(totalWorkingTime.lastOut)}`;
    }
    return `${todayShifts.length} shift(s) · ongoing`;
  })();

  return (
    <div>
      <PageHeader
        title="Statistics"
        subtitle={subtitle}
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => setHistOpen(true)}
          >
            <History className="mr-1 h-4 w-4" /> History
          </Button>
        }
      />

      {stats ? (
        <ShiftDetailView
          stats={stats}
          shifts={todayShifts}
          totalTime={totalWorkingTime}
          showReturn={isOpen}
          onReturn={setReturnTarget}
        />
      ) : (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          <p>The financial day starts at check-in and ends at check-out.</p>
          <p className="mt-1">
            Check in from the Profile tab to begin logging this shift.
          </p>
        </div>
      )}

      <Dialog open={histOpen} onOpenChange={setHistOpen}>
        <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shift history</DialogTitle>
          </DialogHeader>
          <Input
            type="date"
            value={histDate}
            max={dateId()}
            onChange={(e) => setHistDate(e.target.value)}
          />
          {histLoading && (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
          {!histLoading && histShifts.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No shifts recorded on {histDate}.
            </p>
          )}
          {!histLoading && histShifts.length > 0 && histStats && (
            <ShiftDetailView
              stats={histStats}
              shifts={histShifts}
              totalTime={histTotalTime}
            />
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={!!returnTarget}
        onConfirm={handleReturn}
        onClose={() => setReturnTarget(null)}
        title="Return this item?"
        variant="warning"
      >
        {returnTarget
          ? `This will remove ${returnTarget.qty}× ${returnTarget.name} from revenue and restore stock.`
          : ""}
      </ConfirmDialog>
    </div>
  );
}
