import { useEffect, useMemo, useRef, useState } from 'react';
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
import { fmtClock, fmtMoney, fmtTime, round2, dateId } from '@/lib/format';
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
import type {
  Device,
  Session,
  SessionItem,
  SessionType,
  MenuItem,
  TimerMode,
} from '@/types';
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
function useNow(active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    if (!active) {
      workerRef.current?.terminate();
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

const itemsTotal = (items: SessionItem[]) =>
  round2(items.reduce((s, i) => s + i.sellingPrice * i.qty, 0));

export default function DevicesPage() {
  const { data: devices } = useCollection<Device>('devices');
  const { data: allSessions } = useCollection<Session>(
    'sessions',
    'startTime',
    'desc',
  );
  const { data: menu } = useCollection<MenuItem>('menuItems');
  const { shift, isOpen } = useShift();

  const activeSessions = useMemo(
    () => allSessions.filter((s) => s.status === 'active'),
    [allSessions],
  );
  const todayHistory = useMemo(
    () =>
      allSessions.filter(
        (s) => s.status === 'paid' && s.shiftId === dateId(),
      ),
    [allSessions],
  );

  const now = useNow(activeSessions.length > 0);
  const alarmedRef = useRef<Set<string>>(new Set());
  const [alarmSession, setAlarmSession] = useState<string | null>(null);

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

  const removeDevice = async (d: Device) => {
    if (!db) return;
    if (d.status === 'active') return;
    setConfirmTarget(d);
  };

  const [confirmTarget, setConfirmTarget] = useState<Device | null>(null);

  const confirmRemoveDevice = async () => {
    if (!db || !confirmTarget) return;
    await deleteDoc(doc(db, 'devices', confirmTarget.id));
    setConfirmTarget(null);
  };

  // ---------- start session ----------
  const [startDevice, setStartDevice] = useState<Device | null>(null);
  const [sessType, setSessType] = useState<SessionType>('single');
  const [timerMode, setTimerMode] = useState<TimerMode>('open');
  const [duration, setDuration] = useState('60');
  const [customerName, setCustomerName] = useState('');

  const startSession = async () => {
    if (!db || !startDevice || !shift) return;
    const pricePerHour =
      sessType === 'multi'
        ? (startDevice.multiPricePerHour ?? 0)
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
  const [billSession, setBillSession] = useState<Session | null>(null);
  const [billItemTarget, setBillItemTarget] = useState<MenuItem | null>(null);
  const [billItemQty, setBillItemQty] = useState(1);

  const addItemToSession = async (session: Session, item: MenuItem, sizeName: string | null) => {
    if (!db) return;
    const size = sizeName && item.hasSizes ? item.sizes.find((s) => s.name === sizeName) : null;
    const sp = size ? size.sellingPrice : item.sellingPrice;
    const pp = size ? size.purchasePrice : item.purchasePrice;
    const ac = size ? size.additionalCosts : item.additionalCosts;
    const itemName = size ? `${item.name} (${size.name})` : item.name;
    const itemKey = size ? `${item.id}__${size.name}` : item.id;
    await runTransaction(db, async (tx) => {
      const itemRef = doc(db!, 'menuItems', item.id);
      const sessRef = doc(db!, 'sessions', session.id);
      const [itemSnap, sessSnap] = await Promise.all([
        tx.get(itemRef),
        tx.get(sessRef),
      ]);
      const stock = (itemSnap.data()?.stock ?? 0) as number;
      if (stock < 1) throw new Error('Out of stock');
      const items = (sessSnap.data()?.items ?? []) as SessionItem[];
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
  const [editTimerSession, setEditTimerSession] = useState<Session | null>(null);
  const [editDuration, setEditDuration] = useState('');

  const openEditTimer = (session: Session) => {
    setEditTimerSession(session);
    setEditDuration(String(session.durationMinutes ?? 60));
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
  const [checkoutSession, setCheckoutSession] = useState<Session | null>(null);

  const billFor = (s: Session, at: number) => {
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

  const sessionFor = (deviceId: string) =>
    activeSessions.find((s) => s.deviceId === deviceId);

  const gridRef = useRef<HTMLDivElement>(null);
  const [cardMinH, setCardMinH] = useState<number | undefined>(undefined);

  // Re-measure whenever devices or sessions change
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = grid.querySelectorAll<HTMLElement>('[data-device-card]');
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
    <div>
      <PageHeader
        title="Devices"
        subtitle="Screens, consoles & sessions"
        action={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Add device
          </Button>
        }
      />

      {!isOpen && (
        <p className="mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          No active shift — check in from the Profile tab to start sessions.
        </p>
      )}

      {/* Device grid */}
      <div
        ref={gridRef}
        className="grid gap-3"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}
      >
        {devices.map((d) => {
          const session = sessionFor(d.id);
          return (
            <div
              key={d.id}
              data-device-card
              style={{ minHeight: cardMinH ? `${cardMinH}px` : undefined }}
              className={`flex min-w-[350px] flex-col rounded-xl border p-3 ${
                session
                  ? 'border-primary/50 bg-primary/5'
                  : 'border-border bg-card'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Single {fmtMoney(d.singlePricePerHour)}/h
                    {d.isMulti &&
                      ` · Multi ${fmtMoney(d.multiPricePerHour ?? 0)}/h`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {session && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        session.type === 'multi'
                          ? 'bg-blue-500/15 text-blue-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {session.type === 'multi' ? 'MULTI' : 'SINGLE'}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      session
                        ? 'bg-primary/20 text-primary'
                        : 'bg-emerald-500/15 text-emerald-500'
                    }`}
                  >
                    {session ? 'ACTIVE' : 'FREE'}
                  </span>
                  {!session && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-destructive"
                      onClick={() => removeDevice(d)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {session ? (
                <ActiveSessionBody
                  session={session}
                  now={now}
                  alarming={alarmSession === session.id}
                  onDismissAlarm={dismissAlarm}
                  onAddItems={() => setBillSession(session)}
                  onCheckout={() => setCheckoutSession(session)}
                  onEditTimer={() => openEditTimer(session)}
                  bill={billFor(session, now)}
                />
              ) : (
                <Button
                  className="mt-auto w-full"
                  variant="outline"
                  disabled={!isOpen}
                  onClick={() => {
                    setStartDevice(d);
                    setSessType('single');
                    setTimerMode('open');
                    setDuration('60');
                  }}
                >
                  <Play className="mr-1.5 h-4 w-4" /> Start session
                </Button>
              )}
            </div>
          );
        })}
      </div>
      {devices.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No devices yet. Tap "Add device" to register a screen or console.
        </p>
      )}

      {/* Daily history log */}
      <h2 className="mb-2 mt-6 flex items-center gap-2 text-sm font-semibold">
        <Receipt className="h-4 w-4" /> Today's device history
      </h2>
      <div className="space-y-2">
        {todayHistory.map((s) => (
          <div
            key={s.id}
            className="rounded-lg border border-border bg-card p-3 text-sm"
          >
            <div className="flex justify-between">
              <span className="font-medium">{s.deviceName}</span>
              <span className="font-semibold text-primary">
                {fmtMoney(s.total)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {s.type === 'multi' ? 'Multi' : 'Single'} · {fmtTime(s.startTime)}{' '}
              → {fmtTime(s.paidAt)} · {s.billedMinutes} min billed
            </p>
            {s.items.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {s.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
              </p>
            )}
          </div>
        ))}
        {todayHistory.length === 0 && (
          <p className="text-xs text-muted-foreground">
            No completed sessions today.
          </p>
        )}
      </div>

      {/* Add device dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add device</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="PS5 Screen 1, Billiard table…"
              />
            </div>
            <div className="space-y-1">
              <Label>Single mode price / hour</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.singlePrice}
                onChange={(e) =>
                  setForm({ ...form, singlePrice: e.target.value })
                }
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.isMulti}
                onCheckedChange={(v) =>
                  setForm({ ...form, isMulti: v === true })
                }
              />
              is multi (supports multi-player pricing)
            </label>
            {form.isMulti && (
              <div className="space-y-1">
                <Label>Multi mode price / hour</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.multiPrice}
                  onChange={(e) =>
                    setForm({ ...form, multiPrice: e.target.value })
                  }
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button onClick={saveDevice} className="w-full">
              Add device
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Start session dialog — customer name first */}
      <Dialog open={!!startDevice} onOpenChange={() => setStartDevice(null)}>
        <DialogContent className="max-w-sm" showCloseButton={false}>
          <div className="relative flex items-start gap-3 pt-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
              <Play className="h-6 w-6 text-primary" />
            </div>
            <div className="min-w-0 flex-1 text-left">
              <DialogTitle className="text-lg">Start Session</DialogTitle>
              <p className="text-sm text-muted-foreground">{startDevice?.name}</p>
            </div>
            <button
              onClick={() => setStartDevice(null)}
              className="absolute right-0 top-0 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Customer name</Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Session type</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={sessType === 'single' ? 'default' : 'outline'}
                  onClick={() => setSessType('single')}
                >
                  Single
                </Button>
                <Button
                  variant={sessType === 'multi' ? 'default' : 'outline'}
                  disabled={!startDevice?.isMulti}
                  onClick={() => setSessType('multi')}
                >
                  Multi
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Timer mode</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={timerMode === 'open' ? 'default' : 'outline'}
                  onClick={() => setTimerMode('open')}
                >
                  <Timer className="mr-1 h-4 w-4" /> Open
                </Button>
                <Button
                  variant={timerMode === 'countdown' ? 'default' : 'outline'}
                  onClick={() => setTimerMode('countdown')}
                >
                  <BellRing className="mr-1 h-4 w-4" /> Countdown
                </Button>
              </div>
            </div>
            {timerMode === 'countdown' && (
              <div className="space-y-2">
                <Label>Duration</Label>
                <div className="grid grid-cols-5 gap-2">
                  {[15, 30, 60, 90, 120].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDuration(String(m))}
                      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                        duration === String(m)
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-foreground hover:bg-muted'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="Custom minutes"
                />
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Rate:{' '}
              {fmtMoney(
                sessType === 'multi'
                  ? (startDevice?.multiPricePerHour ?? 0)
                  : (startDevice?.singlePricePerHour ?? 0),
              )}
              /hour
            </p>
          </div>
          <DialogFooter>
            <Button onClick={startSession} className="w-full">
              <Play className="mr-1.5 h-4 w-4" /> Start
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add-to-session dialog — with size picker */}
      <Dialog open={!!billSession} onOpenChange={() => { setBillSession(null); setBillItemTarget(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add to session — {billSession?.deviceName}</DialogTitle>
          </DialogHeader>
          {billItemTarget ? (
            <div className="space-y-3">
              <Button
                variant="ghost"
                size="sm"
                className="mb-0"
                onClick={() => setBillItemTarget(null)}
              >
                ← Back to menu
              </Button>
              <p className="text-sm font-medium">{billItemTarget.name}</p>
              {billItemTarget.hasSizes && billItemTarget.sizes.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Choose size</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {billItemTarget.sizes.map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => {
                          billSession && addItemToSession(billSession, billItemTarget, s.name);
                        }}
                        className="rounded-lg border border-border px-2 py-2 text-xs font-semibold transition-colors hover:bg-muted"
                      >
                        {s.name} — {fmtMoney(s.sellingPrice)}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!billItemTarget.hasSizes && (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-4">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setBillItemQty(Math.max(1, billItemQty - 1))}
                    >
                      −
                    </Button>
                    <span className="w-10 text-center text-2xl font-bold">{billItemQty}</span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        setBillItemQty(Math.min(billItemTarget?.stock ?? 1, billItemQty + 1))
                      }
                    >
                      +
                    </Button>
                  </div>
                  <p className="text-center text-xs text-muted-foreground">
                    {fmtMoney(billItemTarget.sellingPrice)} each · {billItemTarget.stock} in stock
                  </p>
                  <Button
                    className="w-full"
                    onClick={() => billSession && addItemToSession(billSession, billItemTarget, null)}
                    disabled={billItemTarget.stock === 0}
                  >
                    Add {billItemQty}× {billItemTarget.name}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {menu.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.hasSizes && m.sizes.length > 0
                        ? `Sizes: ${m.sizes.map((s) => `${s.name} ${fmtMoney(s.sellingPrice)}`).join(', ')}`
                        : fmtMoney(m.sellingPrice)
                      }
                      {' · '}{m.stock} left
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={m.stock === 0}
                    onClick={() => {
                      if (m.hasSizes && m.sizes.length > 0) {
                        setBillItemTarget(m);
                        setBillItemQty(1);
                      } else {
                        billSession && addItemToSession(billSession, m, null);
                      }
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
              {menu.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  The menu is empty — add items from the Menu tab first.
                </p>
              )}
            </div>
          )}
          {billSession && billSession.items.length > 0 && (
            <p className="text-xs text-muted-foreground">
              On bill:{' '}
              {billSession.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
            </p>
          )}
        </DialogContent>
      </Dialog>

      {/* Checkout dialog */}
      <Dialog
        open={!!checkoutSession}
        onOpenChange={() => setCheckoutSession(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Checkout — {checkoutSession?.deviceName}</DialogTitle>
          </DialogHeader>
          {checkoutSession && (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Time ({billFor(checkoutSession, now).billedMinutes} min ×{' '}
                  {fmtMoney(checkoutSession.pricePerHour)}/h)
                </span>
                <span>{fmtMoney(billFor(checkoutSession, now).timeTotal)}</span>
              </div>
              {checkoutSession.items.map((i) => (
                <div key={`${i.itemId}-${i.sizeName}`} className="flex justify-between">
                  <span className="text-muted-foreground">
                    {i.qty}× {i.name}
                  </span>
                  <span>{fmtMoney(i.sellingPrice * i.qty)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                <span>Total</span>
                <span className="text-primary">
                  {fmtMoney(billFor(checkoutSession, now).total)}
                </span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={confirmCheckout} className="w-full">
              <Square className="mr-1.5 h-4 w-4" /> Paid — close session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit timer dialog */}
      <Dialog
        open={!!editTimerSession}
        onOpenChange={() => { setEditTimerSession(null); setEditTimerError(''); }}
      >
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Edit Timer — {editTimerSession?.deviceName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {editTimerSession && (
              <p className="text-xs text-muted-foreground">
                Started at {fmtTime(editTimerSession.startTime)}.{' '}
                Elapsed: {fmtClock(now - editTimerSession.startTime)}.
              </p>
            )}
            <div className="space-y-1.5">
              <Label>New total duration (minutes)</Label>
              <div className="grid grid-cols-5 gap-2">
                {[15, 30, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEditDuration(String(m))}
                    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${
                      editDuration === String(m)
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-card text-foreground hover:bg-muted'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <Input
                type="number"
                min="1"
                step="1"
                value={editDuration}
                onChange={(e) => setEditDuration(e.target.value)}
                placeholder="Custom minutes"
              />
            </div>
            {editTimerError && (
              <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {editTimerError}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button onClick={confirmEditTimer} className="w-full">
              <Pencil className="mr-1 h-4 w-4" /> Update timer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        isOpen={!!confirmTarget}
        variant="error"
        title="Delete Device"
        confirmText="Delete"
        cancelText="Cancel"
        onClose={() => setConfirmTarget(null)}
        onConfirm={confirmRemoveDevice}
      >
        Are you sure you want to delete <strong>{confirmTarget?.name}</strong>?
      </ConfirmDialog>
    </div>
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
  bill,
}: {
  session: Session;
  now: number;
  alarming: boolean;
  onDismissAlarm: () => void;
  onAddItems: () => void;
  onCheckout: () => void;
  onEditTimer: () => void;
  bill: { billedMinutes: number; timeTotal: number; itemsT: number; total: number };
}) {
  const isCountdown = session.timerMode === 'countdown' && session.durationMinutes;
  const end = session.startTime + (session.durationMinutes ?? 0) * 60000;
  const display = isCountdown ? end - now : now - session.startTime;
  const overtime = isCountdown && now > end;

  return (
    <div className="mt-3 flex-1 space-y-2.5">
      <div className="text-center">
        <p
          className={`font-mono text-3xl font-bold tabular-nums ${
            overtime ? 'animate-pulse text-destructive' : ''
          }`}
        >
          {overtime ? `-${fmtClock(now - end)}` : fmtClock(display)}
        </p>
        <p className="text-xs text-muted-foreground">
          {session.customerName && `${session.customerName} · `}
          started {fmtTime(session.startTime)}
          {isCountdown && ` · ends ${fmtTime(end)}`}
        </p>
      </div>

      {alarming && (
        <Button
          variant="destructive"
          className="w-full animate-pulse"
          onClick={onDismissAlarm}
        >
          <BellOff className="mr-1.5 h-4 w-4" /> Time's up — stop alarm
        </Button>
      )}

      <div className="flex justify-between rounded-lg bg-muted/60 px-3 py-1.5 text-xs">
        <span>
          Time {fmtMoney(bill.timeTotal)} + Items {fmtMoney(bill.itemsT)}
        </span>
        <span className="font-bold">{fmtMoney(bill.total)}</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" size="sm" onClick={onAddItems}>
          <ShoppingCart className="mr-1 h-3.5 w-3.5" /> Add items
        </Button>
        {isCountdown && (
          <Button variant="outline" size="sm" onClick={onEditTimer}>
            <Pencil className="mr-1 h-3.5 w-3.5" /> Timer
          </Button>
        )}
        <Button size="sm" onClick={onCheckout}>
          Checkout
        </Button>
      </div>
    </div>
  );
}
