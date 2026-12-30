import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle = await build({
  entryPoints:['server/routes/arena.ts'], platform:'node', packages:'external',
  format:'esm', bundle:true, write:false
});
const {command} = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));

// Run the real handlers against a transaction in memory, without using production accounts.
function fixture(){
  const data = new Map();
  const collection = path => ({doc:id=>({path:path+'/'+id, collection:name=>collection(path+'/'+id+'/'+name)})});
  const tx = {
    get:ref=>({data:()=>structuredClone(data.get(ref.path))}),
    getAll:(...refs)=>refs.map(tx.get),
    create:(ref,value)=>{ assert.ok(!data.has(ref.path)); tx.set(ref,value) },
    set:(ref,value)=>data.set(ref.path,structuredClone(value)),
    delete:ref=>data.delete(ref.path)
  };
  return {collection,data,runTransaction:fn=>fn(tx)};
}
test('two players, private solutions, single submission, expiry and one result per player',async()=>{
  const db=fixture();
  const {id}=await command(db,'a',{action:'create',mode:'balance',difficulty:'easy',totalRounds:2,maxPlayers:2});
  const send=(uid,action,payload={})=>command(db,uid,{roomId:id,action,...payload});
  await send('b','join');
  await assert.rejects(send('a','start'));
  await send('b','ready');
  await assert.rejects(send('b','start'));
  const first=await send('a','start');
  assert.equal(first.questions.length,1);
  assert.equal(first.questions[0].acceptedAnswers,undefined);
  assert.equal(first.questions[0].answers,undefined);
  const match='rooms/'+id+'/private/match',room='rooms/'+id;
  const q=db.data.get(match).questions[0];
  const answer=q.answers?.join(' ')||q.coefficients?.join(' ')||q.acceptedAnswers[0];
  const attempt={status:'roundActive',round:1,answer};
  const accepted=await send('a','answer',attempt);
  assert.equal(accepted.players.a.lastAnswerCorrect,true);
  const duplicate=await send('a','answer',{...attempt,answer:'0'});
  assert.deepEqual(accepted.players.a,duplicate.players.a);
  assert.equal((await send('b','answer',attempt)).status,'roundBreak');
  const expire=()=>{db.data.get(room).roundEndTime=Date.now()-500};
  expire();
  assert.equal((await send('b','advance',{round:1,status:'roundBreak'})).currentRound,2);
  expire();
  const late=await send('a','answer',{...attempt,round:2});
  assert.equal(late.players.a.lastAnswerCorrect,false);
  assert.equal(late.status,'roundBreak');
  expire();
  for (const uid of ['a','b']) {
    assert.equal((await send(uid,'advance',{round:2,status:'roundBreak'})).status,'matchEnd');
  }
  assert.equal(db.data.has(match),false);
  for(const uid of ['a','b']) assert.equal(db.data.get('users/'+uid).totalMatches,1);
  assert.equal([...db.data.keys()].filter(id=>id.includes('/matches/')).length,2);
});

test('existing rooms still create, join, start and leave without a server account',async()=>{
  const {outputFiles} = await build({
    entryPoints:['dau-truong/src/store/legacyRooms.ts'],bundle:true,write:false,format:'esm',
    plugins:[{name:'mock-firestore',setup(builder){
      builder.onResolve({filter:/firebase\/firestore|services\/firebase/},()=>({path:'db',namespace:'mock'}));
      builder.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`
        export const db={}, doc=(_,path,id)=>id, serverTimestamp=()=>1000;
        const listeners=new Map(),snapshot=id=>({exists:()=>!!db[id],data:()=>structuredClone(db[id])});
        export const getDoc=snapshot, setDoc=(id,r)=>db[id]=r, deleteDoc=id=>delete db[id];
        export const arrayUnion=()=>[], deleteField=()=>null;
        export function onSnapshot(id,cb){
          const set=listeners.get(id)||new Set(); set.add(cb); listeners.set(id,set);
          cb(snapshot(id)); return ()=>set.delete(cb);
        }
        export function updateDoc(id,updates){
          for(const [path,value] of Object.entries(updates)){
            const keys=path.split('.'),last=keys.pop();
            const parent=keys.reduce((obj,key)=>obj[key],db[id]);
            if(value===null)delete parent[last];else parent[last]=value;
          }
          for(const fn of listeners.get(id)||[])fn(snapshot(id));
          return Promise.resolve();
        }
      `}));
    }}]
  });
  const {legacyRoomStore}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  const a=legacyRoomStore(), b=legacyRoomStore();
  const id=await a.getState().createRoom('a',{uid:'a'},{mode:'balance',difficulty:'easy',totalRounds:3,maxPlayers:2});
  assert.equal(Object.hasOwn(a.getState().currentRoom,'customTimeLimitSec'),false);
  await b.getState().joinRoom(id,{uid:'b'});
  await b.getState().toggleReady('b');
  assert.equal(a.getState().currentRoom.players.b.isReady,true);
  await a.getState().startGame();
  const {questions,status}=b.getState().currentRoom;
  assert.equal(status,'preparing');
  assert.equal(questions.length,3);
  assert.ok(questions.every(q=>q.equation&&q.timeLimitSec>0));
  await b.getState().leaveRoom('b');
  assert.equal(a.getState().currentRoom.players.b,undefined);
  assert.equal(b.getState().currentRoom,null);
});
