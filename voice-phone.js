import {$,db,ref,set,remove,onDisconnect,randomId,show} from './pair-core.js?v=4.0.0';
import {peerForLocal,gatherIce,connectionStatus,validSignal,stopTracks} from './voice.js?v=4.0.0';

export function createVoiceSender(getRoom){
 let pc=null,stream=null,offerRef=null,activeId=null,epoch=0,working=false,answerApplying=false,answered=false,timer=null,cleanup=Promise.resolve();
 const idle='Microfone desligado.';
 const startButton=$('voiceStart'),stopButton=$('voiceStop'),muteButton=$('voiceMute');
 function buttons(){startButton.disabled=working||!!stream||!!pc;stopButton.disabled=!working&&!stream&&!pc;muteButton.disabled=!stream;muteButton.textContent=stream&&stream.getAudioTracks()[0]?.enabled===false?'Reativar voz':'Silenciar voz'}
 function status(text){show('voiceStatus',text)}
 function stop(message=idle){
  const old=offerRef;epoch++;clearTimeout(timer);timer=null;activeId=null;answerApplying=answered=false;offerRef=null;working=false;
  stopTracks(stream);stream=null;if(pc){try{pc.close()}catch{}pc=null}buttons();status(message);
  if(old){
   startButton.disabled=true;
   cleanup=cleanup.then(async()=>{try{await remove(old)}catch{}try{await onDisconnect(old).cancel()}catch{}}).finally(()=>{buttons()});
  }
  return cleanup;
 }
 function watchConnection(local,current){
  if(current!==epoch||local!==pc)return;
  switch(connectionStatus(local)){
   case 'connected':clearTimeout(timer);timer=null;status('Voz conectada. Ative a saída de áudio na TV.');break;
   case 'failed':stop('Conexão de voz falhou. Confira se os aparelhos estão na mesma rede Wi-Fi.');break;
   case 'disconnected':status('Rede interrompida. Aguardando reconexão…');clearTimeout(timer);timer=setTimeout(()=>{if(current===epoch&&connectionStatus(local)!=='connected')stop('Conexão de voz interrompida. Tente novamente.')},8000);break;
  }
 }
 async function start(){
  if(working||stream||pc)return;
  const rid=getRoom();if(!rid){status('Pareie a TV primeiro.');return}
  if(!navigator.mediaDevices?.getUserMedia){status('Este navegador não disponibiliza microfone por HTTPS.');return}
  working=true;const current=++epoch;buttons();status('Solicitando microfone…');
  let captured=null;
  try{
   // Start capture from the explicit user action (especially Safari/iOS).
   captured=await navigator.mediaDevices.getUserMedia({audio:{channelCount:{ideal:1},echoCancellation:{ideal:true},noiseSuppression:{ideal:true},autoGainControl:{ideal:true}},video:false});
   if(current!==epoch||getRoom()!==rid){stopTracks(captured);return}
   stream=captured;buttons();await cleanup;
   if(current!==epoch||getRoom()!==rid)return;
   const local=peerForLocal();pc=local;activeId=randomId();answerApplying=answered=false;
   for(const track of stream.getAudioTracks()){
    local.addTrack(track,stream);
    track.addEventListener?.('ended',()=>{if(current===epoch)stop('O microfone foi interrompido.')},{once:true});
   }
   local.onconnectionstatechange=local.oniceconnectionstatechange=()=>watchConnection(local,current);
   status('Preparando conexão direta…');
   await local.setLocalDescription(await local.createOffer());const sdp=await gatherIce(local);
   if(current!==epoch||getRoom()!==rid)return;
   const r=ref(db,'rooms/'+rid+'/voice/offer');offerRef=r;
   status('Aguardando resposta da TV…');
   await set(r,{id:activeId,sdp});
   if(current!==epoch)return;
   await onDisconnect(r).remove();
   if(current!==epoch)return;working=false;buttons();
   if(connectionStatus(local)!=='connected')timer=setTimeout(()=>{if(current===epoch&&connectionStatus(local)!=='connected')stop('A TV não respondeu à voz. Confira a versão V4 nas duas telas e o Wi-Fi.')},25000);
  }catch(e){
   if(current!==epoch){if(captured)stopTracks(captured);return}
   const msg=e?.name==='NotAllowedError'?'Permissão de microfone negada.':e?.name==='NotFoundError'?'Microfone não encontrado.':/permission.denied/i.test((e?.code||'')+' '+(e?.message||''))?'Firebase não permitiu o sinal de voz. Publique as regras da V4.':e?.message?.includes('WebRTC')||e?.message?.includes('candidatos')?e.message:'Não foi possível iniciar a voz. Teste o Wi-Fi e as permissões.';
   stop(msg);
  }
 }
 async function receive(answer){
  if(!validSignal(answer)||!pc||answer.id!==activeId||answered||answerApplying)return;
  const local=pc,current=epoch;answerApplying=true;
  try{await local.setRemoteDescription({type:'answer',sdp:answer.sdp});if(current===epoch){answered=true;watchConnection(local,current)}}
  catch(e){if(current===epoch)stop('A resposta de voz da TV não foi aceita. Tente novamente.')}
  finally{if(current===epoch)answerApplying=false}
 }
 startButton.onclick=start;stopButton.onclick=()=>stop();
 muteButton.onclick=()=>{if(!stream)return;const mute=stream.getAudioTracks().every(t=>t.enabled);for(const t of stream.getAudioTracks())t.enabled=!mute;buttons();status(mute?'Voz silenciada.':'Voz reativada.')};
 window.addEventListener('pagehide',()=>{stop()});
 buttons();return {receive,stop};
}
