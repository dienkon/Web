import { create } from 'zustand';
import { db } from '../services/firebase';
import { doc, setDoc, onSnapshot, updateDoc, arrayUnion, serverTimestamp, getDoc, deleteDoc, deleteField } from 'firebase/firestore';
import { generateClientQuestions } from '../data/clientQuestionGenerator';

import type { Room, RoomState } from './useRoomStore';

// Keep existing Firestore rooms usable until server scoring is configured at build time.
// Never switch protocols in response to a failed server request.
export function legacyRoomStore() {
  let unsubscribe: (() => void) | null = null;

  return create<RoomState>((set, get) => ({
    currentRoom: null,
    roomId: null,
    loading: false,
    error: null,

    clearError: () => set({ error: null }),

    createRoom: async (hostId, profile, params) => {
      set({ loading: true, error: null });
      try {
        const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        const roomRef = doc(db, 'rooms', newRoomId);

        const newRoom: Room = {
          id: newRoomId,
          hostId,
          mode: params.mode,
          difficulty: params.difficulty,
          maxPlayers: params.maxPlayers,
          currentRound: 0,
          totalRounds: params.totalRounds,
          status: 'lobby',
          isRanked: params.isRanked || false,
          ...(params.customTimeLimitSec !== undefined ? {customTimeLimitSec: params.customTimeLimitSec} : {}),
          players: {
            [hostId]: {
              uid: hostId,
              displayName: profile.displayName || 'Hóa thủ',
              photoURL: profile.photoURL || 'https://api.dicebear.com/7.x/bottts/svg?seed=Chem',
              score: 0,
              isReady: true,
              isHost: true,
              streak: 0,
              equippedTitle: profile.equippedTitle || '',
            }
          },
          createdAt: serverTimestamp(),
          questions: [],
        };

        await setDoc(roomRef, newRoom);
        try { localStorage.setItem('chem_active_room_id', newRoomId); } catch(e){}

        // Attach snapshot listener directly
        if (unsubscribe) unsubscribe();
        unsubscribe = onSnapshot(roomRef, (docSnap) => {
          if (docSnap.exists()) {
            const rData = docSnap.data() as Room;
            if (rData.status === 'matchEnd') {
              try { localStorage.removeItem('chem_active_room_id'); } catch(e){}
            }
            set({ currentRoom: rData, roomId: newRoomId, loading: false, error: null });
          } else {
            try { localStorage.removeItem('chem_active_room_id'); } catch(e){}
            set({ currentRoom: null, roomId: null, error: "Phòng đã bị đóng", loading: false });
          }
        });

        set({ currentRoom: newRoom as Room, roomId: newRoomId, loading: false, error: null });
        return newRoomId;
      } catch (error: any) {
        set({ error: error.message || "Lỗi tạo phòng", loading: false });
        throw error;
      }
    },

    joinRoom: async (roomId, profile) => {
      set({ loading: true, error: null, currentRoom: null, roomId: null });
      try {
        const roomRef = doc(db, 'rooms', roomId);
        let roomSnap = await getDoc(roomRef);

        // Retry once if room snap not immediately ready
        if (!roomSnap.exists()) {
          await new Promise(r => setTimeout(r, 300));
          roomSnap = await getDoc(roomRef);
        }

        if (!roomSnap.exists()) {
          set({ error: "Phòng không tồn tại hoặc đã bị hủy", loading: false, currentRoom: null, roomId: null });
          return;
        }

        const roomData = roomSnap.data() as Room;
        if (roomData.version === 2) throw Error('Phòng này cần bản Đấu trường mới. Hãy tải lại trang.');
        if (!roomData.players?.[profile.uid] && roomData.status !== 'lobby') throw Error('Phòng đã bắt đầu.');
        const playersMap = roomData.players || {};
        const playerCount = Object.keys(playersMap).length;

        if (!playersMap[profile.uid] && playerCount >= roomData.maxPlayers) {
          set({ error: "Phòng đã đầy người chơi", loading: false });
          return;
        }

        // Add player if not exists using updateDoc for nested map field
        if (!playersMap[profile.uid]) {
          await updateDoc(roomRef, {
            [`players.${profile.uid}`]: {
              uid: profile.uid,
              displayName: profile.displayName || 'Hóa thủ',
              photoURL: profile.photoURL || 'https://api.dicebear.com/7.x/bottts/svg?seed=Chem',
              score: 0,
              isReady: false,
              isHost: false,
              streak: 0,
              equippedTitle: profile.equippedTitle || '',
            }
          });
        }

        try { localStorage.setItem('chem_active_room_id', roomId); } catch(e){}

        // Setup realtime listener
        if (unsubscribe) unsubscribe();

        unsubscribe = onSnapshot(roomRef, (docSnap) => {
          if (docSnap.exists()) {
            const rData = docSnap.data() as Room;
            if (rData.status === 'matchEnd') {
              try { localStorage.removeItem('chem_active_room_id'); } catch(e){}
            }
            set({ currentRoom: rData, roomId, loading: false, error: null });
          } else {
            try { localStorage.removeItem('chem_active_room_id'); } catch(e){}
            set({ currentRoom: null, roomId: null, error: "Phòng đã bị đóng", loading: false });
          }
        }, (err) => {
          console.error("Room snapshot error:", err);
          set({ loading: false, error: err.message });
        });

      } catch (error: any) {
        console.error("Join room error:", error);
        set({ error: error.message || "Lỗi tham gia phòng", loading: false });
        throw error;
      }
    },

    leaveRoom: async (uid) => {
      const { roomId, currentRoom } = get();
      try { localStorage.removeItem('chem_active_room_id'); } catch(e){}

      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }

      if (!roomId || !currentRoom) {
        set({ currentRoom: null, roomId: null, error: null });
        return;
      }

      try {
        const roomRef = doc(db, 'rooms', roomId);
        if (currentRoom.hostId === uid) {
          await deleteDoc(roomRef).catch(console.error);
        } else {
          await updateDoc(roomRef, {
            [`players.${uid}`]: deleteField()
          }).catch(console.error);
        }
      } catch (error) {
        console.error(error);
      }

      set({ currentRoom: null, roomId: null, error: null });
    },

    sendMessage: async (uid: string, text: string, displayName: string) => {
      const { roomId } = get();
      if (!roomId) return;
      try {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
          messages: arrayUnion({
            uid,
            text,
            displayName,
            timestamp: Date.now()
          })
        });
      } catch (e) {
        console.error(e);
      }
    },

    kickPlayer: async (targetUid: string) => {
      const { roomId, currentRoom } = get();
      if (!roomId || !currentRoom) return;
      try {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
          [`players.${targetUid}`]: deleteField()
        });
      } catch (e) {
        console.error("Lỗi kick người chơi:", e);
      }
    },

    toggleReady: async (uid) => {
      const { roomId, currentRoom } = get();
      if (!roomId || !currentRoom) return;

      const isReady = !currentRoom.players[uid]?.isReady;
      const roomRef = doc(db, 'rooms', roomId);
      await updateDoc(roomRef, {
        [`players.${uid}.isReady`]: isReady
      });
    },

    updateRoomSettings: async (settings) => {
      const { roomId } = get();
      if (!roomId) return;
      try {
        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, settings);
      } catch (e: any) {
        console.error("Lỗi cập nhật cài đặt phòng:", e);
        throw e;
      }
    },

    startGame: async () => {
      const { roomId, currentRoom } = get();
      if (!roomId || !currentRoom) return;

      try {
        set({ loading: true });
        const questions = generateClientQuestions(currentRoom.mode, currentRoom.difficulty, currentRoom.totalRounds, currentRoom.customTimeLimitSec, false);

        const roomRef = doc(db, 'rooms', roomId);
        await updateDoc(roomRef, {
          status: 'preparing',
          questions: JSON.parse(JSON.stringify(questions))
        });
        set({ loading: false });
      } catch (error: any) {
        console.error("[ChemDex] Lỗi bắt đầu trận đấu:", error);
        set({ error: error.message || "Không thể bắt đầu trận đấu", loading: false });
        throw error;
      }
    }
  }));
}
