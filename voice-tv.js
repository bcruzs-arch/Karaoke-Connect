import {$,db,ref,set,remove,show} from './pair-core.js?v=4.0.0';
import {peerForLocal,gatherIce,connectionStatus,validSignal,statsValues,setLatencyPreference} from './voice.js?v=4.2.0';

export function createVoiceReceiver(){
 let pc=null,activeKey=null,epoch=0,timer=null,previous=null,answerRef=null,statsBusy=false,receiver=null;
 const output=$('voiceAudio'),hear=$('voiceHear'),silent=$('voiceSilence'),volume=$('voiceVolume');
 function status(t){show('voiceTvStatus',t)}
 function resetStats(){for(const id of ['voiceRtt','voiceBuffer','voiceMinimum','voiceTarget'])show(id,'—');previous=null;statsBusy=false}
 const mode=$('latencyMode');
 function tune(){
  if(!receiver){show('latencySupport','O ajuste será aplicado quando a voz conectar.');return}
  const result=setLatencyPreference(receiver,mode.value);
  if(result.method==='target')show('latencySupport',result.ms===null?'Buffer automático do navegador.':'Alvo solicitado: '+result.ms+' ms. O buffer real pode ser maior.');
  else if(result.method==='legacy')show('latencySupport',result.ms===null?'Modo automático (compatibilidade antiga).':'Navegador antigo: mínimo de 0 ms solicitado; a redução real não é garantida.');
  else show('latencySupport','Este navegador não permite ajustar o buffer WebRTC. O modo automático será mantido.');
 }
 mode.onchange=tune;
 function closePeer(){
  epoch++;clearInterval(timer);timer=null;if(pc){try{pc.close()}catch{}pc=null}receiver=null;show('latencySupport','O ajuste será aplicado quando a voz conectar.');
  output.pause();output.muted=true;output.srcObject=null;
  hear.disabled=true;silent.disabled=true;resetStats();
 }
 function stop(){closePeer();const old=answerRef;answerRef=null;activeKey=null;if(old)remove(old).catch(()=>{});status('Aguardando microfone do celular.')}
 function watch(local,current){if(pc!==local||current!==epoch)return;
  switch(connectionStatus(local)){
   case 'connected':status(output.muted?'Voz recebida. Toque em Ouvir voz (volume baixo).':'Voz conectada.');break;
   case 'failed':status('Conexão de voz falhou. Verifique a rede Wi-Fi.');break;
   case 'disconnected':status('Voz desconectada da rede.');break;
  }
 }
 async function measure(local,current){
  if(statsBusy||local!==pc||current!==epoch)return;statsBusy=true;
  try{const report=await local.getStats();if(current!==epoch||local!==pc)return;const m=statsValues(report,previous);previous=m.next;
   show('voiceRtt',m.rtt===null?'—':Math.round(m.rtt)+' ms');
   show('voiceBuffer',m.buffer===null?'—':Math.round(m.buffer)+' ms');
   show('voiceMinimum',m.minimum===null?'—':Math.round(m.minimum)+' ms');
   show('voiceTarget',m.target===null?'—':Math.round(m.target)+' ms');
  }catch{}finally{if(current===epoch)statsBusy=false}
 }
 async function receive(rid,member,offer){
  if(!rid||!member||!validSignal(offer)){if(activeKey)stop();return}
  const key=rid+':'+member+':'+offer.id;if(key===activeKey)return;
  closePeer();activeKey=key;const current=epoch;
  answerRef=ref(db,'rooms/'+rid+'/voice/answer');
  status('Conectando microfone…');
  try{
   const local=peerForLocal();pc=local;
   local.ontrack=e=>{
    if(current!==epoch||pc!==local||e.track.kind!=='audio')return;
    receiver=e.receiver||local.getReceivers?.().find(r=>r.track?.kind==='audio')||null;tune();
    output.muted=true;output.volume=Math.min(1,Math.max(0,Number(volume.value)/100||0));output.srcObject=e.streams?.[0]||new MediaStream([e.track]);
    // Do not output audible audio until the TV operator explicitly enables it.
    hear.disabled=false;silent.disabled=false;status('Voz recebida. Abaixe o volume da TV e toque em Ouvir voz.');
   };
   local.onconnectionstatechange=local.oniceconnectionstatechange=()=>watch(local,current);
   await local.setRemoteDescription({type:'offer',sdp:offer.sdp});
   if(current!==epoch)return;
   if(!receiver){receiver=local.getReceivers?.().find(r=>r.track?.kind==='audio')||null;tune()}
   await local.setLocalDescription(await local.createAnswer());
   const sdp=await gatherIce(local);if(current!==epoch)return;
   await set(answerRef,{id:offer.id,sdp});if(current!==epoch)return;
   timer=setInterval(()=>measure(local,current),1000);watch(local,current);
  }catch(e){if(current!==epoch)return;closePeer();status(/permission.denied/i.test((e?.code||'')+' '+(e?.message||''))?'Sinal de voz bloqueado. Confira as regras V4.':e?.message?.includes('WebRTC')||e?.message?.includes('candidatos')?e.message:'Não foi possível receber a voz. Desligue e reative o microfone no celular.')}
 }
 hear.onclick=async()=>{
  if(!output.srcObject)return;
  try{output.volume=Math.min(1,Math.max(0,Number(volume.value)/100||0));output.muted=false;await output.play();status('Voz audível na TV. Se houver eco, silencie imediatamente.')}
  catch(e){output.muted=true;status('O navegador bloqueou o som. Toque em Ouvir voz novamente.')}
 };
 silent.onclick=()=>{output.muted=true;output.pause();status('Saída de voz silenciada. Use Ouvir voz para reativar.')};
 volume.oninput=volume.onchange=()=>{output.volume=Math.min(1,Math.max(0,Number(volume.value)/100||0));show('voiceVolumeText',volume.value+'%')};
 output.muted=true;output.volume=0.1;hear.disabled=true;silent.disabled=true;
 window.addEventListener('pagehide',()=>{closePeer()});
 return {receive,stop};
}
