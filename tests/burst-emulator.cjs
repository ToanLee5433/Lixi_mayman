// A burst of real Firestore transactions against the local emulator only.
// Use the same draw and retry logic as the web app, with one authenticated
// Firebase client per guest. Deliberately keep the host offline during play.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { randomBytes, webcrypto } = require('node:crypto');
const { join } = require('node:path');
const vm = require('node:vm');
const { initializeApp, deleteApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword, updateCurrentUser } = require('@firebase/auth');
const {
    getFirestore, connectFirestoreEmulator, updateDoc, disableNetwork, getDocFromServer,
    doc, setDoc, serverTimestamp, setLogLevel
} = require('@firebase/firestore');
const apps = [];
const source = readFileSync(join(__dirname,'../fair.js'),'utf8') + '\nreturn Fair;';
const makeFair = vm.compileFunction(source, ['App','auth','fairDb','crypto']);
const id = () => randomBytes(16).toString('hex');
const n = 20;
setLogLevel('silent');
function open(name) {
    const instance = initializeApp({projectId:'demo-lixi',apiKey:'demo-key'},name);
    apps.push(instance);
    const auth = getAuth(instance);
    connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
    const db = getFirestore(instance);
    connectFirestoreEmulator(db,'127.0.0.1',8080);
    return {db,auth};
}
async function makeClient(i) {
    const {db,auth} = open('demo-user-' + i);
    if (!i) await createUserWithEmailAndPassword(auth,id()+'@example.invalid','Sample-Only-0123!');
    else await signInAnonymously(auth);
    return {db,auth,uid:auth.currentUser.uid,name:'Người '+i};
}
async function main() {
    const host = await makeClient(0);
    const code = String(1000000 + require('node:crypto').randomInt(9000000));
    const path = 'tetRooms/'+code;
    const prizes = [10000,20000,50000,100000].map((value,i)=>({value,name:'Quà '+i,w:2500}));
    await setDoc(doc(host.db,path), {
        code,ownerId:host.uid,name:'Local test',mode:'wheel',googleOnly:false,requireApproval:false,
        maxTurns:1,timerHours:1,greeting:'',removePrizeOnWin:false,isOpen:true,
        createdAt:serverTimestamp(),prizes,remaining:[0,1,2,3],events:[],pending:null,counts:{}
    });
    await disableNetwork(host.db);
    const users=await Promise.all(Array.from({length:n},(_,i)=>makeClient(i+1)));
    let writes=0,reads=0;
    await Promise.all(users.map(async u=>{
        const {db,uid,auth,name}=u;
        let ref=doc(db,path);
        await setDoc(doc(db,path+'/entrants/'+uid),{uid,name,approved:true,joinedAt:serverTimestamp()});
        const fairDb = {};
        const App = {currentPlayer:name, currentRoom:{players:[{uid,name}],history:[]},formatMoney:String};
        const Fair = makeFair(App,auth,fairDb,webcrypto);
        Fair.now=serverTimestamp;
        // Only adapt the Firestore compat SDK method signatures.
        // Every fourth guest loses the connection for a moment, the way the SDK reports it.
        let glitches=users.indexOf(u)%4?0:2;
        // A busy server can also leave one request unanswered. Guest 2: a read that never returns.
        // Guest 3: a write that is lost. Guest 4: a write that lands but is never answered.
        const who=users.indexOf(u)+1, never=new Promise(()=>{});
        let hungRead=who===2?1:0, hungWrite=who===3||who===4?1:0;
        // Keep each guest's requests with their timing, so a failure on a slow machine says what stalled.
        const trail=u.trail=[], born=Date.now();
        const note=(what,request)=>{const t=Date.now()-born, line=[what,t,'no answer'];trail.push(line);request.then(()=>line[2]=Date.now()-born-t,e=>line[2]=(e.code||e.message)+' '+(Date.now()-born-t));return request;};
        // Guest 6 has no connection at all until the page is reloaded.
        let cutOff=who===6, reloads=0;
        // A reload is a fresh SDK client for the same player, still holding the same ticket.
        u.reload=async()=>{
            const next=open('demo-user-'+who+'-reload-'+(++reloads));
            await updateCurrentUser(next.auth,auth.currentUser);
            u.db=next.db; ref=doc(next.db,path); cutOff=false; u.reloaded=true;
        };
        u.lost=Fair.LOST;
        const get=()=>{reads++;if(cutOff)return note('get-cut',Promise.reject(Object.assign(new Error('Failed to get document from server.'),{code:'unavailable'})));if(hungRead-->0)return note('get-hung',never);return glitches-->0?note('get-glitch',Promise.reject(Object.assign(new Error('Failed to get document from server.'),{code:'unavailable'}))):note('get',getDocFromServer(ref));};
        const update=d=>{writes++;if(hungWrite-->0){if(who===4)updateDoc(ref,d).catch(()=>{});return note('write-hung',never);}return note('write',updateDoc(ref,d));};
        Fair.room=()=>({get,update});
        u.draw=()=>Fair.draw(code,u.ticket);
        u.ticket=id();
    }));
    const at=Date.now();
    const results=await Promise.allSettled(users.map(async u=>{
        // A connection that stays silent too long is reported as lost and the ticket is kept: the
        // player presses again, then reloads the page. On GitHub the emulator has left a single
        // client without any answer for a full minute while the others finished.
        let out;
        for(let press=1;!out;press++){
            try{out=await u.draw();}
            catch(error){
                if(error.message!==u.lost||press>=4)throw error;
                u.pressedAgain=true;
                if(press>1)await u.reload();
            }
        }
        assert.ok(out.room.history.some(e=>e.uid===u.uid&&e.requestId===u.ticket&&e.prizeValue===out.prize.value));
        return { elapsed:Date.now()-at, value:out.prize.value };
    }));
    const ok=results.filter(r=>r.status==='fulfilled').map(r=>r.value.elapsed).sort((a,b)=>a-b);
    const state=(await getDocFromServer(doc(users[0].db,path))).data();
    console.log({players:n, ok:ok.length, reads, writes, p50:ok[Math.ceil(n*.50)-1], p95:ok[Math.ceil(n*.95)-1], maxMs:ok.at(-1), events:state.events.length});
    results.forEach((r,i)=>{ if(r.status==='rejected'||users[i].pressedAgain) console.error('guest '+(i+1)+': '+(r.status==='rejected'?String(r.reason.message).slice(0,180):users[i].reloaded?'reloaded':'pressed again')+'\n  [request, started ms, answered after ms] '+JSON.stringify(users[i].trail)); });
    const again=users.filter(u=>u.pressedAgain).length;
    assert.ok(users[5].reloaded,'guest 6 had no connection and should have been told to press again, then reload');
    assert.ok(again<=3,'too many guests had to press again: '+again);
    assert.equal(ok.length,n);
    assert.equal(state.pending,null);
    assert.equal(state.events.length,n);
    assert.equal(new Set(state.events.map(e=>e.uid)).size,n);
    for(const [i,u] of users.entries()) {
        assert.deepEqual(state.counts[u.uid].ids,[u.ticket]);
        assert.equal((await u.draw()).prize.value,results[i].value.value);
    }
    const replay=(await getDocFromServer(doc(users[0].db,path))).data();
    assert.equal(replay.events.length,n);
    console.log('OK: one committed result per user, identical receipts after retries, host offline.');
}
main().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>Promise.all(apps.map(deleteApp)));
