import {legacyRoomStore} from './legacyRooms';
export const serverScoring = import.meta.env.VITE_ARENA_SERVER === '1';
import {create} from 'zustand';
import {auth,db} from '../services/firebase';
import {doc,onSnapshot} from 'firebase/firestore';

export type GameMode =
  | 'balance'
  | 'fill_blank'
  | 'compound_name'
  | 'element_quiz'
  | 'oxidation_state'
  | 'mol_calc'
  | 'substance_match'
  | 'solution_ph'
  | 'organic_reactions'
  | 'experiment_lab'
  | 'mixed'
  | 'ranked_mixed';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'random';
export type RoomStatus = 'lobby' | 'preparing' | 'roundActive' | 'roundReveal' | 'roundBreak' | 'matchEnd';

export type PlayerAnswer = string | number | (string | number)[] | null;

export interface BaseQuestion {
  id?: string;
  mode?: GameMode;
  difficulty?: Difficulty;
  equation: string;
  explanation: string;
  timeLimitSec?: number;
  grade?: number;
  chapter?: string;
  tags?: string[];
  hint?: string;
}

export interface BalanceQuestion extends BaseQuestion {
  answers: number[];
  acceptedAnswers: string[];
}

export interface FillBlankQuestion extends BaseQuestion {
  acceptedAnswers: string[];
}

export interface CompoundNameQuestion extends BaseQuestion {
  acceptedAnswers: string[];
}

export interface ElementQuizQuestion extends BaseQuestion {
  acceptedAnswers: string[];
}

export interface OxidationStateQuestion extends BaseQuestion {
  answers?: number[];
  acceptedAnswers: string[];
}

export interface NumericQuestion extends BaseQuestion {
  correctValue?: number | string;
  acceptedAnswers: (string | number)[];
  unit?: string;
  tolerance?: number;
}

export interface ChoiceQuestion extends BaseQuestion {
  options?: string[];
  correctIndex?: number;
  acceptedAnswers: string[];
}

export type Question =
  | BalanceQuestion
  | FillBlankQuestion
  | CompoundNameQuestion
  | ElementQuizQuestion
  | OxidationStateQuestion
  | NumericQuestion
  | ChoiceQuestion
  | (BaseQuestion & { answers?: any[]; acceptedAnswers?: any[]; [key: string]: any });

export interface Player {
  uid: string;
  displayName: string;
  photoURL: string;
  score: number;
  isReady: boolean;
  isHost: boolean;
  streak: number;
  submittedRound?: number;
  lastAnswerCorrect?: boolean;
  lastAnswer?: PlayerAnswer;
  equippedTitle?: string;
}

export interface Room {
  version?: number;
  id: string;
  hostId: string;
  mode: GameMode;
  difficulty: Difficulty;
  maxPlayers: number;
  currentRound: number;
  totalRounds: number;
  status: RoomStatus;
  players: Record<string, Player>;
  createdAt: any;
  questions: Question[];
  messages?: any[];
  roundEndTime?: number;
  isRanked?: boolean;
  customTimeLimitSec?: number;
}

export interface RoomState {
  currentRoom: Room | null;
  roomId: string | null;
  loading: boolean;
  error: string | null;
  createRoom: (hostId: string, profile: any, params: any) => Promise<string>;
  joinRoom: (roomId: string, profile: any) => Promise<void>;
  leaveRoom: (uid: string) => Promise<void>;
  sendMessage: (uid: string, text: string, displayName: string) => Promise<void>;
  kickPlayer: (targetUid: string) => Promise<void>;
  toggleReady: (uid: string) => Promise<void>;
  updateRoomSettings: (settings: { mode: GameMode; difficulty: Difficulty; maxPlayers: number; totalRounds: number }) => Promise<void>;
  startGame: () => Promise<void>;
  clearError: () => void;
}

let unsubscribe:(()=>void)|undefined;
let generation=0;
export let clockOffset=0;
export async function requestRoom(action:string,params:any){
  const user=auth.currentUser;
  if(!user)throw Error('Cần đăng nhập');
  const token=await user.getIdToken();
  const before=Date.now();
  const res=await fetch('/api/arena/room/',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...params,action}),signal:AbortSignal.timeout(15000)});
  const result=await res.json().catch(()=>null);
  if(!res.ok||!result?.now)throw Error(result?.error||'Không thể kết nối máy chủ thi đấu');
  clockOffset=result.now-(before+Date.now())/2;
  return result.room;
}
export const useRoomStore=serverScoring ? create<RoomState>((set,get)=>{
  async function connect(action:string,profile:any,params:any){
    const epoch=++generation;
    unsubscribe?.();
    set({loading:true,error:null});
    try{
      const room=await requestRoom(action,{...params,displayName:profile.displayName,photoURL:profile.photoURL});
      if(epoch!==generation)return room.id;
      const id=room.id;
      localStorage.setItem('chem_active_room_id',id);
      set({currentRoom:room,roomId:id,loading:false});
      unsubscribe=onSnapshot(doc(db,'rooms',id),{includeMetadataChanges:true},snap=>{
        if(epoch!==generation||snap.metadata.fromCache)return;
        const current=snap.data() as Room;
        if(!current?.players?.[profile.uid] || current.status==='matchEnd')localStorage.removeItem('chem_active_room_id');
        if(!current?.players?.[profile.uid]){
          unsubscribe?.();
          set({currentRoom:null,roomId:null,error:'Bạn đã rời phòng'});
        }else set({currentRoom:current});
      },()=>set({error:'Mất kết nối phòng. Hãy tải lại trang.'}));
      return id;
    }finally{if(epoch===generation)set({loading:false})}
  }
  const send=async(action:string,params={})=>{
    try{await requestRoom(action,{roomId:get().roomId,...params})}
    catch(e){set({error:(e as Error).message})}
  };
  return {
    currentRoom:null,roomId:null,loading:false,error:null,clearError:()=>set({error:null}),
    createRoom:(_,profile,params)=>connect('create',profile,params),
    joinRoom:async(roomId,profile)=>{await connect('join',profile,{roomId})},
    leaveRoom:async()=>{
      const roomId=get().roomId;
      ++generation;unsubscribe?.();localStorage.removeItem('chem_active_room_id');
      set({roomId:null,currentRoom:null,error:null,loading:false});
      if(roomId)await requestRoom('leave',{roomId}).catch(()=>undefined);
    },
    toggleReady:()=>send('ready'),kickPlayer:target=>send('kick',{target}),
    sendMessage:(_,text)=>send('message',{text}),updateRoomSettings:params=>send('settings',params),
    startGame:async()=>{set({loading:true});try{await requestRoom('start',{roomId:get().roomId})}finally{set({loading:false})}}
  };
}) : legacyRoomStore();
