import {calculateBreakDuration} from '../../dau-truong/src/config/gameConfig';
import {calculateRank} from '../../dau-truong/src/features/gameplay/rank';
import {randomBytes} from 'node:crypto';
import {generateClientQuestions} from '../../dau-truong/src/data/clientQuestionGenerator';
import {ALL_GAME_MODES} from '../../dau-truong/src/data/modes';
import {answerKey,scoreRound} from '../../dau-truong/src/features/gameplay/roundEngine';
import type {Firestore} from 'firebase-admin/firestore';

class RoomError extends Error {}
function check(ok:unknown, message='Thao tác không hợp lệ'){if(!ok)throw new RoomError(message)}
function settings(data:any){
  const {mode,difficulty,maxPlayers}=data;
  const totalRounds=mode==='ranked_mixed'?15:data.totalRounds;
  check(ALL_GAME_MODES.some(m=>m.id===mode) && ['random','easy','medium','hard'].includes(difficulty));
  check(Number.isInteger(maxPlayers)&&maxPlayers>=2&&maxPlayers<=20 && Number.isInteger(totalRounds)&&totalRounds>=1&&totalRounds<=15);
  return {mode,difficulty,maxPlayers,totalRounds,isRanked:mode==='ranked_mixed'};
}
function publicQuestion(q:any){
  const {equation,mode,options,unit,timeLimitSec,difficulty,grade,chapter}=q;
  return {equation,mode,options,unit,timeLimitSec,difficulty,grade,chapter};
}
const clean=(obj:any)=>JSON.parse(JSON.stringify(obj));

