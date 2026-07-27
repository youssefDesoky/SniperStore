import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime"; function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import { useRef, useState } from 'react';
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
  const fileRef = useRef(null);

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

  const uploadPhoto = async (file) => {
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
    _jsxs('div', { children: [
      _jsx(PageHeader, { title: "Profile", subtitle: "Employee & attendance"  ,} )

      /* Profile card */
      , _jsx('div', { className: "rounded-xl border border-border bg-card p-4"    , children: 
        _jsxs('div', { className: "flex items-center gap-4"  , children: [
          _jsxs('div', { className: "relative", children: [
            employee.photoURL ? (
              _jsx('img', {
                src: employee.photoURL,
                alt: employee.name,
                className: "h-20 w-20 rounded-full border border-border object-cover"     ,}
              )
            ) : (
              _jsx('div', { className: "flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary"         , children: 
                employee.name.charAt(0).toUpperCase()
              })
            )
            , _jsx('button', {
              onClick: () => _optionalChain([fileRef, 'access', _ => _.current, 'optionalAccess', _2 => _2.click, 'call', _3 => _3()]),
              className: "absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow"           ,
              'aria-label': "Change photo" ,
 children: 
              _jsx(Camera, { className: "h-3.5 w-3.5" ,} )
            })
            , _jsx('input', {
              ref: fileRef,
              type: "file",
              accept: "image/*",
              className: "hidden",
              onChange: (e) => {
                const f = _optionalChain([e, 'access', _4 => _4.target, 'access', _5 => _5.files, 'optionalAccess', _6 => _6[0]]);
                if (f) uploadPhoto(f);
              },}
            )
          ]})
          , _jsxs('div', { className: "min-w-0 flex-1" , children: [
            _jsx('p', { className: "truncate text-lg font-bold"  , children: employee.name})
            , _jsx('p', { className: "truncate text-sm text-muted-foreground"  , children: 
              employee.address || 'No address set'
            })
            , _jsx('p', { className: "truncate text-sm text-muted-foreground"  , children: 
              employee.phone || 'No phone set'
            })
          ]})
          , _jsx(Button, { size: "icon", variant: "ghost", onClick: startEdit, children: 
            _jsx(Pencil, { className: "h-4 w-4" ,} )
          })
        ]})
      })

      /* Edit profile dialog */
      , _jsx(Dialog, { open: editOpen, onOpenChange: setEditOpen, children: 
        _jsxs(DialogContent, { className: "max-w-sm", children: [
          _jsx(DialogHeader, { children: 
            _jsx(DialogTitle, { children: "Edit Profile" })
          })
          , _jsxs('div', { className: "space-y-3", children: [
            _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Name"})
              , _jsx(Input, {
                value: form.name,
                onChange: (e) => setForm({ ...form, name: e.target.value }),}
              )
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Address"})
              , _jsx(Input, {
                value: form.address,
                onChange: (e) => setForm({ ...form, address: e.target.value }),}
              )
            ]})
            , _jsxs('div', { className: "space-y-1", children: [
              _jsx(Label, { children: "Phone number" })
              , _jsx(Input, {
                type: "tel",
                value: form.phone,
                onChange: (e) => setForm({ ...form, phone: e.target.value }),}
              )
            ]})
          ]})
          , _jsx(DialogFooter, { children: 
            _jsx(Button, { onClick: saveProfile, disabled: busy, className: "w-full", children: "Save"

            })
          })
        ]})
      })

      /* Attendance card */
      , _jsxs('div', { className: "mt-4 rounded-xl border border-border bg-card p-4"     , children: [
        _jsx('h2', { className: "mb-2 text-sm font-semibold"  , children: "Attendance"})

        , shift ? (
          _jsxs('div', { className: "mb-3 space-y-1 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground"       , children: [
            _jsxs('p', { children: [
              shift.employeeName, " · checked in "    , fmtDateTime(shift.checkIn)
            ]})
            , shift.checkOut && _jsxs('p', { children: ["Checked out "  , fmtDateTime(shift.checkOut)]})
            , _jsxs('p', { className: "flex items-center gap-1"  , children: [
              _jsx(MapPin, { className: "h-3 w-3" ,} )
              , shift.checkInLocation.latitude.toFixed(5), ",", ' '
              , shift.checkInLocation.longitude.toFixed(5)
            ]})
          ]})
        ) : (
          _jsx('p', { className: "mb-3 text-xs text-muted-foreground"  , children: "No one has checked in today."

          })
        )

        , error && (
          _jsx('p', { className: "mb-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"      , children: 
            error
          })
        )
        , info && (
          _jsx('p', { className: "mb-2 rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500"      , children: 
            info
          })
        )

        , iAmIn ? (
          _jsxs('div', { className: "flex flex-col items-center gap-3"   , children: [
            _jsx('button', {
              disabled: busy,
              onClick: checkOut,
              className: "flex h-28 w-28 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg shadow-destructive/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"             ,
 children: 
              busy ? (
                _jsx(Loader2, { className: "h-10 w-10 animate-spin"  ,} )
              ) : (
                _jsx(LogOutIcon, { className: "h-10 w-10" ,} )
              )
            })
            , _jsx('span', { className: "text-sm font-medium text-destructive"  , children: "Check-Out"})
          ]})
        ) : (
          _jsxs('div', { className: "flex flex-col items-center gap-3"   , children: [
            _jsx('button', {
              disabled: busy || Boolean(someoneElseIn),
              onClick: checkIn,
              className: "flex h-28 w-28 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"             ,
 children: 
              busy ? (
                _jsx(Loader2, { className: "h-10 w-10 animate-spin"  ,} )
              ) : (
                _jsx(LogInIcon, { className: "h-10 w-10" ,} )
              )
            })
            , _jsx('span', { className: "text-sm font-medium text-foreground"  , children: 
              someoneElseIn ? 'Checked in by another employee' : 'Check-In'
            })
          ]})
        )
        , someoneElseIn && (
          _jsx('p', { className: "mt-2 text-center text-xs text-destructive"   , children: "Another employee is already checked in for today."

          })
        )
        , _jsxs('p', { className: "mt-2 text-center text-[11px] text-muted-foreground"   , children: ["Check-in requires GPS within "
              , ALLOWED_RADIUS_METERS, " m of the venue."
        ]})
      ]})

      , _jsx(Button, {
        variant: "outline",
        className: "mt-4 w-full" ,
        onClick: () => logout(),
 children: "Sign out"

      })
    ]})
  );
}
