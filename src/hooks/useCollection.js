import { useEffect, useState } from "react";
import { db } from "@/config/firebase";
import {
  collection,
  onSnapshot,
  query,
  orderBy
} from "firebase/firestore";

export default function useCollection(name, orderField = "createdAt", direction = "asc", extra = []) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, name),
      orderBy(orderField, direction),
      ...extra
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setData(
          snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        );
        setLoading(false);
      },
      () => setLoading(false)
    );
    return unsub;
  }, [name, orderField, direction]);
  return { data, loading };
}