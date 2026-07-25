import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { Employee } from '@/types';

interface AuthState {
  user: User | null;
  employee: Employee | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshEmployee: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEmployee = async (u: User) => {
    if (!db) return;
    const snap = await getDoc(doc(db, 'employees', u.uid));
    if (snap.exists()) {
      setEmployee({ uid: u.uid, ...(snap.data() as Omit<Employee, 'uid'>) });
    } else {
      // Authenticated but no employee profile yet — build a minimal one so
      // the app stays usable; the admin can complete the profile later.
      setEmployee({
        uid: u.uid,
        name: u.email?.split('@')[0] ?? 'Employee',
        address: '',
        phone: '',
        photoURL: '',
        role: 'employee',
        createdAt: Date.now(),
      });
    }
  };

  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    // onAuthStateChanged + browserLocalPersistence = persistent sessions:
    // a previously signed-in user is restored automatically on app start.
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) await loadEmployee(u);
      else setEmployee(null);
      setLoading(false);
    });
    return unsub;
  }, []);

  const login = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase is not configured.');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const refreshEmployee = async () => {
    if (user) await loadEmployee(user);
  };

  return (
    <AuthContext.Provider
      value={{ user, employee, loading, login, logout, refreshEmployee }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
