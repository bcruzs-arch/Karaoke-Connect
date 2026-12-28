import {$,db,ref,set,get,remove,onValue,identity,randomId,randomDigits,parseVideoId,validId,show,errorText} from './pair-core.js?v=4.0.0';
import {createVoiceSender} from './voice-phone.js?v=4.0.0';
let uid=null,room=null,requestRef=null,unsubRequest=null,unsubRoom=null,connected=false,busy=false,joinEpoch=0;
const voice=createVoiceSender(()=>connected?room:null);
function toggle(id,hidden){$(id).hidden=hidden}
function reset(){voice.stop();joinEpoch++;if(unsubRequest)unsubRequest();if(unsubRoom)unsubRoom();unsubRequest=unsubRoom=null;room=null;requestRef=null;connected=false;busy=false;$('join').disabled=false;toggle('joinForm',false);toggle('pending',true);toggle('controls',true);toggle('disconnect',true)}
function savedVideos(){try{const v=JSON.parse(localStorage.getItem('kc_youtube_v2')||'[]');return Array.isArray(v)?v.filter(t=>t&&validId(t.id)&&typeof t.title==='string').slice(0,100):[]}catch{return []}}
for(const t of savedVideos()){const o=document.createElement('option');o.value=t.id;o.textContent=t.title;o.dataset.title=t.title;$('saved').append(o)}
$('saved').addEventListener('change',()=>{const o=$('saved').selectedOptions[0];if(validId(o.value)){$('videoUrl').value='https://youtu.be/'+o.value;$('title').value=o.dataset.title.slice(0,100)}});
$('joinForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy||connected)return;const code=$('code').value.trim();if(!/^\d{6}$/.test(code)){show('error','Digite os seis números mostrados na TV.');return}
 const epoch=++joinEpoch;busy=true;$('join').disabled=true;show('error','');show('status','Procurando a televisão…');
 try{
  uid=(await identity()).uid;if(epoch!==joinEpoch)return;
  const s=await get(ref(db,'codes/'+code));if(epoch!==joinEpoch)return;
  const mapping=s.val();if(!mapping||!/^([a-f0-9]{32})$/.test(mapping.room)||mapping.owner===uid)throw Error('Código inválido ou expirado.');
  room=mapping.room;requestRef=ref(db,'rooms/'+room+'/requests/'+uid);
  const existing=await get(requestRef);if(epoch!==joinEpoch)return;
  const pin=existing.exists()?existing.val().pin:randomDigits(4);
  if(!existing.exists())await set(requestRef,{pin});
  if(epoch!==joinEpoch)return;
  show('pin',pin);toggle('joinForm',true);toggle('pending',false);toggle('disconnect',false);show('status','Aguardando confirmação na TV…');
  unsubRequest=onValue(requestRef,snap=>{
   if(epoch!==joinEpoch)return;
   const val=snap.val();
   if(val?.approved&&!connected){connected=true;busy=false;toggle('pending',true);toggle('controls',false);show('status','TV pareada!');unsubRoom=onValue(ref(db,'rooms/'+room),rs=>{if(!rs.exists()||rs.val().member!==uid){reset();show('status','Sessão encerrada pela televisão.');return}voice.receive(rs.val().voice?.answer)},()=>{reset();show('status','Sessão encerrada.');});}
   else if(!val){reset();show('status','Solicitação encerrada. Gere outro código na TV.')}
  },e=>{reset();show('status','');show('error',errorText(e))});
 }catch(e){if(epoch===joinEpoch){reset();show('status','');show('error','Não foi possível encontrar ou parear com essa TV. Confira o código, as regras e a conexão.');}}
});
$('disconnect').onclick=async()=>{const r=room,req=requestRef,wasConnected=connected;reset();try{if(wasConnected&&r)await remove(ref(db,'rooms/'+r+'/member'));else if(req)await remove(req);show('status','Desconectado.')}catch(e){show('status','Desconectado deste aparelho. Encerre a sessão também na TV.')}};
async function command(action,extra={}){
 if(!connected||!room){show('commandStatus','Conecte a televisão primeiro.');return}
 const buttons=['send','play','pause'];buttons.forEach(id=>$(id).disabled=true);
 try{await set(ref(db,'rooms/'+room+'/command'),{id:randomId(),action,...extra});show('commandStatus',action==='load'?'Vídeo enviado. Confira o player na TV.':action==='play'?'Comando reproduzir enviado.':'Comando pausar enviado.')}
 catch(e){show('commandStatus',errorText(e))}
 finally{buttons.forEach(id=>$(id).disabled=false)}
}
$('videoForm').addEventListener('submit',e=>{e.preventDefault();const id=parseVideoId($('videoUrl').value);if(!id){show('commandStatus','Informe um link válido do YouTube.');return}command('load',{videoId:id,title:$('title').value.trim().slice(0,100)||'Vídeo selecionado'})});
$('play').onclick=()=>command('play');$('pause').onclick=()=>command('pause');
