import { useEffect, useState } from 'react';
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  type QueryConstraint,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * Generic realtime listener for a Firestore collection.
 * Returns documents (with their ids merged in) ordered by `orderField`.
 */
export function useCollection<T extends { id: string }>(
  name: string,
  orderField = 'createdAt',
  direction: 'asc' | 'desc' = 'asc',
  extra: QueryConstraint[] = [],
): { data: T[]; loading: boolean } {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }
    const q = query(
      collection(db, name),
      orderBy(orderField, direction),
      ...extra,
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setData(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) }) as T),
        );
        setLoading(false);
      },
      () => setLoading(false),
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, orderField, direction]);

  return { data, loading };
}
