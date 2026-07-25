import { useMemo, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useShift } from '@/hooks/useShift';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { dateId, fmtMoney, fmtTime, fmtDateTime, round2 } from '@/lib/format';
import type { Attendance, DirectSale, Session, Tournament } from '@/types';
import {
  History,
  MonitorPlay,
  ShoppingCart,
  Trophy,
  LogIn,
  LogOut,
  Crown,
} from '@/components/icons';

interface ShiftStats {
  revenue: number;
  profit: number;
  deviceRevenue: number;
  itemsRevenue: number;
  sessions: Session[];
  sales: DirectSale[];
  tournaments: Tournament[];
}

function computeStats(
  shiftId: string,
  sessions: Session[],
  sales: DirectSale[],
  tournaments: Tournament[],
): ShiftStats {
  const sess = sessions.filter((s) => s.shiftId === shiftId);
  const paidSess = sess.filter((s) => s.status === 'paid');
  const direct = sales.filter((s) => s.shiftId === shiftId);
  const tourn = tournaments.filter(
    (t) => t.shiftId === shiftId && t.status === 'completed',
  );

  const deviceRevenue = round2(
    paidSess.reduce((s, x) => s + x.timeTotal, 0),
  );
  const sessionItems = paidSess.flatMap((s) => s.items);
  const itemsRevenue = round2(
    sessionItems.reduce((s, i) => s + i.sellingPrice * i.qty, 0) +
      direct.reduce((s, i) => s + i.sellingPrice * i.qty, 0),
  );
  // Profit = total selling prices − (purchase prices + additional costs).
  // Device time has no cost of goods, so it contributes fully.
  const itemProfit = round2(
    sessionItems.reduce(
      (s, i) => s + (i.sellingPrice - i.purchasePrice - i.additionalCosts) * i.qty,
      0,
    ) +
      direct.reduce(
        (s, i) =>
          s + (i.sellingPrice - i.purchasePrice - i.additionalCosts) * i.qty,
        0,
      ),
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

export default function StatsPage() {
  const { shift, isOpen } = useShift();
  const { data: sessions } = useCollection<Session>(
    'sessions',
    'startTime',
    'desc',
  );
  const { data: sales } = useCollection<DirectSale>('sales', 'soldAt', 'desc');
  const { data: tournaments } = useCollection<Tournament>(
    'tournaments',
    'createdAt',
    'desc',
  );

  const todayId = dateId();
  const stats = useMemo(
    () => computeStats(todayId, sessions, sales, tournaments),
    [todayId, sessions, sales, tournaments],
  );

  // ---------- history viewer ----------
  const [histOpen, setHistOpen] = useState(false);
  const [histDate, setHistDate] = useState(todayId);
  const [histShift, setHistShift] = useState<Attendance | null>(null);
  const [histLoading, setHistLoading] = useState(false);

  const loadHistory = async (d: string) => {
    setHistDate(d);
    if (!db) return;
    setHistLoading(true);
    const snap = await getDoc(doc(db, 'attendance', d));
    setHistShift(
      snap.exists()
        ? ({ id: snap.id, ...(snap.data() as object) } as Attendance)
        : null,
    );
    setHistLoading(false);
  };

  const histStats = useMemo(
    () =>
      histOpen && histShift
        ? computeStats(histShift.id, sessions, sales, tournaments)
        : null,
    [histOpen, histShift, sessions, sales, tournaments],
  );

  const logIn = shift?.checkIn ?? null;

  return (
    <div>
      <PageHeader
        title="Statistics"
        subtitle={
          isOpen
            ? `Active shift · checked in ${fmtTime(logIn)}`
            : 'No active shift'
        }
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setHistOpen(true);
              loadHistory(todayId);
            }}
          >
            <History className="mr-1 h-4 w-4" /> History
          </Button>
        }
      />

      {isOpen ? (
        <>
          {/* ---- Shift log ---- */}
          <section className="mb-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <MonitorPlay className="h-4 w-4" /> Device usage
            </h2>
            <div className="space-y-1.5">
              {stats.sessions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  <div className="flex justify-between">
                    <span className="font-medium">{s.deviceName}</span>
                    <span
                      className={`text-xs font-semibold ${
                        s.status === 'active'
                          ? 'text-primary'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {s.status === 'active' ? 'RUNNING' : fmtMoney(s.total)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {s.type === 'multi' ? 'Multi' : 'Single'} ·{' '}
                    {fmtTime(s.startTime)} →{' '}
                    {s.paidAt ? fmtTime(s.paidAt) : 'now'}
                  </p>
                </div>
              ))}
              {stats.sessions.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No device sessions this shift.
                </p>
              )}
            </div>
          </section>

          <section className="mb-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <ShoppingCart className="h-4 w-4" /> Menu items consumed
            </h2>
            <div className="space-y-1.5">
              {stats.sessions
                .filter((s) => s.items.length > 0)
                .map((s) => (
                  <div
                    key={s.id}
                    className="rounded-lg border border-border bg-card px-3 py-2 text-sm"
                  >
                    <p className="text-xs font-medium text-muted-foreground">
                      via {s.deviceName} session
                    </p>
                    <p className="text-sm">
                      {s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </p>
                  </div>
                ))}
              {stats.sales.map((s) => (
                <div
                  key={s.id}
                  className="flex justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  <span>
                    {s.qty}× {s.name}{' '}
                    <span className="text-xs text-muted-foreground">
                      (direct sale · {fmtTime(s.soldAt)})
                    </span>
                  </span>
                  <span className="font-medium">
                    {fmtMoney(s.sellingPrice * s.qty)}
                  </span>
                </div>
              ))}
              {stats.sales.length === 0 &&
                stats.sessions.every((s) => s.items.length === 0) && (
                  <p className="text-xs text-muted-foreground">
                    Nothing sold yet this shift.
                  </p>
                )}
            </div>
          </section>

          <section className="mb-5">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <Trophy className="h-4 w-4" /> Tournaments concluded this shift
            </h2>
            <div className="space-y-1.5">
              {stats.tournaments.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"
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
                  No tournaments concluded in this shift.
                </p>
              )}
            </div>
          </section>

          {/* ---- Totals ---- */}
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
              Profit = total selling prices − (purchase prices + additional
              costs). Running sessions count once checked out.
            </p>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          <p>
            The financial day starts at check-in and ends at check-out.
          </p>
          <p className="mt-1">
            Check in from the Profile tab to begin logging this shift.
          </p>
        </div>
      )}

      {/* ---- History dialog ---- */}
      <Dialog open={histOpen} onOpenChange={setHistOpen}>
        <DialogContent className="max-h-[85dvh] max-w-sm overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Shift history</DialogTitle>
          </DialogHeader>
          <Input
            type="date"
            value={histDate}
            max={todayId}
            onChange={(e) => loadHistory(e.target.value)}
          />
          {histLoading && (
            <p className="text-sm text-muted-foreground">Loading…</p>
          )}
          {!histLoading && !histShift && (
            <p className="text-sm text-muted-foreground">
              No shift recorded on {histDate}.
            </p>
          )}
          {histShift && histStats && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg bg-muted/50 px-3 py-2">
                <p className="font-medium">{histShift.employeeName}</p>
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LogIn className="h-3 w-3" /> {fmtDateTime(histShift.checkIn)}
                  <LogOut className="ml-2 h-3 w-3" />{' '}
                  {histShift.checkOut ? fmtDateTime(histShift.checkOut) : '—'}
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>Device sessions</span>
                  <span>
                    {histStats.sessions.filter((s) => s.status === 'paid').length}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Items sold</span>
                  <span>
                    {histStats.sales.reduce((s, x) => s + x.qty, 0) +
                      histStats.sessions
                        .filter((s) => s.status === 'paid')
                        .flatMap((s) => s.items)
                        .reduce((s, i) => s + i.qty, 0)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tournaments concluded</span>
                  <span>{histStats.tournaments.length}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-1 font-bold">
                  <span>Total revenue</span>
                  <span>{fmtMoney(histStats.revenue)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-500">
                  <span>Net profit</span>
                  <span>{fmtMoney(histStats.profit)}</span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
