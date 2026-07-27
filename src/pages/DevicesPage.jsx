import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useCollection } from '@/hooks/useCollection';
import { useShift } from '@/hooks/useShift';
import { startAlarm, stopAlarm } from '@/lib/alarm';
import { fmtClock, fmtMoney, fmtTime, round2 } from '@/lib/format';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import ConfirmDialog from '@/components/ui/ConfirmDialog';








import {
  Plus,
  Trash2,
  Play,
  Square,
  Timer,
  BellRing,
  BellOff,
  ShoppingCart,
  Receipt,
  X,
  Pencil,
} from '@/components/icons';

/**
 * Ticking clock powered by a Web Worker.
 * Unlike setInterval, a worker keeps ticking in background tabs,
 * so the alarm fires even when the browser is minimized.
 */
function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  const workerRef = useRef(null);

  useEffect(() => {
    if (!active) {
      _optionalChain([workerRef, 'access', _ => _.current, 'optionalAccess', _2 => _2.terminate, 'call', _3 => _3()]);
      workerRef.current = null;
      return;
    }

    const blob = new Blob(
      [`setInterval(() => postMessage('tick'), 1000);`],
      { type: 'application/javascript' },
    );
    const w = new Worker(URL.createObjectURL(blob));
    w.onmessage = () => setNow(Date.now());
    workerRef.current = w;

    return () => {
      w.terminate();
      workerRef.current = null;
    };
  }, [active]);

  return now;
}

const itemsTotal = (items) =>
  round2(items.reduce((s, i) => s + i.sellingPrice * i.qty, 0));

