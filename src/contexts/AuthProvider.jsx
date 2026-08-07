import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/config/firebase";
import { AuthContext } from "@/contexts/AuthContext";
export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const loadEmployee = async (u) => {
    if (!db) return;
    try {
      const snap = await getDoc(doc(db, "employees", u.uid));
      if (snap.exists()) {
        setEmployee({ uid: u.uid, ...snap.data() });
      } else {
        setEmployee({
          uid: u.uid,
          name: u.email?.split("@")[0] ?? "Employee",
          address: "",
          phone: "",
          photoURL: "",
          role: "employee",
          createdAt: Date.now()
        });
      }
    } catch (err) {
      console.error("[AuthProvider] Failed to load employee:", err);
      setEmployee({
        uid: u.uid,
        name: u.email?.split("@")[0] ?? "Employee",
        address: "",
        phone: "",
        photoURL: "",
        role: "employee",
        createdAt: Date.now()
      });
    }
  };
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      (async () => {
        try {
          if (u) await loadEmployee(u);
          else setEmployee(null);
        } finally {
          setLoading(false);
        }
      })();
    });
    return unsub;
  }, []);
  const login = async (email, password) => {
    if (!auth) throw new Error("Firebase is not configured.");
    await signInWithEmailAndPassword(auth, email, password);
  };
  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };
  const refreshEmployee = async () => {
    if (user) await loadEmployee(user);
  };
  return <AuthContext.Provider
    value={{ user, employee, loading, login, logout, refreshEmployee }}
  >
      {children}
    </AuthContext.Provider>;
}
