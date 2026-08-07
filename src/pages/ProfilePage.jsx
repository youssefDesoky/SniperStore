import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from "firebase/firestore";
import { db } from "@/config/firebase";
import useAuth from "@/hooks/useAuth";
import useShift from "@/hooks/useShift";
import useOnlineStatus from "@/hooks/useOnlineStatus";
import { dateId, fmtDateTime } from "@/utils/format";
import {
  geoErrorMessage,
  getCurrentPosition,
  haversineMeters
} from "@/utils/geo";
import { TARGET_LOCATION, ALLOWED_RADIUS_METERS } from "@/types";
import PageHeader from "@/components/PageHeader";
import ProfilePageSkeleton from "@/components/skeletons/ProfilePageSkeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import {
  LogIn as LogInIcon,
  LogOut as LogOutIcon,
  MapPin,
  Camera,
  Loader2,
  Pencil,
  Gamepad2
} from "@/components/icons";
export default function ProfilePage() {
  const navigate = useNavigate();
  const { employee, logout, refreshEmployee } = useAuth();
  const { activeShift, shifts, isOpen, loading: shiftLoading } = useShift();
  const { isOnline } = useOnlineStatus();
  const [busy, setBusy] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", phone: "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [resultOpen, setResultOpen] = useState(false);
  const [result, setResult] = useState({ type: "success", message: "" });
  const fileRef = useRef(null);
  const startEdit = () => {
    if (!employee) return;
    setForm({
      name: employee.name,
      address: employee.address,
      phone: employee.phone
    });
    setProfileErrors({});
    setEditOpen(true);
  };
  const saveProfile = async () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Name is required";
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;
    if (!db || !employee) return;
    setBusy(true);
    await setDoc(
      doc(db, "employees", employee.uid),
      {
        name: form.name.trim() || employee.name,
        address: form.address.trim(),
        phone: form.phone.trim()
      },
      { merge: true }
    );
    await refreshEmployee();
    setEditOpen(false);
    setBusy(false);
  };
  const showResult = (type, message) => {
    setResult({ type, message });
    setResultOpen(true);
  };
  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX = 256;
          let w = img.width;
          let h = img.height;
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else { w = Math.round(w * MAX / h); h = MAX; }
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };
  const uploadPhoto = async (file) => {
    if (!db || !employee) return;
    setBusy(true);
    try {
      const photoURL = await compressImage(file);
      await setDoc(doc(db, "employees", employee.uid), { photoURL }, { merge: true });
      await refreshEmployee();
      showResult("success", "Profile photo updated.");
    } catch (e) {
      console.error("Upload failed:", e);
      showResult("error", "Failed to upload photo: " + (e.message || "Unknown error"));
    } finally {
      setBusy(false);
    }
  };
  const checkIn = async () => {
    if (!navigator.onLine) {
      showResult("error", "Check-in requires an internet connection. Please connect to the internet and try again.");
      return;
    }
    if (!db || !employee) return;
    setBusy(true);
    try {
      const today = dateId();
      const colRef = collection(db, "attendance", today, "shifts");
      // Check if ANY employee is currently checked in (checkOut === null)
      const activeQ = query(colRef, where("checkOut", "==", null));
      const activeSnap = await getDocs(activeQ);
      if (!activeSnap.empty) {
        const activeDoc = activeSnap.docs[0].data();
        if (activeDoc.employeeId === employee.uid) {
          showResult("error", "You are already checked in.");
          return;
        }
        showResult("error", `${activeDoc.employeeName} is currently checked in. Please wait for them to check out.`);
        return;
      }
      // GPS check
      const pos = await getCurrentPosition();
      const { latitude, longitude } = pos.coords;
      const distance = haversineMeters(
        latitude,
        longitude,
        TARGET_LOCATION.latitude,
        TARGET_LOCATION.longitude
      );
      if (distance > ALLOWED_RADIUS_METERS) {
        showResult(
          "error",
          `You are ${Math.round(distance)} m away from the venue. Check-in is only allowed within ${ALLOWED_RADIUS_METERS} m.`
        );
        return;
      }
      // Create new shift document in subcollection
      await addDoc(colRef, {
        employeeId: employee.uid,
        employeeName: employee.name,
        checkIn: Date.now(),
        checkOut: null,
        checkInLocation: { latitude, longitude }
      });
      showResult("success", `Checked in. ${Math.round(distance)} m from venue. Shift started.`);
    } catch (e) {
      console.error("[checkIn] error:", e);
      showResult("error", geoErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  const checkOut = async () => {
    if (!navigator.onLine) {
      showResult("error", "Check-out requires an internet connection. Please connect to the internet and try again.");
      return;
    }
    if (!db || !activeShift) return;
    setBusy(true);
    try {
      const today = dateId();
      await updateDoc(doc(db, "attendance", today, "shifts", activeShift.id), {
        checkOut: Date.now()
      });
      showResult("success", "Checked out. Shift closed. See Statistics for the summary.");
    } catch (e) {
      showResult("error", e.message || "Failed to check out.");
    } finally {
      setBusy(false);
    }
  };
  // Someone else is checked in if any shift has checkOut === null and belongs to another employee
  const anyoneCheckedIn = shifts.some((s) => s.checkOut === null);
  const someoneElseIn = anyoneCheckedIn && !isOpen;
  const activeEmployeeName = shifts.find((s) => s.checkOut === null)?.employeeName ?? "";
  const iAmIn = isOpen;
  if (!employee) return <ProfilePageSkeleton />;
  return <div>
      <PageHeader title="Profile" subtitle="Employee & attendance" />

      {/* Profile card */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            {employee.photoURL ? <img
    src={employee.photoURL}
    alt={employee.name}
    className="h-20 w-20 rounded-full border border-border object-cover"
  /> : <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-2xl font-bold text-primary">
                {employee.name.charAt(0).toUpperCase()}
          </div>}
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
      e.target.value = "";
    }}
  />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold">{employee.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {employee.address || "No address set"}
            </p>
            <p className="truncate text-sm text-muted-foreground">
              {employee.phone || "No phone set"}
            </p>
          </div>
          <Button size="icon" variant="ghost" onClick={startEdit}>
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Edit profile dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => {
        setEditOpen(open);
        if (!open) setProfileErrors({});
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name</Label>
              <Input
    value={form.name}
    onChange={(e) => {
      setForm({ ...form, name: e.target.value });
      if (profileErrors.name) setProfileErrors({ ...profileErrors, name: "" });
    }}
  />
              {profileErrors.name && <p className="text-xs text-destructive">{profileErrors.name}</p>}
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

        {/* Today's shifts list */}
        {shifts.length > 0 && <div className="mb-3 space-y-1.5">
            {shifts.map((s) => <div
    key={s.id}
    className={`rounded-lg px-3 py-2 text-xs ${s.checkOut === null && s.employeeId === employee.uid ? "bg-primary/10 border border-primary/30" : "bg-muted/50"}`}
  >
              <p className="font-medium">{s.employeeName}</p>
              <p className="flex items-center gap-2 text-muted-foreground">
                <LogInIcon className="h-3 w-3" /> {fmtDateTime(s.checkIn)}
                <LogOutIcon className="ml-1 h-3 w-3" />{" "}
                {s.checkOut ? fmtDateTime(s.checkOut) : "\u2014"}
              </p>
              <p className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {s.checkInLocation.latitude.toFixed(5)},{" "}
                {s.checkInLocation.longitude.toFixed(5)}
              </p>
            </div>)}
          </div>}

        {!shiftLoading && shifts.length === 0 && <p className="mb-3 text-xs text-muted-foreground">
            No one has checked in today.
          </p>}

        {!shiftLoading && (iAmIn ? <div className="flex flex-col items-center gap-3">
            <button
    disabled={busy || !isOnline}
    onClick={checkOut}
    className="flex h-28 w-28 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg shadow-destructive/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
    title={!isOnline ? "Internet connection required to check out" : ""}
  >
              {busy ? <Loader2 className="h-10 w-10 animate-spin" /> : <LogOutIcon className="h-10 w-10" />}
            </button>
            <span className="text-sm font-medium text-destructive">
              {!isOnline ? "Offline" : "Check-Out"}
            </span>
          </div> : <div className="flex flex-col items-center gap-3">
            <button
    disabled={busy || someoneElseIn || !isOnline}
    onClick={checkIn}
    className="flex h-28 w-28 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
    title={!isOnline ? "Internet connection required to check in" : ""}
  >
              {busy ? <Loader2 className="h-10 w-10 animate-spin" /> : <LogInIcon className="h-10 w-10" />}
            </button>
            <span className="text-sm font-medium text-foreground">
              {!isOnline ? "Offline" : (someoneElseIn ? `${activeEmployeeName} is currently checked in` : "Check-In")}
            </span>
          </div>)}

        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          Check-in requires GPS within {ALLOWED_RADIUS_METERS} m of the venue.
        </p>
      </div>

      <Button
    variant="outline"
    className="mt-4 w-full"
    onClick={() => navigate("/download")}
  >
        <Gamepad2 className="mr-2 h-4 w-4" />
        Install app / Updates
      </Button>

      <Button
    variant="outline"
    className="mt-4 w-full"
    onClick={() => logout()}
  >
        Sign out
      </Button>

      <ConfirmDialog
        isOpen={resultOpen}
        variant={result.type}
        title={result.type === "success" ? "Success" : "Error"}
        confirmText="OK"
        onClose={() => setResultOpen(false)}
      >
        {result.message}
      </ConfirmDialog>
    </div>;
}