export default function DevicesPage() {
  const { data: devices } = useCollection('devices');
  const { data: allSessions } = useCollection(
    'sessions',
    'startTime',
    'desc',
  );
  const { data: menu } = useCollection('menuItems');
  const { shift, isOpen } = useShift();

  const activeSessions = useMemo(
    () => allSessions.filter((s) => s.status === 'active'),
    [allSessions],
  );
  const todayHistory = useMemo(
    () =>
      shift
        ? allSessions.filter(
            (s) => s.status === 'paid' && s.shiftId === shift.id,
          )
        : [],
    [allSessions, shift],
  );

  const now = useNow(activeSessions.length > 0);
  const alarmedRef = useRef(new Set());
  const [alarmSession, setAlarmSession] = useState(null);

  // Fire the alarm when any countdown session reaches zero.
  useEffect(() => {
    for (const s of activeSessions) {
      if (s.timerMode !== 'countdown' || !s.durationMinutes) continue;
      const end = s.startTime + s.durationMinutes * 60000;
      if (now >= end && !alarmedRef.current.has(s.id)) {
        alarmedRef.current.add(s.id);
        setAlarmSession(s.id);
        startAlarm();
      }
    }
  }, [now, activeSessions]);

  const dismissAlarm = () => {
    stopAlarm();
    setAlarmSession(null);
  };

  // ---------- device form ----------
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    singlePrice: '',
    isMulti: false,
    multiPrice: '',
  });

  const saveDevice = async () => {
    if (!db || !form.name.trim()) return;
    await addDoc(collection(db, 'devices'), {
      name: form.name.trim(),
      singlePricePerHour: Number(form.singlePrice) || 0,
      isMulti: form.isMulti,
      multiPricePerHour: form.isMulti ? Number(form.multiPrice) || 0 : null,
      status: 'available',
      createdAt: Date.now(),
    });
    setForm({ name: '', singlePrice: '', isMulti: false, multiPrice: '' });
    setFormOpen(false);
  };

  const removeDevice = async (d) => {
    if (!db) return;
    if (d.status === 'active') return;
    setConfirmTarget(d);
  };

  const [confirmTarget, setConfirmTarget] = useState(null);

  const confirmRemoveDevice = async () => {
    if (!db || !confirmTarget) return;
    await deleteDoc(doc(db, 'devices', confirmTarget.id));
    setConfirmTarget(null);
  };

  // ---------- start session ----------
  const [startDevice, setStartDevice] = useState(null);
  const [sessType, setSessType] = useState('single');
  const [timerMode, setTimerMode] = useState('open');
  const [duration, setDuration] = useState('60');
  const [customerName, setCustomerName] = useState('');

  const startSession = async () => {
    if (!db || !startDevice || !shift) return;
    const pricePerHour =
      sessType === 'multi'
        ? (_nullishCoalesce(startDevice.multiPricePerHour, () => ( 0)))
        : startDevice.singlePricePerHour;
    await addDoc(collection(db, 'sessions'), {
      deviceId: startDevice.id,
      deviceName: startDevice.name,
      customerName: customerName.trim(),
      type: sessType,
      pricePerHour,
      timerMode,
      startTime: Date.now(),
      durationMinutes:
        timerMode === 'countdown' ? Math.max(1, Number(duration) || 60) : null,
      items: [],
      status: 'active',
      shiftId: shift.id,
      timeTotal: 0,
      itemsTotal: 0,
      total: 0,
      billedMinutes: 0,
      paidAt: null,
    });
    await updateDoc(doc(db, 'devices', startDevice.id), { status: 'active' });
    setStartDevice(null);
    setCustomerName('');
  };

  // ---------- add to session ----------
  const [billSession, setBillSession] = useState(null);
  const [billItemTarget, setBillItemTarget] = useState(null);
  const [billItemQty, setBillItemQty] = useState(1);

  const addItemToSession = async (session, item, sizeName) => {
    if (!db) return;
    const size = sizeName && item.hasSizes ? item.sizes.find((s) => s.name === sizeName) : null;
    const sp = size ? size.sellingPrice : item.sellingPrice;
    const pp = size ? size.purchasePrice : item.purchasePrice;
    const ac = size ? size.additionalCosts : item.additionalCosts;
    const itemName = size ? `${item.name} (${size.name})` : item.name;
    const itemKey = size ? `${item.id}__${size.name}` : item.id;
    await runTransaction(db, async (tx) => {
      const itemRef = doc(db, 'menuItems', item.id);
      const sessRef = doc(db, 'sessions', session.id);
      const [itemSnap, sessSnap] = await Promise.all([
        tx.get(itemRef),
        tx.get(sessRef),
      ]);
      const stock = (_nullishCoalesce(_optionalChain([itemSnap, 'access', _4 => _4.data, 'call', _5 => _5(), 'optionalAccess', _6 => _6.stock]), () => ( 0))) ;
      if (stock < 1) throw new Error('Out of stock');
      const items = (_nullishCoalesce(_optionalChain([sessSnap, 'access', _7 => _7.data, 'call', _8 => _8(), 'optionalAccess', _9 => _9.items]), () => ( []))) ;
      const idx = items.findIndex((i) =>
        sizeName ? `${i.itemId}__${i.sizeName}` === itemKey : i.itemId === item.id && !i.sizeName,
      );
      const next =
        idx >= 0
          ? items.map((i, n) => (n === idx ? { ...i, qty: i.qty + billItemQty } : i))
          : [
              ...items,
              {
                itemId: item.id,
                name: itemName,
                sizeName,
                qty: billItemQty,
                sellingPrice: sp,
                purchasePrice: pp,
                additionalCosts: ac,
              },
            ];
      tx.update(itemRef, { stock: stock - billItemQty });
      tx.update(sessRef, { items: next });
    });
    setBillItemTarget(null);
    setBillItemQty(1);
  };

  // ---------- edit timer ----------
  const [editTimerSession, setEditTimerSession] = useState(null);
  const [editDuration, setEditDuration] = useState('');

  const openEditTimer = (session) => {
    setEditTimerSession(session);
    setEditDuration(String(_nullishCoalesce(session.durationMinutes, () => ( 60))));
  };

  const confirmEditTimer = async () => {
    if (!db || !editTimerSession) return;
    const newDur = Math.max(1, Number(editDuration) || 1);
    const elapsed = (Date.now() - editTimerSession.startTime) / 60000;
    if (elapsed > newDur) {
      setEditTimerError('The time entered is less than the time already elapsed.');
      return;
    }
    await updateDoc(doc(db, 'sessions', editTimerSession.id), {
      durationMinutes: newDur,
    });
    setEditTimerSession(null);
  };

  const [editTimerError, setEditTimerError] = useState('');

  // ---------- checkout ----------
  const [checkoutSession, setCheckoutSession] = useState(null);

  const billFor = (s, at) => {
    const elapsedMin = (at - s.startTime) / 60000;
    const billedMinutes = Math.max(
      1,
      Math.ceil(
        s.timerMode === 'countdown' && s.durationMinutes
          ? Math.min(elapsedMin, s.durationMinutes)
          : elapsedMin,
      ),
    );
    const timeTotal = round2((billedMinutes / 60) * s.pricePerHour);
    const itemsT = itemsTotal(s.items);
    return { billedMinutes, timeTotal, itemsT, total: round2(timeTotal + itemsT) };
  };

  const confirmCheckout = async () => {
    if (!db || !checkoutSession) return;
    const s = checkoutSession;
    const bill = billFor(s, Date.now());
    await updateDoc(doc(db, 'sessions', s.id), {
      status: 'paid',
      paidAt: Date.now(),
      billedMinutes: bill.billedMinutes,
      timeTotal: bill.timeTotal,
      itemsTotal: bill.itemsT,
      total: bill.total,
    });
    await updateDoc(doc(db, 'devices', s.deviceId), { status: 'available' });
    if (alarmSession === s.id) dismissAlarm();
    setCheckoutSession(null);
  };

  // ---------- cancel session (within 15 min) ----------
  const [cancelSession, setCancelSession] = useState(null);

  const confirmCancelSession = async () => {
    if (!db || !cancelSession) return;
    const s = cancelSession;

    await runTransaction(db, async (tx) => {
      // Restore stock for any items added to the session
      for (const item of s.items) {
        const itemRef = doc(db, 'menuItems', item.itemId);
        const snap = await tx.get(itemRef);
        if (snap.exists()) {
          const currentStock = (_nullishCoalesce(_optionalChain([snap, 'access', _10 => _10.data, 'call', _11 => _11(), 'optionalAccess', _12 => _12.stock]), () => ( 0))) ;
          tx.update(itemRef, { stock: currentStock + item.qty });
        }
      }
      tx.delete(doc(db, 'sessions', s.id));
    });

    await updateDoc(doc(db, 'devices', s.deviceId), { status: 'available' });
    if (alarmSession === s.id) dismissAlarm();
    setCancelSession(null);
  };

  const sessionFor = (deviceId) =>
    activeSessions.find((s) => s.deviceId === deviceId);

  const gridRef = useRef(null);
  const [cardMinH, setCardMinH] = useState(undefined);

  // Re-measure whenever devices or sessions change
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = grid.querySelectorAll('[data-device-card]');
    let max = 0;
    cards.forEach((c) => {
      c.style.minHeight = '';          // reset so we measure natural size
      const h = c.offsetHeight;
      if (h > max) max = h;
    });
    if (max > 0) {
      setCardMinH(max);
      cards.forEach((c) => {
        c.style.minHeight = `${max}px`;
      });
    }
  }, [devices, activeSessions]);

  return (
    _jsxs('div', { children: [
      _jsx(PageHeader, {
        title: "Devices",
        subtitle: "Screens, consoles & sessions"   ,
        action: 
          _jsxs(Button, { size: "sm", onClick: () => setFormOpen(true), children: [
            _jsx(Plus, { className: "mr-1 h-4 w-4"  ,} ), " Add device"
          ]})
        ,}
      )

      , !isOpen && (
        _jsx('p', { className: "mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500"      , children: "No active shift — check in from the Profile tab to start sessions."

        })
      )

      /* Device grid */
      , _jsx('div', {
        ref: gridRef,
        className: "grid gap-3" ,
        style: { gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' },
 children: 
        devices.map((d) => {
          const session = sessionFor(d.id);
          return (
            _jsxs('div', {

              'data-device-card': true,
              style: { minHeight: cardMinH ? `${cardMinH}px` : undefined },
              className: `flex min-w-[350px] flex-col rounded-xl border p-3 ${
                session
                  ? 'border-primary/50 bg-primary/5'
                  : 'border-border bg-card'
              }`,
 children: [
              _jsxs('div', { className: "flex items-start justify-between"  , children: [
                _jsxs('div', { children: [
                  _jsx('p', { className: "font-medium", children: d.name})
                  , _jsxs('p', { className: "text-xs text-muted-foreground" , children: ["Single "
                     , fmtMoney(d.singlePricePerHour), "/h"
                    , d.isMulti &&
                      ` · Multi ${fmtMoney(_nullishCoalesce(d.multiPricePerHour, () => ( 0)))}/h`
                  ]})
                ]})
                , _jsxs('div', { className: "flex items-center gap-1"  , children: [
                  session && (
                    _jsx('span', {
                      className: `rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        session.type === 'multi'
                          ? 'bg-blue-500/15 text-blue-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`,
 children: 
                      session.type === 'multi' ? 'MULTI' : 'SINGLE'
                    })
                  )
                  , _jsx('span', {
                    className: `rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      session
                        ? 'bg-primary/20 text-primary'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`,
 children: 
                    session ? 'ACTIVE' : 'FREE'
                  })
                  , !session && (
                    _jsx(Button, {
                      size: "icon",
                      variant: "ghost",
                      className: "h-7 w-7 text-destructive"  ,
                      onClick: () => removeDevice(d),
 children: 
                      _jsx(Trash2, { className: "h-3.5 w-3.5" ,} )
                    })
                  )
                ]})
              ]})

              , session ? (
                _jsx(ActiveSessionBody, {
                  session: session,
                  now: now,
                  alarming: alarmSession === session.id,
                  onDismissAlarm: dismissAlarm,
                  onAddItems: () => setBillSession(session),
                  onCheckout: () => setCheckoutSession(session),
                  onEditTimer: () => openEditTimer(session),
                  onCancel: () => setCancelSession(session),
                  bill: billFor(session, now),}
                )
              ) : (
                _jsxs(Button, {
                  className: "mt-auto w-full" ,
                  variant: "outline",
                  disabled: !isOpen,
                  onClick: () => {
                    setStartDevice(d);
                    setSessType('single');
                    setTimerMode('open');
                    setDuration('60');
                  },
 children: [
                  _jsx(Play, { className: "mr-1.5 h-4 w-4"  ,} ), " Start session"
                ]})
              )
            ]}, d.id)
          );
        })
      })
      , devices.length === 0 && (
        _jsx('p', { className: "py-10 text-center text-sm text-muted-foreground"   , children: "No devices yet. Tap \"Add device\" to register a screen or console."

        })
      )

      /* Daily history log */
      , _jsxs('h2', { className: "mb-2 mt-6 flex items-center gap-2 text-sm font-semibold"      , children: [
        _jsx(Receipt, { className: "h-4 w-4" ,} ), " Today's device history"
      ]})
      , _jsxs('div', { className: "space-y-2", children: [
        todayHistory.map((s) => (
          _jsxs('div', {

            className: "rounded-lg border border-border bg-card p-3 text-sm"     ,
 children: [
            _jsxs('div', { className: "flex justify-between" , children: [
              _jsx('span', { className: "font-medium", children: s.deviceName})
              , _jsx('span', { className: "font-semibold text-primary" , children: 
                fmtMoney(s.total)
              })
            ]})
            , _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
              s.type === 'multi' ? 'Multi' : 'Single', " · "  , fmtTime(s.startTime), ' ', "→ "
               , fmtTime(s.paidAt), " · "  , s.billedMinutes, " min billed"
            ]})
            , s.items.length > 0 && (
              _jsx('p', { className: "mt-1 text-xs text-muted-foreground"  , children: 
                s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')
              })
            )
          ]}, s.id)
        ))
        , todayHistory.length === 0 && (
          _jsx('p', { className: "text-xs text-muted-foreground" , children: "No completed sessions today."

          })
        )
      ]})

      /* Add device dialog */
      , _jsx(Dialog, { open: formOpen, onOpenChange: setFormOpen, children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "Add device" })
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Name"})
              , _jsx(Input, {
                value: form.name,
                onChange: (e) => setForm({ ...form, name: e.target.value }),
                placeholder: "PS5 Screen 1, Billiard table…"    ,}
              )
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Single mode price / hour"    })
              , _jsx(Input, {
                type: "number",
                min: "0",
                step: "0.01",
                value: form.singlePrice,
                onChange: (e) =>
                  setForm({ ...form, singlePrice: e.target.value })
                ,}
              )
            ]})
            , _jsxs('label', { className: "flex items-center gap-2 text-sm"   , children: [
              _jsx(Checkbox, {
                checked: form.isMulti,
                onCheckedChange: (v) =>
                  setForm({ ...form, isMulti: v === true })
                ,}
              ), "is multi (supports multi-player pricing)"

            ]})
            , form.isMulti && (
              _jsxs('div', { className: "space-y-1", children: [
                _jsx(Label, { children: "Multi mode price / hour"    })
                , _jsx(Input, {
                  type: "number",
                  min: "0",
                  step: "0.01",
                  value: form.multiPrice,
                  onChange: (e) =>
                    setForm({ ...form, multiPrice: e.target.value })
                  ,}
                )
              ]})
            )
          ]})
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: saveDevice, className: "w-full", children: "Add device"

            })
          })
        ]})
      })

      /* Start session dialog — customer name first */
      , _jsx(Dialog, { open: !!startDevice, onOpenChange: () => setStartDevice(null), children: 
        _jsxs(DialogContent, { className: "max-w-sm", showCloseButton: false, children: [
          _jsxs('div', { className: "relative flex items-start gap-3 pt-2"    , children: [
            _jsx('div', { className: "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10"       , children: 
              _jsx(Play, { className: "h-6 w-6 text-primary"  ,} )
            })
            , _jsxs('div', { className: "min-w-0 flex-1 text-left"  , children: [
              _jsx(DialogTitle, { className: "text-lg", children: "Start Session" })
              , _jsx('p', { className: "text-sm text-muted-foreground" , children: _optionalChain([startDevice, 'optionalAccess', _13 => _13.name])})
            ]})
            , _jsx('button', {
              onClick: () => setStartDevice(null),
              className: "absolute right-0 top-0 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"             ,
 children: 
              _jsx(X, { className: "h-4 w-4" ,} )
            })
          ]})
          , _jsxs('div', { className: "space-y-4", children: [
            _jsxs('div', { className: "space-y-1.5", children: [
              _jsx(Label, { children: "Customer name" })
              , _jsx(Input, {
                value: customerName,
                onChange: (e) => setCustomerName(e.target.value),
                placeholder: "Optional",}
              )
            ]})
            , _jsxs('div', { className: "space-y-1.5", children: [
              _jsx(Label, { children: "Session type" })
              , _jsxs('div', { className: "grid grid-cols-2 gap-2"  , children: [
                _jsx(Button, {
                  variant: sessType === 'single' ? 'default' : 'outline',
                  onClick: () => setSessType('single'),
 children: "Single"

                })
                , _jsx(Button, {
                  variant: sessType === 'multi' ? 'default' : 'outline',
                  disabled: !_optionalChain([startDevice, 'optionalAccess', _14 => _14.isMulti]),
                  onClick: () => setSessType('multi'),
 children: "Multi"

                })
              ]})
            ]})
            , _jsxs('div', { className: "space-y-1.5", children: [
              _jsx(Label, { children: "Timer mode" })
              , _jsxs('div', { className: "grid grid-cols-2 gap-2"  , children: [
                _jsxs(Button, {
                  variant: timerMode === 'open' ? 'default' : 'outline',
                  onClick: () => setTimerMode('open'),
 children: [
                  _jsx(Timer, { className: "mr-1 h-4 w-4"  ,} ), " Open"
                ]})
                , _jsxs(Button, {
                  variant: timerMode === 'countdown' ? 'default' : 'outline',
                  onClick: () => setTimerMode('countdown'),
 children: [
                  _jsx(BellRing, { className: "mr-1 h-4 w-4"  ,} ), " Countdown"
                ]})
              ]})
            ]})
            , timerMode === 'countdown' && (
              _jsxs('div', { className: "space-y-2", children: [
                _jsx(Label, { children: "Duration"})
                , _jsx('div', { className: "grid grid-cols-5 gap-2"  , children: 
                  [15, 30, 60, 90, 120].map((m) => (
                    _jsxs('button', {

                      type: "button",
                      onClick: () => setDuration(String(m)),
                      className: `rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        duration === String(m)
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted'
                      }`,
 children: [
                      m, "m"
                    ]}, m)
                  ))
                })
                , _jsx(Input, {
                  type: "number",
                  min: "1",
                  step: "1",
                  value: duration,
                  onChange: (e) => setDuration(e.target.value),
                  placeholder: "Custom minutes" ,}
                )
              ]})
            )
            , _jsxs('p', { className: "text-xs text-muted-foreground" , children: ["Rate:"
              , ' '
              , fmtMoney(
                sessType === 'multi'
                  ? (_nullishCoalesce(_optionalChain([startDevice, 'optionalAccess', _15 => _15.multiPricePerHour]), () => ( 0)))
                  : (_nullishCoalesce(_optionalChain([startDevice, 'optionalAccess', _16 => _16.singlePricePerHour]), () => ( 0))),
              ), "/hour"

            ]})
          ]})
          , _jsx(DialogFooter, { children: 
            _jsxs(Button, { onClick: startSession, className: "w-full", children: [
              _jsx(Play, { className: "mr-1.5 h-4 w-4"  ,} ), " Start"
            ]})
          })
        ]})
      })

      /* Add-to-session dialog — with size picker */
      , _jsx(Dialog, { open: !!billSession, onOpenChange: () => { setBillSession(null); setBillItemTarget(null); }, children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsxs(DialogTitle, { children: ["Add to session — "    , _optionalChain([billSession, 'optionalAccess', _17 => _17.deviceName])]})
          })
          , billItemTarget ? (
            _jsxs('div', { className: "space-y-3", children: [
              _jsx(Button, {
                variant: "ghost",
                size: "sm",
                className: "mb-0",
                onClick: () => setBillItemTarget(null),
 children: "← Back to menu"

              })
              , _jsx('p', { className: "text-sm font-medium" , children: billItemTarget.name})
              , billItemTarget.hasSizes && billItemTarget.sizes.length > 0 && (
                _jsxs('div', { className: "space-y-1.5", children: [
                  _jsx(Label, { children: "Choose size" })
                  , _jsx('div', { className: "grid grid-cols-2 gap-2"  , children: 
                    billItemTarget.sizes.map((s) => (
                      _jsxs('button', {

                        type: "button",
                        onClick: () => {
                          billSession && addItemToSession(billSession, billItemTarget, s.name);
                        },
                        className: "rounded-lg border border-border px-2 py-2 text-xs font-semibold transition-colors hover:bg-muted"        ,
 children: [
                        s.name, " — "  , fmtMoney(s.sellingPrice)
                      ]}, s.name)
                    ))
                  })
                ]})
              )
              , !billItemTarget.hasSizes && (
                _jsxs('div', { className: "space-y-2", children: [
                  _jsxs('div', { className: "flex items-center justify-center gap-4"   , children: [
                    _jsx(Button, {
                      variant: "outline",
                      size: "icon",
                      onClick: () => setBillItemQty(Math.max(1, billItemQty - 1)),
 children: "−"

                    })
                    , _jsx('span', { className: "w-10 text-center text-2xl font-bold"   , children: billItemQty})
                    , _jsx(Button, {
                      variant: "outline",
                      size: "icon",
                      onClick: () =>
                        setBillItemQty(Math.min(_nullishCoalesce(_optionalChain([billItemTarget, 'optionalAccess', _18 => _18.stock]), () => ( 1)), billItemQty + 1))
                      ,
 children: "+"

                    })
                  ]})
                  , _jsxs('p', { className: "text-center text-xs text-muted-foreground"  , children: [
                    fmtMoney(billItemTarget.sellingPrice), " each · "   , billItemTarget.stock, " in stock"
                  ]})
                  , _jsxs(Button, {
                    className: "w-full",
                    onClick: () => billSession && addItemToSession(billSession, billItemTarget, null),
                    disabled: billItemTarget.stock === 0,
 children: ["Add "
                     , billItemQty, "× " , billItemTarget.name
                  ]})
                ]})
              )
            ]})
          ) : (
            _jsxs('div', { className: "max-h-72 space-y-1.5 overflow-y-auto"  , children: [
              menu.map((m) => (
                _jsxs('div', {

                  className: "flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"        ,
 children: [
                  _jsxs('div', { className: "min-w-0 flex-1" , children: [
                    _jsx('p', { className: "font-medium", children: m.name})
                    , _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
                      m.hasSizes && m.sizes.length > 0
                        ? `Sizes: ${m.sizes.map((s) => `${s.name} ${fmtMoney(s.sellingPrice)}`).join(', ')}`
                        : fmtMoney(m.sellingPrice)
                      
                      , ' · ', m.stock, " left"
                    ]})
                  ]})
                  , _jsx(Button, {
                    size: "sm",
                    variant: "outline",
                    disabled: m.stock === 0,
                    onClick: () => {
                      if (m.hasSizes && m.sizes.length > 0) {
                        setBillItemTarget(m);
                        setBillItemQty(1);
                      } else {
                        billSession && addItemToSession(billSession, m, null);
                      }
                    },
 children: 
                    _jsx(Plus, { className: "h-3.5 w-3.5" ,} )
                  })
                ]}, m.id)
              ))
              , menu.length === 0 && (
                _jsx('p', { className: "text-sm text-muted-foreground" , children: "The menu is empty — add items from the Menu tab first."

                })
              )
            ]})
          )
          , billSession && billSession.items.length > 0 && (
            _jsxs('p', { className: "text-xs text-muted-foreground" , children: ["On bill:"
               , ' '
              , billSession.items.map((i) => `${i.qty}× ${i.name}`).join(', ')
            ]})
          )
        ]})
      })

      /* Checkout dialog */
      , _jsx(Dialog, {
        open: !!checkoutSession,
        onOpenChange: () => setCheckoutSession(null),
 children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsxs(DialogTitle, { children: ["Checkout — "  , _optionalChain([checkoutSession, 'optionalAccess', _19 => _19.deviceName])]})
          })
          , checkoutSession && (
            _jsxs('div', { className: "space-y-2 text-sm" , children: [
              _jsxs('div', { className: "flex justify-between" , children: [
                _jsxs('span', { className: "text-muted-foreground", children: ["Time ("
                   , billFor(checkoutSession, now).billedMinutes, " min ×"  , ' '
                  , fmtMoney(checkoutSession.pricePerHour), "/h)"
                ]})
                , _jsx('span', { children: fmtMoney(billFor(checkoutSession, now).timeTotal)})
              ]})
              , checkoutSession.items.map((i) => (
                _jsxs('div', { className: "flex justify-between" , children: [
                  _jsxs('span', { className: "text-muted-foreground", children: [
                    i.qty, "× " , i.name
                  ]})
                  , _jsx('span', { children: fmtMoney(i.sellingPrice * i.qty)})
                ]}, `${i.itemId}-${i.sizeName}`)
              ))
              , _jsxs('div', { className: "flex justify-between border-t border-border pt-2 text-base font-bold"      , children: [
                _jsx('span', { children: "Total"})
                , _jsx('span', { className: "text-primary", children: 
                  fmtMoney(billFor(checkoutSession, now).total)
                })
              ]})
            ]})
          )
          , _jsx(DialogFooter, { children: 
            _jsxs(Button, { onClick: confirmCheckout, className: "w-full", children: [
              _jsx(Square, { className: "mr-1.5 h-4 w-4"  ,} ), " Paid — close session"
            ]})
          })
        ]})
      })

      /* Edit timer dialog */
      , _jsx(Dialog, {
        open: !!editTimerSession,
        onOpenChange: () => { setEditTimerSession(null); setEditTimerError(''); },
 children: 
        _jsxs(DialogContent, { className: "max-w-xs", children: [
          _jsx(DialogHeader, { children: 
            _jsxs(DialogTitle, { children: ["Edit Timer — "   , _optionalChain([editTimerSession, 'optionalAccess', _20 => _20.deviceName])]})
          })
          , _jsxs('div', { className: "space-y-3", children: [
            editTimerSession && (
              _jsxs('p', { className: "text-xs text-muted-foreground" , children: ["Started at "
                  , fmtTime(editTimerSession.startTime), ".", ' ', "Elapsed: "
                 , fmtClock(now - editTimerSession.startTime), "."
              ]})
            )
            , _jsxs('div', { className: "space-y-1.5", children: [
              _jsx(Label, { children: "New total duration (minutes)"   })
              , _jsx('div', { className: "grid grid-cols-5 gap-2"  , children: 
                [15, 30, 60, 90, 120].map((m) => (
                  _jsxs('button', {

                    type: "button",
                    onClick: () => setEditDuration(String(m)),
                    className: `rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                      editDuration === String(m)
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-foreground hover:bg-muted'
                    }`,
 children: [
                    m, "m"
                  ]}, m)
                ))
              })
              , _jsx(Input, {
                type: "number",
                min: "1",
                step: "1",
                value: editDuration,
                onChange: (e) => setEditDuration(e.target.value),
                placeholder: "Custom minutes" ,}
              )
            ]})
            , editTimerError && (
              _jsx('p', { className: "rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive"     , children: 
                editTimerError
              })
            )
          ]})
          , _jsx(DialogFooter, { children: 
            _jsxs(Button, { onClick: confirmEditTimer, className: "w-full", children: [
              _jsx(Pencil, { className: "mr-1 h-4 w-4"  ,} ), " Update timer"
            ]})
          })
        ]})
      })

      , _jsxs(ConfirmDialog, {
        isOpen: !!confirmTarget,
        variant: "error",
        title: "Delete Device" ,
        confirmText: "Delete",
        cancelText: "Cancel",
        onClose: () => setConfirmTarget(null),
        onConfirm: confirmRemoveDevice,
 children: ["Are you sure you want to delete "
               , _jsx('strong', { children: _optionalChain([confirmTarget, 'optionalAccess', _21 => _21.name])}), "?"
      ]})

      , _jsxs(ConfirmDialog, {
        isOpen: !!cancelSession,
        variant: "error",
        title: "Cancel Session?" ,
        confirmText: "Cancel session" ,
        cancelText: "Keep it" ,
        onClose: () => setCancelSession(null),
        onConfirm: confirmCancelSession,
 children: ["This will delete the session for "
              , _jsx('strong', { children: _optionalChain([cancelSession, 'optionalAccess', _22 => _22.deviceName])})
        , cancelSession && cancelSession.items.length > 0
          ? ` and restore ${cancelSession.items.reduce((s, i) => s + i.qty, 0)} item(s) to stock`
          : '', ". No charges will be applied."

      ]})
    ]})
  );
}

