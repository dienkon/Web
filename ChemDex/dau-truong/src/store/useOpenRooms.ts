import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../services/firebase';
import { serverScoring, type Room } from './useRoomStore';

export function useOpenRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let latest: Room[] = [];
    const refresh = () => {
      const cutoff = Date.now() - 600000;
      setRooms(latest.filter(room => {
        const time = room.createdAt?.toMillis?.() ?? room.createdAt;
        return (room.version === 2) === serverScoring && time >= cutoff;
      }));
    };
    const unsubscribe = onSnapshot(query(collection(db, 'rooms'), where('status', '==', 'lobby')), snap => {
      latest = snap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Room));
      refresh();
      setLoading(false);
    }, () => { latest = []; refresh(); setLoading(false); });
    const timer = setInterval(refresh, 30000);
    return () => { unsubscribe(); clearInterval(timer); };
  }, []);
  return { rooms, loading };
}