export async function command(db:Firestore,uid:string,data:any){
  const {action,round}=data;
  const id=action==='create'?randomBytes(4).toString('hex').toUpperCase().slice(0,6):data.roomId;
  check(typeof id==='string'&&/^[A-Z0-9]{6}$/.test(id));
  const ref=db.collection('rooms').doc(id);
  const secret=ref.collection('private').doc('match');
  const now=Date.now();
  return db.runTransaction(async tx=>{
    const snap=await tx.get(ref);
    const player={uid,displayName:String(data.displayName||'Hóa thủ').slice(0,50),photoURL:String(data.photoURL||'').slice(0,500),score:0,streak:0,isReady:action==='create',isHost:action==='create'};
    if(action==='create'){
      const room={version:2,id,hostId:uid,...settings(data),players:{[uid]:player},questions:[],currentRound:0,status:'lobby',createdAt:now};
      tx.create(ref,room);return room;
    }
    const r:any=snap.data();
    check(r?.version===2,'Phòng không còn khả dụng');
    const players=r.players;
    const members=()=>Object.keys(players);
    const host=uid===r.hostId;
    const lobby=r.status==='lobby';
    if(action==='join'&&!Object.prototype.hasOwnProperty.call(players,uid)){
      check(lobby&&members().length<r.maxPlayers,'Phòng đã đầy hoặc đang thi');
      players[uid]=player;
    }
    check(Object.prototype.hasOwnProperty.call(players,uid),'Bạn không còn trong phòng');
    if(action==='join'){tx.set(ref,r);return r}
    if(action==='leave'){
      if(lobby){
        delete players[uid];
        if(!members().length){tx.delete(ref);return null}
        if(host){r.hostId=members()[0];players[r.hostId].isHost=true}
      }else if(r.status!=='matchEnd') players[uid].left=true;
    }else if(action==='message'){
      check(lobby && typeof data.text==='string');
      r.messages=[...(r.messages||[]),{uid,text:data.text.slice(0,300),displayName:players[uid].displayName,timestamp:now}].slice(-60);
    }else if(action==='ready'){
      check(lobby&&!host);players[uid].isReady=!players[uid].isReady;
    }else if(action==='kick'){
      check(host&&lobby&&data.target!==uid&&Object.prototype.hasOwnProperty.call(players,data.target));delete players[data.target];
    }else if(action==='settings'){
      check(host&&lobby&&data.maxPlayers>=members().length);Object.assign(r,settings(data));
      for(const key of members())players[key].isReady=key===uid;
    }else if(action==='start'){
      check(host&&lobby&&members().length>=2&&members().every(k=>players[k].isReady),'Đang chờ người chơi sẵn sàng');
      const questions=generateClientQuestions(r.mode,r.difficulty,r.totalRounds);
      check(questions.length===r.totalRounds && questions.every(q=>q.equation&&answerKey(q)),'Không đủ câu hỏi hợp lệ');
      tx.create(secret,clean({questions,responses:{}}));
      r.status='roundActive';r.currentRound=1;r.questions=[publicQuestion(questions[0])];
      r.roundEndTime=now+questions[0].timeLimitSec*1000;
    }else{
      check(['answer','advance'].includes(action)&&!players[uid].left);
      if(r.status==='matchEnd'||round!==r.currentRound||data.status!==r.status)return r;
      const match=(await tx.get(secret)).data()!;
      const q=match.questions[round-1];
      if(r.status==='roundActive'){
        if(action==='answer'&&now<r.roundEndTime&&players[uid].submittedRound!==round){
          check(typeof data.answer==='string'&&data.answer.length<=512&&data.answer.trim());
          Object.assign(players[uid],scoreRound(r,uid,q,data.answer,now));
          (match.responses[uid]??={})[round]={userAnswer:data.answer,isCorrect:players[uid].lastAnswerCorrect};
          tx.set(secret,match);
        }
        if(now>=r.roundEndTime||members().every(k=>players[k].left||players[k].submittedRound===round)){
          r.status='roundBreak';r.roundEndTime=now+1000*calculateBreakDuration(q.explanation);
          r.questions[round-1]={...publicQuestion(q),explanation:q.explanation,acceptedAnswers:[answerKey(q)]};
          for(const k of members())if(players[k].submittedRound!==round){players[k].streak=0;players[k].lastAnswerCorrect=false}
        }
      }else if(now>=r.roundEndTime){
        if(round<r.totalRounds){
          const next=match.questions[round];r.questions.push(publicQuestion(next));
          r.currentRound++;r.status='roundActive';r.roundEndTime=now+next.timeLimitSec*1000;
        }else{
          r.status='matchEnd';
          const order=members().sort((a,b)=>Number(!!players[a].left)-Number(!!players[b].left)||players[b].score-players[a].score||a.localeCompare(b));
          const refs=order.map(k=>db.collection('users').doc(k));
          const users=await tx.getAll(...refs);
          order.forEach((k,i)=>{
            const p=players[k],u=users[i].data()||{},isWin=i===0;
            const base=Math.round(p.score+(isWin?5:i===1?2:0));
            const earnedXp=p.left||p.score<=5?0:r.isRanked?base:Math.max(1,Math.round(base/10));
            const rounds=match.questions.map((item:any,j:number)=>({roundNumber:j+1,equation:item.equation,explanation:item.explanation||'',acceptedAnswers:[answerKey(item)],userAnswer:'',isCorrect:false,...match.responses[k]?.[j+1]}));
            tx.create(refs[i].collection('matches').doc(id+'_'+r.createdAt),{userId:k,roomId:id,mode:r.mode,difficulty:r.difficulty,placement:i+1,totalPlayers:order.length,score:p.score,earnedXp,isWin,isSolo:false,rounds,accuracy:Math.round(100*rounds.filter((x:any)=>x.isCorrect).length/rounds.length),playersResult:order.map((key,index)=>({...players[key],placement:index+1})),createdAt:new Date(now)});
            tx.set(refs[i],{rank:calculateRank((u.xp||0)+earnedXp),xp:(u.xp||0)+earnedXp,winCount:(u.winCount||0)+Number(isWin),lossCount:(u.lossCount||0)+Number(!isWin),totalMatches:(u.totalMatches||0)+1},{merge:true});
          });
          tx.delete(secret);
        }
      }
    }
    const result=clean(r);tx.set(ref,result);return result;
  });
}

export default async function arena(req:any,res:any){
  if(req.method!=='POST')return res.status(405).end();
  if(!process.env.FIREBASE_SERVICE_ACCOUNT_JSON)return res.status(503).json({error:'Chấm điểm máy chủ chưa được bật.'});
  const bearer=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if(!bearer)return res.status(401).json({error:'Cần đăng nhập'});
  try{
    const {getApps,initializeApp,cert}=await import('firebase-admin/app');
    const {getAuth}=await import('firebase-admin/auth');
    const {getFirestore}=await import('firebase-admin/firestore');
    const key=process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    const app=getApps()[0]||initializeApp(key?{credential:cert(JSON.parse(key))}:undefined);
    const token=await getAuth(app).verifyIdToken(bearer).catch(()=>null);
    if(!token)return res.status(401).json({error:'Phiên đăng nhập không hợp lệ'});
    const room=await command(getFirestore(app),token.uid,req.body);
    return res.json({room,now:Date.now()});
  }catch(e){
    if(e instanceof RoomError)return res.status(409).json({error:e.message});
    console.error('arena',e instanceof Error?e.name:'error');
    return res.status(503).json({error:'Máy chủ thi đấu chưa sẵn sàng. Bạn có thể luyện tập cục bộ.'});
  }
}