/** Live timer + bill shown on an active device card. */
function ActiveSessionBody({
  session,
  now,
  alarming,
  onDismissAlarm,
  onAddItems,
  onCheckout,
  onEditTimer,
  onCancel,
  bill,
}









) {
  const isCountdown = session.timerMode === 'countdown' && session.durationMinutes;
  const end = session.startTime + (_nullishCoalesce(session.durationMinutes, () => ( 0))) * 60000;
  const display = isCountdown ? end - now : now - session.startTime;
  const overtime = isCountdown && now > end;
  const within15 = now - session.startTime < 15 * 60000;

  return (
    _jsxs('div', { className: "mt-3 flex-1 space-y-2.5"  , children: [
      _jsxs('div', { className: "text-center", children: [
        _jsx('p', {
          className: `font-mono text-3xl font-bold tabular-nums ${
            overtime ? 'animate-pulse text-destructive' : ''
          }`,
 children: 
          overtime ? `-${fmtClock(now - end)}` : fmtClock(display)
        })
        , _jsxs('p', { className: "text-xs text-muted-foreground" , children: [
          session.customerName && `${session.customerName} · `, "started "
           , fmtTime(session.startTime)
          , isCountdown && ` · ends ${fmtTime(end)}`
        ]})
      ]})

      , alarming && (
        _jsxs(Button, {
          variant: "destructive",
          className: "w-full animate-pulse" ,
          onClick: onDismissAlarm,
 children: [
          _jsx(BellOff, { className: "mr-1.5 h-4 w-4"  ,} ), " Time's up — stop alarm"
        ]})
      )

      , _jsxs('div', { className: "flex justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs"      , children: [
        _jsxs('span', { children: ["Time "
           , fmtMoney(bill.timeTotal), " + Items "   , fmtMoney(bill.itemsT)
        ]})
        , _jsx('span', { className: "font-bold", children: fmtMoney(bill.total)})
      ]})

      , _jsxs('div', { className: `grid gap-2 ${within15 ? 'grid-cols-4' : 'grid-cols-3'}`, children: [
        _jsxs(Button, { variant: "outline", size: "sm", onClick: onAddItems, children: [
          _jsx(ShoppingCart, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Add items"
        ]})
        , isCountdown && (
          _jsxs(Button, { variant: "outline", size: "sm", onClick: onEditTimer, children: [
            _jsx(Pencil, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Timer"
          ]})
        )
        , _jsx(Button, { size: "sm", onClick: onCheckout, children: "Checkout"

        })
        , within15 && (
          _jsxs(Button, { variant: "destructive", size: "sm", onClick: onCancel, children: [
            _jsx(X, { className: "mr-1 h-3.5 w-3.5"  ,} ), " Cancel"
          ]})
        )
      ]})
    ]})
  );
}
