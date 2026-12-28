import {$,db,ref,set,update,remove,onValue,onDisconnect,identity,serverNow,randomId,randomDigits,validId,show,errorText} from './pair-core.js?v=4.0.0';
import {createVoiceReceiver} from './voice-tv.js?v=4.2.0';
const voice=createVoiceReceiver();
let uid=null,rid=null,roomRef=null,codeRef=null,unsub=null,expireTimer=null,codeTimer=null,activeMember=null,lastCommand=null,epoch=0,starting=false,approving=false;
let player=null,playerReady=false,playerEpoch=0,pendingVideo=null,desiredPlay=true,ytPromise=null;
function toggle(id,hidden){$(id).hidden=hidden}
const musicVolume=$('musicVolume');
function applyMusicVolume(){
 const level=Math.max(0,Math.min(100,Math.round(Number(musicVolume.value)||0)));
 show('musicVolumeText',level+'%');
 if(playerReady&&player&&typeof player.setVolume==='function')player.setVolume(level);
}
musicVolume.oninput=applyMusicVolume;
musicVolume.onchange=applyMusicVolume;
function loadYT(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(ytPromise)return ytPromise;
 ytPromise=new Promise((resolve,reject)=>{
  let timer=setTimeout(()=>reject(Error('Player indisponível')),15000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT)};
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>{clearTimeout(timer);reject(Error('Player indisponível'))};document.head.append(script);
 }).catch(e=>{ytPromise=null;throw e});return ytPromise;
}
function clearPlayer(){playerEpoch++;pendingVideo=null;playerReady=false;if(player){try{player.destroy()}catch{}player=null}const p=document.createElement('p');p.textContent='Após parear, escolha um vídeo autorizado pelo celular.';$('stage').replaceChildren(p);show('videoTitle','Palco');show('playerStatus','Aguardando seleção de vídeo.')}
async function loadVideo(cmd){
 if(!validId(cmd.videoId))return;
 pendingVideo=cmd;desiredPlay=true;show('videoTitle',cmd.title||'Vídeo selecionado');show('playerStatus','Abrindo player do YouTube…');
 if(playerReady&&player){player.loadVideoById(cmd.videoId);applyMusicVolume();return}
 if(player)return;
 const currentEpoch=playerEpoch;
 try{
  const YT=await loadYT();if(currentEpoch!==playerEpoch||!pendingVideo||player)return;
  const slot=document.createElement('div');slot.id='yt-slot';$('stage').replaceChildren(slot);
  player=new YT.Player('yt-slot',{width:'100%',height:'100%',videoId:pendingVideo.videoId,playerVars:{playsinline:1,controls:1,origin:location.origin},events:{
   onReady:()=>{if(currentEpoch!==playerEpoch||!player)return;playerReady=true;applyMusicVolume();const iframe=player.getIframe();iframe.title='Player oficial do YouTube';iframe.setAttribute('referrerpolicy','strict-origin-when-cross-origin');if(pendingVideo){if(desiredPlay)player.loadVideoById(pendingVideo.videoId);else player.cueVideoById(pendingVideo.videoId)}applyMusicVolume();show('playerStatus','Player pronto. Use o Play da TV se necessário.');},
   onStateChange:e=>{if(currentEpoch!==playerEpoch)return;if(e.data===1)show('playerStatus','Reproduzindo');else if(e.data===2)show('playerStatus','Pausado');else if(e.data===0)show('playerStatus','Vídeo finalizado')},
   onAutoplayBlocked:()=>{if(currentEpoch===playerEpoch)show('playerStatus','Toque no Play com o controle da TV para liberar a reprodução.')},
   onError:()=>{if(currentEpoch===playerEpoch)show('playerStatus','O vídeo não pôde ser reproduzido. Escolha outro vídeo que permita incorporação.')}
  }});
 }catch(e){if(currentEpoch===playerEpoch)show('playerStatus','Player indisponível. Confira a conexão e envie o vídeo novamente.')}
}
function runCommand(c){if(!c||c.id===lastCommand)return;lastCommand=c.id;
 if(c.action==='load')loadVideo(c);
 else if(c.action==='play'){desiredPlay=true;if(playerReady&&player)player.playVideo();else if(pendingVideo)show('playerStatus','Aguardando player…');}
 else if(c.action==='pause'){desiredPlay=false;if(playerReady&&player)player.pauseVideo();}
}
async function endRoom(msg='Sessão encerrada.'){
 const oldRoom=roomRef,oldCode=codeRef;voice.stop();epoch++;if(unsub)unsub();unsub=null;clearTimeout(expireTimer);clearTimeout(codeTimer);roomRef=codeRef=null;rid=null;activeMember=null;lastCommand=null;starting=false;approving=false;clearPlayer();toggle('session',true);toggle('start',false);$('start').disabled=true;show('error','');
 try{if(oldCode){await remove(oldCode).catch(()=>{});await onDisconnect(oldCode).cancel().catch(()=>{})}if(oldRoom){await remove(oldRoom);await onDisconnect(oldRoom).cancel().catch(()=>{})}show('error',msg)}
 catch(e){show('error',msg+' (Limpeza automática pendente.)')}
 finally{$('start').disabled=false}
}
async function approve(requestUid,pin){
 if(!roomRef||activeMember||approving)return;approving=true;const r=roomRef;const c=codeRef;
 try{await update(r,{member:requestUid,['requests/'+requestUid+'/approved']:true});if(c){await remove(c).catch(()=>{});await onDisconnect(c).cancel().catch(()=>{})}if(roomRef===r){codeRef=null;show('status','Celular pareado');show('code','✓')}}
 catch(e){show('error',errorText(e))}
 finally{approving=false}
}
function renderRoom(snap){
 if(!snap.exists()){endRoom('Sessão encerrada.');return}
 const v=snap.val();if(activeMember&&!v.member){endRoom('Celular desconectado. Gere um novo código.');return}
 activeMember=v.member||null;
 const container=$('requests');container.replaceChildren();
 if(activeMember){show('status','Celular pareado');show('code','✓');runCommand(v.command);voice.receive(rid,activeMember,v.voice?.offer);return}
 for(const [requestUid,data] of Object.entries(v.requests||{}).slice(0,30)){
  if(!data||!/^\d{4}$/.test(data.pin)||data.approved)continue;
  const item=document.createElement('div');item.className='req';const p=document.createElement('p');p.textContent='PIN solicitado: '+data.pin;
  const b=document.createElement('button');b.className='full';b.textContent='Autorizar PIN '+data.pin;b.onclick=()=>approve(requestUid,data.pin);item.append(p,b);container.append(item);
 }
}
$('start').onclick=async()=>{
 if(starting||roomRef)return;starting=true;$('start').disabled=true;show('error','Conectando…');const current=++epoch;let phase='Autenticação';
 try{
 show('error','1/4 — Autenticando no Firebase…');uid=(await identity()).uid;
 phase='Conexão e relógio';show('error','2/4 — Conectando ao banco…');const now=await serverNow();
 if(current!==epoch)return;phase='Criação da sala';show('error','3/4 — Criando a sala…');rid=randomId();roomRef=ref(db,'rooms/'+rid);
 await set(roomRef,{owner:uid,expiresAt:now+7200000});await onDisconnect(roomRef).remove();
 phase='Criação do código';show('error','4/4 — Gerando o código…');let code=null;
 for(let i=0;i<8;i++){
  const candidate=randomDigits(6),r=ref(db,'codes/'+candidate);
  try{await set(r,{owner:uid,room:rid,expiresAt:now+600000})}catch(e){if(!/permission.denied/i.test((e.code||'')+' '+(e.message||''))||i===7)throw e;continue}
  code=candidate;codeRef=r;await onDisconnect(r).remove();break;
 }
 if(!code)throw Error('Não foi possível criar código');
 show('code',code);show('status','Aguardando o celular');show('error','');toggle('start',true);toggle('session',false);
 unsub=onValue(roomRef,renderRoom,e=>{endRoom(errorText(e))});
 codeTimer=setTimeout(()=>{if(!activeMember)endRoom('Código expirado. Gere outro.')},600000);
 expireTimer=setTimeout(()=>endRoom('Sessão expirada. Gere outro código.'),7200000);
 }catch(e){console.error('Karaoke Connect V4.2 — etapa:',phase,'código:',e?.code||e?.name||'unknown');await endRoom(phase+': '+errorText(e))}
 finally{starting=false;if(!roomRef)$('start').disabled=false}
};
$('end').onclick=()=>endRoom();
