import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,signInAnonymously,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getDatabase,ref,set,get,update,remove,onValue,onDisconnect} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-database.js';
import {firebaseConfig} from './firebase-config.js';

const app=initializeApp(firebaseConfig);
const auth=getAuth(app),db=getDatabase(app);
export {ref,set,get,update,remove,onValue,onDisconnect,db};
export const $=id=>document.getElementById(id);
export const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id);
export function randomId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
export function randomDigits(n){const limit=10**n;const bound=Math.floor(0x100000000/limit)*limit;let v;do{v=crypto.getRandomValues(new Uint32Array(1))[0]}while(v>=bound);return String(v%limit).padStart(n,'0')}
export function parseVideoId(input){
 const v=input.trim();if(validId(v))return v;
 try{const u=new URL(v),p=u.pathname.split('/').filter(Boolean);let id=null;
 if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port)return null;
 if(u.hostname==='youtu.be'&&p.length===1)id=p[0];
 else if(['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com'].includes(u.hostname)){
 if(u.pathname==='/watch')id=u.searchParams.get('v');else if(p.length===2&&['shorts','live','embed'].includes(p[0]))id=p[1]}
 return validId(id)?id:null;
 }catch{return null}
}
export async function identity(){
 await new Promise((resolve,reject)=>{let unsub=onAuthStateChanged(auth,()=>{unsub();resolve()},reject)});
 return auth.currentUser|| (await signInAnonymously(auth)).user;
}
// .info values are maintained locally by the SDK; subscribe rather than using get().
export function serverNow(){
 return new Promise((resolve,reject)=>{
  let connected=false,offset=null,settled=false;
  const subscriptions=[];
  const timer=setTimeout(()=>finish(Object.assign(new Error('Firebase não confirmou a conexão em 15 segundos'),{code:'database/connection-timeout'})),15000);
  function finish(error){
   if(settled)return;settled=true;clearTimeout(timer);
   subscriptions.forEach(stop=>stop());
   if(error)reject(error);else resolve(Date.now()+offset);
  }
  function check(){if(connected&&offset!==null)finish()}
  function subscribe(path,handler){
   const stop=onValue(ref(db,path),snap=>{if(!settled)handler(snap.val())},finish);
   if(settled)stop();else subscriptions.push(stop);
  }
  subscribe('.info/serverTimeOffset',v=>{if(typeof v==='number'&&Number.isFinite(v))offset=v;check()});
  subscribe('.info/connected',v=>{connected=v===true;check()});
 });
}
export function show(id,msg){$(id).textContent=msg}
export function errorText(e){
 const raw=typeof e?.code==='string'?e.code:typeof e?.name==='string'?e.name:'unknown';
 const code=/^[A-Za-z0-9_./-]{1,80}$/.test(raw)?raw:'unknown';
 const detail=' ['+code+']';
 if(/permission.denied/i.test(code+' '+(e?.message||'')))return 'Acesso não permitido. Confira as regras e a validade da sala.'+detail;
 if(code==='auth/invalid-api-key')return 'Chave Web do Firebase inválida. Confira o arquivo de configuração.'+detail;
 if(code==='auth/operation-not-allowed')return 'Ative o login anônimo no Authentication.'+detail;
 if(code==='database/connection-timeout')return 'Firebase Realtime Database não confirmou a conexão.'+detail;
 if(code.startsWith('auth/'))return 'Falha de autenticação. Confira a configuração e o login anônimo.'+detail;
 return 'Falha na comunicação com Firebase.'+detail;
}
