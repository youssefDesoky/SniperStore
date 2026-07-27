import {jsx as _jsx} from "react/jsx-runtime"; function _nullishCoalesce(lhs, rhsFn) { if (lhs != null) { return lhs; } else { return rhsFn(); } } function _optionalChain(ops) { let lastAccessLHS = undefined; let value = ops[0]; let i = 1; while (i < ops.length) { const op = ops[i]; const fn = ops[i + 1]; i += 2; if ((op === 'optionalAccess' || op === 'optionalCall') && value == null) { return undefined; } if (op === 'access' || op === 'optionalAccess') { lastAccessLHS = value; value = fn(value); } else if (op === 'call' || op === 'optionalCall') { value = fn((...args) => value.call(lastAccessLHS, ...args)); lastAccessLHS = undefined; } } return value; }import {
  createContext,
  useContext,
  useEffect,
  useState,

} from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,

} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';











const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadEmployee = async (u) => {
    if (!db) return;
    const snap = await getDoc(doc(db, 'employees', u.uid));
    if (snap.exists()) {
      setEmployee({ uid: u.uid, ...(snap.data() ) });
    } else {
      // Authenticated but no employee profile yet — build a minimal one so
      // the app stays usable; the admin can complete the profile later.
      setEmployee({
        uid: u.uid,
        name: _nullishCoalesce(_optionalChain([u, 'access', _ => _.email, 'optionalAccess', _2 => _2.split, 'call', _3 => _3('@'), 'access', _4 => _4[0]]), () => ( 'Employee')),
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

  const login = async (email, password) => {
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
    _jsx(AuthContext.Provider, {
      value: { user, employee, loading, login, logout, refreshEmployee },
 children: 
      children
    })
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
