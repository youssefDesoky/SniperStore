import { useEffect, useMemo, useRef, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  runTransaction,
  updateDoc
} from "firebase/firestore";
import { db } from "@/config/firebase";
import useCollection from "@/hooks/useCollection";
import useShift from "@/hooks/useShift";
import useAuth from "@/hooks/useAuth";
import useNow from "@/hooks/useNow";
import ActiveSessionBody from "@/components/ActiveSessionBody";
import { startAlarm, stopAlarm } from "@/utils/alarm";
import { fmtClock, fmtMoney, fmtTime, round2, dateId } from "@/utils/format";
import PageHeader from "@/components/PageHeader";
import DevicesPageSkeleton from "@/components/skeletons/DevicesPageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  Plus,
  Trash2,
  Play,
  CheckCircle,
  Timer,
  BellRing,
  BellOff,
  ShoppingCart,
  Receipt,
  X,
  Pencil
} from "@/components/icons";
const itemsTotal = (items) => round2(items.reduce((s, i) => s + i.sellingPrice * i.qty, 0));
export default function DevicesPage() {
  const { data: devices, loading: devicesLoading } = useCollection("devices");
  const { data: allSessions, loading: sessionsLoading } = useCollection(
    "sessions",
    "startTime",
    "desc"
  );
  const { data: menu, loading: menuLoading } = useCollection("menuItems");
  const { user } = useAuth();
  const { activeShift, shifts, isOpen, loading } = useShift();
  const readOnly = !isOpen && shifts.some((s) => s.checkOut === null);
  const checkedInName = shifts.find((s) => s.checkOut === null)?.employeeName ?? "";
  const activeSessions = useMemo(
    () => allSessions.filter((s) => s.status === "active"),
    [allSessions]
  );
  const todayHistory = useMemo(
    () => allSessions.filter(
      (s) => s.status === "paid" && s.shiftId === dateId()
    ),
    [allSessions]
  );
  const now = useNow(activeSessions.length > 0);
  const alarmedRef = useRef(/* @__PURE__ */ new Set());
  const [alarmSession, setAlarmSession] = useState(null);
  useEffect(() => {
    for (const s of activeSessions) {
      if (s.timerMode !== "countdown" || !s.durationMinutes) continue;
      const end = s.startTime + s.durationMinutes * 6e4;
      if (now >= end && !alarmedRef.current.has(s.id)) {
        alarmedRef.current.add(s.id);
        setAlarmSession(s.id);
        try { startAlarm(s.id, s.deviceName); } catch {}
      }
    }
    document.title = alarmSession ? "\uD83D\uDD14 Timer ended!" : "Sniper PS";
  }, [now, activeSessions, alarmSession]);
  const dismissAlarm = () => {
    stopAlarm();
    setAlarmSession(null);
  };
  const stopTimer = async (session) => {
    if (!db) return;
    await updateDoc(doc(db, "sessions", session.id), {
      timerMode: "open",
      durationMinutes: null
    });
    dismissAlarm();
  };
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    singlePrice: "",
    isMulti: false,
    multiPrice: ""
  });
  const [deviceErrors, setDeviceErrors] = useState({});
  const saveDevice = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Device name is required";
    if (form.singlePrice === "" || Number(form.singlePrice) < 0) errs.singlePrice = "Single price is required";
    if (form.isMulti && (form.multiPrice === "" || Number(form.multiPrice) < 0)) errs.multiPrice = "Multi price is required";
    setDeviceErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db) return;
    await addDoc(collection(db, "devices"), {
      name: form.name.trim(),
      singlePricePerHour: Number(form.singlePrice) || 0,
      isMulti: form.isMulti,
      multiPricePerHour: form.isMulti ? Number(form.multiPrice) || 0 : null,
      status: "available",
      createdAt: Date.now()
    });
    setForm({ name: "", singlePrice: "", isMulti: false, multiPrice: "" });
    setFormOpen(false);
  };
  const removeDevice = async (d) => {
    if (!db) return;
    if (d.status === "active") return;
    setConfirmTarget(d);
  };
  const [confirmTarget, setConfirmTarget] = useState(null);
  const confirmRemoveDevice = async () => {
    if (!db || !confirmTarget) return;
    await deleteDoc(doc(db, "devices", confirmTarget.id));
    setConfirmTarget(null);
  };
  const [startDevice, setStartDevice] = useState(null);
  const [sessType, setSessType] = useState("single");
  const [timerMode, setTimerMode] = useState("open");
  const [duration, setDuration] = useState("60");
  const [customerName, setCustomerName] = useState("");
  const [sessionErrors, setSessionErrors] = useState({});
  const startSession = async () => {
    const errs = {};
    if (timerMode === "countdown" && (!duration || Number(duration) < 1)) errs.duration = "Duration is required";
    setSessionErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db || !startDevice || !isOpen) return;
    const pricePerHour = sessType === "multi" ? startDevice.multiPricePerHour ?? 0 : startDevice.singlePricePerHour;
    await addDoc(collection(db, "sessions"), {
      deviceId: startDevice.id,
      deviceName: startDevice.name,
      customerName: customerName.trim(),
      type: sessType,
      pricePerHour,
      timerMode,
      startTime: Date.now(),
      durationMinutes: timerMode === "countdown" ? Math.max(1, Number(duration) || 60) : null,
      items: [],
      status: "active",
      shiftId: dateId(),
      timeTotal: 0,
      itemsTotal: 0,
      total: 0,
      billedMinutes: 0,
      paidAt: null
    });
    await updateDoc(doc(db, "devices", startDevice.id), { status: "active" });
    setStartDevice(null);
    setCustomerName("");
  };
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
      const itemRef = doc(db, "menuItems", item.id);
      const sessRef = doc(db, "sessions", session.id);
      const [itemSnap, sessSnap] = await Promise.all([
        tx.get(itemRef),
        tx.get(sessRef)
      ]);
      const stock = itemSnap.data()?.stock ?? 0;
      if (stock < 1) throw new Error("Out of stock");
      const items = sessSnap.data()?.items ?? [];
      const idx = items.findIndex(
        (i) => sizeName ? `${i.itemId}__${i.sizeName}` === itemKey : i.itemId === item.id && !i.sizeName
      );
      const next = idx >= 0 ? items.map((i, n) => n === idx ? { ...i, qty: i.qty + billItemQty } : i) : [
        ...items,
        {
          itemId: item.id,
          name: itemName,
          sizeName,
          qty: billItemQty,
          sellingPrice: sp,
          purchasePrice: pp,
          additionalCosts: ac
        }
      ];
      tx.update(itemRef, { stock: stock - billItemQty });
      tx.update(sessRef, { items: next });
    });
    setBillItemTarget(null);
    setBillItemQty(1);
  };
  const [editTimerSession, setEditTimerSession] = useState(null);
  const [editDuration, setEditDuration] = useState("");
  const [editTimerMode, setEditTimerMode] = useState("edit");
  const [editTimerAddAmount, setEditTimerAddAmount] = useState("");
  const openEditTimer = (session) => {
    setEditTimerSession(session);
    setEditDuration(String(session.durationMinutes ?? 60));
    setEditTimerMode("edit");
    setEditTimerAddAmount("30");
    setEditTimerError("");
  };
  const confirmEditTimer = async () => {
    if (!db || !editTimerSession) return;
    const elapsed = (Date.now() - editTimerSession.startTime) / 6e4;
    let newDur;
    if (editTimerMode === "add") {
      const addMin = Math.max(1, Number(editTimerAddAmount) || 1);
      newDur = Math.ceil(elapsed) + addMin;
    } else {
      newDur = Math.max(1, Number(editDuration) || 1);
      if (elapsed > newDur) {
        setEditTimerError("The time entered is less than the time already elapsed.");
        return;
      }
    }
    await updateDoc(doc(db, "sessions", editTimerSession.id), {
      durationMinutes: newDur
    });
    setEditTimerSession(null);
  };
  const [editTimerError, setEditTimerError] = useState("");
  const [checkoutSession, setCheckoutSession] = useState(null);
  const billFor = (s, at) => {
    const elapsedMin = (at - s.startTime) / 6e4;
    const billedMinutes = Math.max(
      1,
      Math.ceil(
        s.timerMode === "countdown" && s.durationMinutes ? Math.min(elapsedMin, s.durationMinutes) : elapsedMin
      )
    );
    const timeTotal = round2(billedMinutes / 60 * s.pricePerHour);
    const itemsT = itemsTotal(s.items);
    return { billedMinutes, timeTotal, itemsT, total: round2(timeTotal + itemsT) };
  };
  const confirmCheckout = async () => {
    if (!db || !checkoutSession) return;
    const s = checkoutSession;
    const bill = billFor(s, Date.now());
    await updateDoc(doc(db, "sessions", s.id), {
      status: "paid",
      paidAt: Date.now(),
      billedMinutes: bill.billedMinutes,
      timeTotal: bill.timeTotal,
      itemsTotal: bill.itemsT,
      total: bill.total
    });
    await updateDoc(doc(db, "devices", s.deviceId), { status: "available" });
    if (alarmSession === s.id) dismissAlarm();
    setCheckoutSession(null);
  };
  const [cancelSession, setCancelSession] = useState(null);
  const confirmCancelSession = async () => {
    if (!db || !cancelSession) return;
    const s = cancelSession;
    await runTransaction(db, async (tx) => {
      for (const item of s.items) {
        const itemRef = doc(db, "menuItems", item.itemId);
        const snap = await tx.get(itemRef);
        if (snap.exists()) {
          const currentStock = snap.data()?.stock ?? 0;
          tx.update(itemRef, { stock: currentStock + item.qty });
        }
      }
      tx.delete(doc(db, "sessions", s.id));
    });
    await updateDoc(doc(db, "devices", s.deviceId), { status: "available" });
    if (alarmSession === s.id) dismissAlarm();
    setCancelSession(null);
  };
  const sessionFor = (deviceId) => activeSessions.find((s) => s.deviceId === deviceId);
  const gridRef = useRef(null);
  const [cardMinH, setCardMinH] = useState(void 0);
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = grid.querySelectorAll("[data-device-card]");
    let max = 0;
    cards.forEach((c) => {
      c.style.minHeight = "";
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
  if (devicesLoading) return <DevicesPageSkeleton />;
  return <div>
      <PageHeader
    title="Devices"
    subtitle="Screens, consoles & sessions"
    action={<Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Add device
          </Button>}
  />

      {!loading && !isOpen && <p className="mb-3 rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
          {readOnly ? `${checkedInName} is currently checked in. Viewing only.` : "No active shift. Check in from the Profile tab to start sessions."}
        </p>}

      {
    /* Device grid */
  }
      <div
    ref={gridRef}
    className="grid gap-3"
    style={{ gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))" }}
  >
        {devices.map((d) => {
    const session = sessionFor(d.id);
    return <div
      key={d.id}
      data-device-card
      style={{ minHeight: cardMinH ? `${cardMinH}px` : void 0 }}
      className={`flex min-w-[350px] flex-col rounded-xl border p-3 ${session ? "border-primary/50 bg-primary/5" : "border-border bg-card"}`}
    >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Single {fmtMoney(d.singlePricePerHour)}/h
                    {d.isMulti && ` \xB7 Multi ${fmtMoney(d.multiPricePerHour ?? 0)}/h`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {session && <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${session.type === "multi" ? "bg-blue-500/15 text-blue-500" : "bg-amber-500/15 text-amber-500"}`}
    >
                      {session.type === "multi" ? "MULTI" : "SINGLE"}
                    </span>}
                  <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${session ? "bg-primary/20 text-primary" : "bg-emerald-500/15 text-emerald-500"}`}
    >
                    {session ? "ACTIVE" : "FREE"}
                  </span>
                  {!session && <Button
      size="icon"
      variant="ghost"
      className="h-7 w-7 text-destructive"
      onClick={() => removeDevice(d)}
    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>}
                </div>
              </div>

              {session ? <ActiveSessionBody
      session={session}
      now={now}
      alarming={alarmSession === session.id}
      onDismissAlarm={dismissAlarm}
      onAddItems={() => setBillSession(session)}
      onCheckout={() => setCheckoutSession(session)}
      onEditTimer={() => openEditTimer(session)}
      onCancel={(s) => setCancelSession(s)}
      onStopTimer={() => stopTimer(session)}
      bill={billFor(session, now)}
      readOnly={readOnly}
      checkedInName={checkedInName}
    /> : <Button
      className="mt-auto w-full"
      variant="outline"
      disabled={!isOpen || readOnly}
      onClick={() => {
        setStartDevice(d);
        setSessType("single");
        setTimerMode("open");
        setDuration("60");
      }}
    >
                  <Play className="mr-1.5 h-4 w-4" /> Start session
                </Button>}
            </div>;
  })}
      </div>
      {devices.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">
          No devices yet. Tap "Add device" to register a screen or console.
        </p>}

      {
    /* Daily history log */
  }
      <h2 className="mb-2 mt-6 flex items-center gap-2 text-sm font-semibold">
        <Receipt className="h-4 w-4" /> Today's device history
      </h2>
      <div className="space-y-2">
        {todayHistory.map((s) => <div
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
              {s.type === "multi" ? "Multi" : "Single"} · {fmtTime(s.startTime)}{" "}
              → {fmtTime(s.paidAt)} · {s.billedMinutes} min billed
            </p>
            {s.items.length > 0 && <p className="mt-1 text-xs text-muted-foreground">
                {s.items.map((i) => `${i.qty}\xD7 ${i.name}`).join(", ")}
              </p>}
          </div>)}
        {todayHistory.length === 0 && <p className="text-xs text-muted-foreground">
            No completed sessions today.
          </p>}
      </div>

      {
    /* Add device dialog */
  }
      <Dialog open={formOpen} onOpenChange={(open) => {
        setFormOpen(open);
        if (!open) setDeviceErrors({});
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add device</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
    value={form.name}
    onChange={(e) => {
      setForm({ ...form, name: e.target.value });
      if (deviceErrors.name) setDeviceErrors({ ...deviceErrors, name: "" });
    }}
    placeholder="PS5 Screen 1, Billiard table…"
  />
              {deviceErrors.name && <p className="text-xs text-destructive">{deviceErrors.name}</p>}
            </div>
            <div className="space-y-1">
              <Label>Single mode price / hour</Label>
              <Input
    type="number"
    min="0"
    step="0.01"
    value={form.singlePrice}
    onChange={(e) => {
      setForm({ ...form, singlePrice: e.target.value });
      if (deviceErrors.singlePrice) setDeviceErrors({ ...deviceErrors, singlePrice: "" });
    }}
  />
              {deviceErrors.singlePrice && <p className="text-xs text-destructive">{deviceErrors.singlePrice}</p>}
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
    checked={form.isMulti}
    onCheckedChange={(v) => setForm({ ...form, isMulti: v === true })}
  />
              is multi (supports multi-player pricing)
            </label>
            {form.isMulti && <div className="space-y-1">
                <Label>Multi mode price / hour</Label>
                <Input
    type="number"
    min="0"
    step="0.01"
    value={form.multiPrice}
    onChange={(e) => {
      setForm({ ...form, multiPrice: e.target.value });
      if (deviceErrors.multiPrice) setDeviceErrors({ ...deviceErrors, multiPrice: "" });
    }}
  />
                {deviceErrors.multiPrice && <p className="text-xs text-destructive">{deviceErrors.multiPrice}</p>}
              </div>}
          </div>
          <DialogFooter>
            <Button onClick={saveDevice} className="w-full">
              Add device
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {
    /* Start session dialog — customer name first */
  }
      <Dialog open={!!startDevice} onOpenChange={() => {
        setStartDevice(null);
        setSessionErrors({});
      }}>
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
    variant={sessType === "single" ? "default" : "outline"}
    onClick={() => setSessType("single")}
  >
                  Single
                </Button>
                <Button
    variant={sessType === "multi" ? "default" : "outline"}
    disabled={!startDevice?.isMulti}
    onClick={() => setSessType("multi")}
  >
                  Multi
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Timer mode</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
    variant={timerMode === "open" ? "default" : "outline"}
    onClick={() => setTimerMode("open")}
  >
                  <Timer className="mr-1 h-4 w-4" /> Open
                </Button>
                <Button
    variant={timerMode === "countdown" ? "default" : "outline"}
    onClick={() => setTimerMode("countdown")}
  >
                  <BellRing className="mr-1 h-4 w-4" /> Countdown
                </Button>
              </div>
            </div>
            {timerMode === "countdown" && <div className="space-y-2">
                <Label>Duration</Label>
                <div className="grid grid-cols-5 gap-2">
                  {[15, 30, 60, 90, 120].map((m) => <button
    key={m}
    type="button"
    onClick={() => setDuration(String(m))}
    className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${duration === String(m) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
  >
                      {m}m
                    </button>)}
                </div>
                <Input
    type="number"
    min="1"
    step="1"
    value={duration}
    onChange={(e) => {
      setDuration(e.target.value);
      if (sessionErrors.duration) setSessionErrors({ ...sessionErrors, duration: "" });
    }}
    placeholder="Custom minutes"
  />
                {sessionErrors.duration && <p className="text-xs text-destructive">{sessionErrors.duration}</p>}
              </div>}
            <p className="text-xs text-muted-foreground">
              Rate:{" "}
              {fmtMoney(
    sessType === "multi" ? startDevice?.multiPricePerHour ?? 0 : startDevice?.singlePricePerHour ?? 0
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

      {
    /* Add-to-session dialog — with size picker */
  }
      <Dialog open={!!billSession} onOpenChange={() => {
    setBillSession(null);
    setBillItemTarget(null);
  }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add to session: {billSession?.deviceName}</DialogTitle>
          </DialogHeader>
          {billItemTarget ? <div className="space-y-3">
              <Button
    variant="ghost"
    size="sm"
    className="mb-0"
    onClick={() => setBillItemTarget(null)}
  >
                ← Back to menu
              </Button>
              <p className="text-sm font-medium">{billItemTarget.name}</p>
              {billItemTarget.hasSizes && billItemTarget.sizes.length > 0 && <div className="space-y-1.5">
                  <Label>Choose size</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {billItemTarget.sizes.map((s) => <button
    key={s.name}
    type="button"
    onClick={() => {
      billSession && addItemToSession(billSession, billItemTarget, s.name);
    }}
    className="rounded-lg border border-border px-2 py-2 text-xs font-semibold transition-colors hover:bg-muted"
  >
                        {s.name} ({fmtMoney(s.sellingPrice)})
                      </button>)}
                  </div>
                </div>}
              {!billItemTarget.hasSizes && <div className="space-y-2">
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
    onClick={() => setBillItemQty(Math.min(billItemTarget?.stock ?? 1, billItemQty + 1))}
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
                </div>}
            </div> : <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {menu.map((m) => <div
    key={m.id}
    className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
  >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{m.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {m.hasSizes && m.sizes.length > 0 ? `Sizes: ${m.sizes.map((s) => `${s.name} ${fmtMoney(s.sellingPrice)}`).join(", ")}` : fmtMoney(m.sellingPrice)}
                      {" \xB7 "}{m.stock} left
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
                </div>)}
              {menu.length === 0 && <p className="text-sm text-muted-foreground">
                  The menu is empty. Add items from the Menu tab first.
                </p>}
            </div>}
          {billSession && billSession.items.length > 0 && <p className="text-xs text-muted-foreground">
              On bill:{" "}
              {billSession.items.map((i) => `${i.qty}\xD7 ${i.name}`).join(", ")}
            </p>}
        </DialogContent>
      </Dialog>

      {
    /* Checkout dialog */
  }
      <Dialog
    open={!!checkoutSession}
    onOpenChange={() => setCheckoutSession(null)}
  >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Checkout: {checkoutSession?.deviceName}</DialogTitle>
          </DialogHeader>
          {checkoutSession && <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Time ({billFor(checkoutSession, now).billedMinutes} min ×{" "}
                  {fmtMoney(checkoutSession.pricePerHour)}/h)
                </span>
                <span>{fmtMoney(billFor(checkoutSession, now).timeTotal)}</span>
              </div>
              {checkoutSession.items.map((i) => <div key={`${i.itemId}-${i.sizeName}`} className="flex justify-between">
                  <span className="text-muted-foreground">
                    {i.qty}× {i.name}
                  </span>
                  <span>{fmtMoney(i.sellingPrice * i.qty)}</span>
                </div>)}
              <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
                <span>Total</span>
                <span className="text-primary">
                  {fmtMoney(billFor(checkoutSession, now).total)}
                </span>
              </div>
            </div>}
          <DialogFooter>
            <Button onClick={confirmCheckout} className="w-full">
              <CheckCircle className="mr-1.5 h-4 w-4" /> Paid, close session
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {
    /* Edit timer dialog */
  }
      <Dialog
    open={!!editTimerSession}
    onOpenChange={() => {
      setEditTimerSession(null);
      setEditTimerError("");
    }}
  >
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Timer: {editTimerSession?.deviceName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {editTimerSession && <p className="text-xs text-muted-foreground">
                Started at {fmtTime(editTimerSession.startTime)}.{" "}
                Elapsed: {fmtClock(now - editTimerSession.startTime)}.
              </p>}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => { setEditTimerMode("edit"); setEditTimerError(""); }}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${editTimerMode === "edit" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
              >
                <Pencil className="mr-1 inline h-3 w-3" /> Edit duration
              </button>
              <button
                type="button"
                onClick={() => { setEditTimerMode("add"); setEditTimerError(""); }}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${editTimerMode === "add" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
              >
                <Plus className="mr-1 inline h-3 w-3" /> Add time
              </button>
            </div>
            {editTimerMode === "edit" ? (
              <div className="space-y-1.5">
                <Label>New total duration (minutes)</Label>
                <div className="grid grid-cols-5 gap-2">
                  {[15, 30, 60, 90, 120].map((m) => <button
      key={m}
      type="button"
      onClick={() => setEditDuration(String(m))}
      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${editDuration === String(m) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
    >
                      {m}m
                    </button>)}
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
            ) : (
              <div className="space-y-1.5">
                <Label>Minutes to add</Label>
                <div className="grid grid-cols-5 gap-2">
                  {[15, 30, 60, 90, 120].map((m) => <button
      key={m}
      type="button"
      onClick={() => setEditTimerAddAmount(String(m))}
      className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors ${editTimerAddAmount === String(m) ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground hover:bg-muted"}`}
    >
                      +{m}m
                    </button>)}
                </div>
                <Input
      type="number"
      min="1"
      step="1"
      value={editTimerAddAmount}
      onChange={(e) => setEditTimerAddAmount(e.target.value)}
      placeholder="Custom minutes"
    />
              </div>
            )}
            {editTimerError && <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {editTimerError}
              </p>}
          </div>
          <DialogFooter>
            <Button onClick={confirmEditTimer} className="w-full">
              {editTimerMode === "edit" ? (
                <><Pencil className="mr-1 h-4 w-4" /> Update timer</>
              ) : (
                <><Plus className="mr-1 h-4 w-4" /> Add time</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
    isOpen={!!confirmTarget}
    variant="warning"
    title="Delete Device"
    confirmText="Delete"
    cancelText="Cancel"
    onClose={() => setConfirmTarget(null)}
    onConfirm={confirmRemoveDevice}
  >
        Are you sure you want to delete <strong>{confirmTarget?.name}</strong>?
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={!!cancelSession}
        variant="warning"
        title="Cancel Session?"
        confirmText="Cancel session"
        cancelText="Keep it"
        onClose={() => setCancelSession(null)}
        onConfirm={confirmCancelSession}
      >
        This will delete the session for <strong>{cancelSession?.deviceName}</strong>
        {cancelSession && cancelSession.items.length > 0
          ? ` and restore ${cancelSession.items.reduce((s, i) => s + i.qty, 0)} item(s) to stock`
          : ""}
        . No charges will be applied.
      </ConfirmDialog>
    </div>;
}
