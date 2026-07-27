import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useMemo, useState } from 'react';
import { doc, getDoc, runTransaction, increment } from 'firebase/firestore';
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
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { dateId, fmtMoney, fmtTime, fmtDateTime, round2 } from '@/lib/format';

import {
  History,
  MonitorPlay,
  ShoppingCart,
  Trophy,
  LogIn,
  LogOut,
  Crown,
  RotateCcw,
} from '@/components/icons';











function computeStats(
  shiftId,
  sessions,
  sales,
  tournaments,
) {
  const sess = sessions.filter((s) => s.shiftId === shiftId);
  const paidSess = sess.filter((s) => s.status === 'paid');
  const direct = sales.filter((s) => s.shiftId === shiftId && !s.returned);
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

/** Renders the full detail view of a shift's stats. */
function ShiftDetailView({
  stats,
  attendance,
  showReturn,
  onReturn,
}




) {
  return (
    _jsxs('div', { className: "space-y-4 text-sm" , children: [
      attendance && (
        _jsxs('div', { className: "rounded-lg bg-muted/50 px-3 py-2"   , children: [
          _jsx('p', { className: "font-medium", children: attendance.employeeName})
          , _jsxs('p', { className: "flex items-center gap-2 text-xs text-muted-foreground"    , children: [
            _jsx(LogIn, { className: "h-3 w-3" ,} ), " " , fmtDateTime(attendance.checkIn)
            , _jsx(LogOut, { className: "ml-2 h-3 w-3"  ,} ), ' '
            , attendance.checkOut ? fmtDateTime(attendance.checkOut) : '—'
          ]})
        ]})
      )

      , _jsxs('section', { children: [
        _jsxs('h3', { className: "mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground"      , children: [
          _jsx(MonitorPlay, { className: "h-3.5 w-3.5" ,} ), " Device usage"
        ]})
        , _jsxs('div', { className: "space-y-1.5", children: [
          stats.sessions.map((s) => (
            _jsxs('div', {

              className: "rounded-lg border border-border bg-card px-3 py-2"     ,
 children: [
              _jsxs('div', { className: "flex justify-between" , children: [
                _jsx('span', { className: "font-medium", children: s.deviceName})
                , _jsx('span', {
                  className: `text-xs font-semibold ${
                    s.status === 'active'
                      ? 'text-primary'
                      : 'text-muted-foreground'
                  }`,
 children: 
                  s.status === 'active' ? 'RUNNING' : fmtMoney(s.total)
                })
              ]})
              , _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
                s.type === 'multi' ? 'Multi' : 'Single', " ·" , ' '
                , fmtTime(s.startTime), " →" , ' '
                , s.paidAt ? fmtTime(s.paidAt) : 'now'
              ]})
            ]}, s.id)
          ))
          , stats.sessions.length === 0 && (
            _jsx('p', { className: "text-xs text-muted-foreground" , children: "No device sessions."  })
          )
        ]})
      ]})

      , _jsxs('section', { children: [
        _jsxs('h3', { className: "mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground"      , children: [
          _jsx(ShoppingCart, { className: "h-3.5 w-3.5" ,} ), " Menu items consumed"
        ]})
        , _jsxs('div', { className: "space-y-1.5", children: [
          stats.sessions
            .filter((s) => s.items.length > 0)
            .map((s) => (
              _jsxs('div', {

                className: "rounded-lg border border-border bg-card px-3 py-2"     ,
 children: [
                _jsxs('p', { className: "text-xs font-medium text-muted-foreground"  , children: ["via "
                   , s.deviceName, " session"
                ]})
                , _jsx('p', { children: 
                  s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')
                })
              ]}, s.id)
            ))
          , stats.sales.map((s) => (
            _jsxs('div', {

              className: "flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"        ,
 children: [
              _jsxs('span', { children: [
                s.qty, "× " , s.name, ' '
                , _jsxs('span', { className: "text-xs text-muted-foreground" , children: ["(direct · "
                    , fmtTime(s.soldAt), ")"
                ]})
              ]})
              , _jsxs('span', { className: "flex items-center gap-2"  , children: [
                _jsx('span', { className: "font-medium", children: 
                  fmtMoney(s.sellingPrice * s.qty)
                })
                , showReturn && onReturn && (
                  _jsx(Button, {
                    size: "icon",
                    variant: "ghost",
                    className: "h-7 w-7 text-muted-foreground hover:text-destructive"   ,
                    title: "Return item" ,
                    onClick: () => onReturn(s),
 children: 
                    _jsx(RotateCcw, { className: "h-3.5 w-3.5" ,} )
                  })
                )
              ]})
            ]}, s.id)
          ))
          , stats.sales.length === 0 &&
            stats.sessions.every((s) => s.items.length === 0) && (
              _jsx('p', { className: "text-xs text-muted-foreground" , children: "Nothing sold." })
            )
        ]})
      ]})

      , _jsxs('section', { children: [
        _jsxs('h3', { className: "mb-1.5 flex items-center gap-2 text-xs font-semibold text-muted-foreground"      , children: [
          _jsx(Trophy, { className: "h-3.5 w-3.5" ,} ), " Tournaments concluded"
        ]})
        , _jsxs('div', { className: "space-y-1.5", children: [
          stats.tournaments.map((t) => (
            _jsxs('div', {

              className: "flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"        ,
 children: [
              _jsxs('div', { children: [
                _jsx('p', { className: "font-medium", children: t.name})
                , _jsxs('p', { className: "text-xs capitalize text-muted-foreground"  , children: [
                  t.format, " · "  , fmtDateTime(t.completedAt)
                ]})
              ]})
              , _jsxs('span', { className: "flex items-center gap-1 font-semibold text-amber-500"    , children: [
                _jsx(Crown, { className: "h-4 w-4" ,} ), " " , t.winner
              ]})
            ]}, t.id)
          ))
          , stats.tournaments.length === 0 && (
            _jsx('p', { className: "text-xs text-muted-foreground" , children: "No tournaments concluded."

            })
          )
        ]})
      ]})

      , _jsxs('div', { className: "rounded-xl border border-primary/30 bg-primary/5 p-4"    , children: [
        _jsxs('div', { className: "space-y-1.5 text-sm" , children: [
          _jsxs('div', { className: "flex justify-between text-muted-foreground"  , children: [
            _jsx('span', { children: "Device time revenue"  })
            , _jsx('span', { children: fmtMoney(stats.deviceRevenue)})
          ]})
          , _jsxs('div', { className: "flex justify-between text-muted-foreground"  , children: [
            _jsx('span', { children: "Menu items revenue"  })
            , _jsx('span', { children: fmtMoney(stats.itemsRevenue)})
          ]})
          , _jsxs('div', { className: "flex justify-between border-t border-border pt-1.5 text-base font-bold"      , children: [
            _jsx('span', { children: "Total revenue" })
            , _jsx('span', { children: fmtMoney(stats.revenue)})
          ]})
          , _jsxs('div', { className: "flex justify-between text-base font-bold text-emerald-500"    , children: [
            _jsx('span', { children: "Net profit" })
            , _jsx('span', { children: fmtMoney(stats.profit)})
          ]})
        ]})
        , _jsx('p', { className: "mt-2 text-[11px] text-muted-foreground"  , children: "Profit = total selling prices − (purchase prices + additional costs). Running sessions count once checked out."


        })
      ]})
    ]})
  );
}

