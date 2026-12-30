import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {command} from '../../server/routes/arena';
import {ALL_GAME_MODES} from '../src/data/modes';
import {generateClientQuestions} from '../src/data/clientQuestionGenerator';
import {judge,answerKey} from '../src/features/gameplay/roundEngine';

assert.match(process.env.FIRESTORE_EMULATOR_HOST||'',/^127\.0\.0\.1:\d+$/);
const app=initializeApp({projectId:'demo-chemdex'});
const db=getFirestore(app);
try{
  for(const mode of ALL_GAME_MODES){
    for(const q of generateClientQuestions(mode.id,'random',15)){
      assert.ok(judge(q,answerKey(q)).correct,JSON.stringify(q));
      assert.ok(!judge(q,'').correct);
    }
  }
  const uid='host'+Date.now();
  const room=await command(db,uid,{action:'create',mode:'balance',difficulty:'easy',totalRounds:1,maxPlayers:20});
  const roomId=room.id;
  const call=(action:string,user=uid,extra={})=>command(db,user,{roomId,action,...extra});
  for(let i=1;i<20;i++){
    await call('join',uid+i);
    await call('ready',uid+i);
  }
  await assert.rejects(call('join','extra'));
  const started=await call('start');
  assert.equal(started.questions[0].answers,undefined);
  const ref=db.collection('rooms').doc(roomId);
  const q=(await ref.collection('private').doc('match').get()).data()!.questions[0];
  const submit=(user:string)=>call('answer',user,{round:1,status:'roundActive',answer:answerKey(q)});
  const [a,b]=await Promise.all([submit(uid),submit(uid)]);
  assert.equal(a.players[uid].score,b.players[uid].score);
  for(let i=1;i<20;i++)await submit(uid+i);
  assert.equal((await ref.get()).data()?.status,'roundBreak');
  await ref.update({roundEndTime:Date.now()-10});
  const finish=(user:string)=>call('advance',user,{round:1,status:'roundBreak'});
  await Promise.all([finish(uid+1),finish(uid+2)]);
  const user=db.collection('users').doc(uid);
  assert.equal((await user.get()).data()?.totalMatches,1);
  assert.equal((await user.collection('matches').get()).size,1);
  console.log('OK 12 modes, 20 players, duplicate submission, simultaneous finish');
}finally{await deleteApp(app)}

