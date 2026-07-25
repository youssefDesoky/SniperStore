import { useRef, useState } from 'react';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useShift } from '@/hooks/useShift';
import { dateId, fmtDateTime } from '@/lib/format';
import {
  geoErrorMessage,
  getCurrentPosition,
  haversineMeters,
} from '@/lib/geo';
import { TARGET_LOCATION, ALLOWED_RADIUS_METERS } from '@/types';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  MapPin,
  Camera,
  Loader2,
  Pencil,
} from '@/components/icons';

export default function ProfilePage() {
  const { employee, logout, refreshEmployee } = useAuth();
  const { shift, isOpen } = useShift();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  // ---------- profile editing ----------
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: '', address: '', phone: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  const startEdit = () => {
    if (!employee) return;
    setForm({
      name: employee.name,
      address: employee.address,
      phone: employee.phone,
    });
    setEditOpen(true);
  };

  const saveProfile = async () => {
    if (!db || !employee) return;
    setBusy(true);
    await setDoc(
      doc(db, 'employees', employee.uid),
      {
        name: form.name.trim() || employee.name,
        address: form.address.trim(),
        phone: form.phone.trim(),
      },
      { merge: true },
    );
    await refreshEmployee();
    setEditOpen(false);
    setBusy(false);
  };

  const uploadPhoto = async (file: File) => {
    if (!storage || !db || !employee) return;
    setBusy(true);
    try {
      const r = ref(storage, `avatars/${employee.uid}`);
      await uploadBytes(r, file);
      const photoURL = await getDownloadURL(r);
      await setDoc(doc(db, 'employees', employee.uid), { photoURL }, { merge: true });
      await refreshEmployee();
    } finally {
      setBusy(false);
    }
  };

  // ---------- attendance ----------

  /**
   * Check-in rules enforced here (and mirrored in firestore.rules):
   *  1. One attendance doc per day (id = local date). If it exists and
   *     belongs to a different employee → hard block.
   *  2. The device's GPS position must be within ALLOWED_RADIUS_METERS
   *     of TARGET_LOCATION.
   */
  const checkIn = async () => {
    if (!db || !employee) return;
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const today = dateId();
      const attRef = doc(db, 'attendance', today);
      const existing = await getDoc(attRef);
      if (existing.exists()) {
        const data = existing.data();
        if (data.employeeId !== employee.uid) {
          setError('Another employee is already checked in for today.');
          return;
        }
        if (data.checkOut === null) {
          setError('You are already checked in.');
          return;
        }
      }

      setInfo('Verifying your location…');
      const pos = await getCurrentPosition();
      const { latitude, longitude } = pos.coords;
      const distance = haversineMeters(
        latitude,
        longitude,
        TARGET_LOCATION.latitude,
        TARGET_LOCATION.longitude,
      );
      if (distance > ALLOWED_RADIUS_METERS) {
        setError(
          `You are ${Math.round(distance)} m away from the venue. Check-in is only allowed within ${ALLOWED_RADIUS_METERS} m.`,
        );
        return;
      }

      await setDoc(attRef, {
        employeeId: employee.uid,
        employeeName: employee.name,
        checkIn: Date.now(),
        checkOut: null,
        checkInLocation: { latitude, longitude },
      });
      setInfo(`Checked in — ${Math.round(distance)} m from venue. Shift started.`);
    } catch (e) {
      setError(geoErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const checkOut = async () => {
    if (!db || !shift) return;
    setBusy(true);
    setError('');
    setInfo('');
    try {
      await updateDoc(doc(db, 'attendance', shift.id), {
        checkOut: Date.now(),
      });
      setInfo('Checked out. Shift closed — see Statistics for the summary.');
    } finally {
      setBusy(false);
    }
  };

  // The button state is derived from the attendance doc, not the user, so
  // every employee sees the same truth.
  const someoneElseIn =
    isOpen && shift && employee && shift.employeeId !== employee.uid;
  const iAmIn = isOpen && shift && employee && shift.employeeId === employee.uid;

  if (!employee) return null;

  return (
    <div>
      <PageHeader title="Profile" subtitle="Employee & attendance" />

      {/* Profile card */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            {employee.photoURL ? (
              <img
                src={employee.photoURL}
                alt={employee.name}
                className="h-20 w-20 rounded-full border border-border object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary">
                {employee.name.charAt(0).toUpperCase()}
              </div>
            )}
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow"
              aria-label="Change photo"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadPhoto(f);
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{employee.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {employee.address || 'No address set'}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {employee.phone || 'No phone set'}
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={startEdit}>
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Edit profile dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Address</Label>
              <Input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>Phone number</Label>
              <Input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={saveProfile} disabled={busy} className="w-full">
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Attendance card */}
      <div className="mt-4 rounded-xl border border-border bg-card p-4">
        <h2 className="mb-2 text-sm font-semibold">Attendance</h2>

        {shift ? (
          <div className="mb-3 space-y-1 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <p>
              {shift.employeeName} · checked in {fmtDateTime(shift.checkIn)}
            </p>
            {shift.checkOut && <p>Checked out {fmtDateTime(shift.checkOut)}</p>}
            <p className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {shift.checkInLocation.latitude.toFixed(5)},{' '}
              {shift.checkInLocation.longitude.toFixed(5)}
            </p>
          </div>
        ) : (
          <p className="mb-3 text-xs text-muted-foreground">
            No one has checked in today.
          </p>
        )}

        {error && (
          <p className="mb-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        {info && (
          <p className="mb-2 rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500">
            {info}
          </p>
        )}

        {iAmIn ? (
          <div className="flex flex-col items-center gap-3">
            <button
              disabled={busy}
              onClick={checkOut}
              className="flex h-28 w-28 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg shadow-destructive/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-10 w-10 animate-spin" />
              ) : (
                <LogOutIcon className="h-10 w-10" />
              )}
            </button>
            <span className="text-sm font-medium text-destructive">Check-Out</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <button
              disabled={busy || Boolean(someoneElseIn)}
              onClick={checkIn}
              className="flex h-28 w-28 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-10 w-10 animate-spin" />
              ) : (
                <LogInIcon className="h-10 w-10" />
              )}
            </button>
            <span className="text-sm font-medium text-foreground">
              {someoneElseIn ? 'Checked in by another employee' : 'Check-In'}
            </span>
          </div>
        )}
        {someoneElseIn && (
          <p className="mt-2 text-center text-xs text-destructive">
            Another employee is already checked in for today.
          </p>
        )}
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Check-in requires GPS within {ALLOWED_RADIUS_METERS} m of the venue.
        </p>
      </div>

      <Button
        variant="outline"
        className="mt-4 w-full"
        onClick={() => logout()}
      >
        Sign out
      </Button>
    </div>
  );
}