export default function StatsPage() {
  const { shift, isOpen } = useShift();
  const { data: sessions } = useCollection(
    'sessions',
    'startTime',
    'desc',
  );
  const { data: sales } = useCollection('sales', 'soldAt', 'desc');
  const { data: tournaments } = useCollection(
    'tournaments',
    'createdAt',
    'desc',
  );

  const stats = useMemo(
    () =>
      shift
        ? computeStats(shift.id, sessions, sales, tournaments)
        : null,
    [shift, sessions, sales, tournaments],
  );

  // ---------- history viewer ----------
  const [histOpen, setHistOpen] = useState(false);
  const [histDate, setHistDate] = useState(dateId());
  const [histShift, setHistShift] = useState(null);
  const [histLoading, setHistLoading] = useState(false);

  const loadHistory = async (d) => {
    setHistDate(d);
    if (!db) return;
    setHistLoading(true);
    const snap = await getDoc(doc(db, 'attendance', d));
    setHistShift(
      snap.exists()
        ? ({ id: snap.id, ...(snap.data() ) } )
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

  // ---------- item return ----------
  const [returnTarget, setReturnTarget] = useState(null);

  const handleReturn = async () => {
    if (!returnTarget || !db) return;
    const sale = returnTarget;
    setReturnTarget(null);

    await runTransaction(db, async (tx) => {
      const saleRef = doc(db, 'sales', sale.id);
      tx.update(saleRef, { returned: true });

      const miRef = doc(db, 'menuItems', sale.itemId);
      tx.update(miRef, { stock: increment(sale.qty) });
    });
  };

  const logIn = _nullishCoalesce(_optionalChain([shift, 'optionalAccess', _ => _.checkIn]), () => ( null));

  return (
    _jsxs('div', { children: [
      _jsx(PageHeader, {
        title: "Statistics",
        subtitle: 
          shift
            ? `Shift by ${shift.employeeName} · checked in ${fmtTime(logIn)}`
            : 'No active shift'
        ,
        action: 
          _jsxs(Button, {
            size: "sm",
            variant: "outline",
            onClick: () => {
              setHistOpen(true);
              loadHistory(dateId());
            },
 children: [
            _jsx(History, { className: "mr-1 h-4 w-4"  ,} ), " History"
          ]})
        ,}
      )

      , shift && stats ? (
        _jsx(ShiftDetailView, {
          stats: stats,
          attendance: shift,
          showReturn: isOpen,
          onReturn: setReturnTarget,}
        )
      ) : (
        _jsxs('div', { className: "rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground"       , children: [
          _jsx('p', { children: "The financial day starts at check-in and ends at check-out."

          })
          , _jsx('p', { className: "mt-1", children: "Check in from the Profile tab to begin logging this shift."

          })
        ]})
      )

      /* ---- History dialog ---- */
      , _jsx(Dialog, { open: histOpen, onOpenChange: setHistOpen, children: 
        _jsxs(DialogContent, { className: "max-h-[85dvh] max-w-md overflow-y-auto"  , children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "Shift history" })
          })
          , _jsx(Input, {
            type: "date",
            value: histDate,
            max: dateId(),
            onChange: (e) => loadHistory(e.target.value),}
          )
          , histLoading && (
            _jsx('p', { className: "text-sm text-muted-foreground" , children: "Loading…"})
          )
          , !histLoading && !histShift && (
            _jsxs('p', { className: "text-sm text-muted-foreground" , children: ["No shift recorded on "
                  , histDate, "."
            ]})
          )
          , histShift && histStats && (
            _jsx(ShiftDetailView, { stats: histStats, attendance: histShift,} )
          )
        ]})
      })

      /* ---- Return confirm ---- */
      , _jsx(ConfirmDialog, {
        isOpen: !!returnTarget,
        onConfirm: handleReturn,
        onClose: () => setReturnTarget(null),
        title: "Return this item?"  ,
        variant: "warning",
 children: 
        returnTarget
          ? `This will remove ${returnTarget.qty}× ${returnTarget.name} from revenue and restore stock.`
          : ''
      })
    ]})
  );
}
