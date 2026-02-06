import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { FirestoreMessage } from '@/types/firestore';

export function useMessages(conversationId: string | undefined) {
  const [messages, setMessages] = useState<FirestoreMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, `conversations/${conversationId}/messages`),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as FirestoreMessage[];
        setMessages(data);
        setLoading(false);
      },
      (err) => {
        console.error('Messages listener error:', err);
        setError(err);
        setLoading(false);
      }
    );

    // CRITICAL: Return unsubscribe to prevent memory leaks
    return () => unsubscribe();
  }, [conversationId]);

  return { messages, loading, error };
}
