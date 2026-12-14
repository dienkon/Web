import { doc, runTransaction, type DocumentData } from 'firebase/firestore';
import { db } from '../../services/firebase';
import type { Room } from '../../store/useRoomStore';

export function canSubmitRound(live: Room | undefined, expected: Room, uid: string, now: number) {
  if (!live || live.status !== 'roundActive' || live.currentRound !== expected.currentRound ||
      live.roundEndTime !== expected.roundEndTime || !live.players?.[uid] ||
      live.players[uid].submittedRound === live.currentRound) return false;
  if (live.roundEndTime && now > live.roundEndTime) return false;
  const index = live.currentRound - 1;
  const question = live.questions?.[index];
  return !!question && question.equation === expected.questions?.[index]?.equation;
}

// Firestore reruns the callback on contention. Derive score and rank again
// from that transaction's room so only the first submission can earn points.
export async function submitOnce(expected: Room, uid: string,
  score: (room: Room) => DocumentData | Promise<DocumentData>) {
  const ref = doc(db, 'rooms', expected.id);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    const live = snapshot.data() as Room | undefined;
    if (!live || !canSubmitRound(live, expected, uid, Date.now())) return false;
    transaction.update(ref, await score({ ...live, id: expected.id }));
    return true;
  });
}
