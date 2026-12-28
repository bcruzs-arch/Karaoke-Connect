// Transport of the microphone ONLY. Firebase is used exclusively for offer/answer signaling.
// No recording, no audio storage, no TURN relay in this local-network proof of concept.
export function peerForLocal(){
 if(typeof RTCPeerConnection==='undefined')throw Error('Este navegador não oferece WebRTC.');
 return new RTCPeerConnection({iceServers:[],iceTransportPolicy:'all',bundlePolicy:'max-bundle'});
}
export function gatherIce(pc,timeout=6500){
 return new Promise((resolve,reject)=>{
  let done=false,timer;
  const finish=()=>{
   if(done)return;done=true;clearTimeout(timer);
   pc.removeEventListener('icegatheringstatechange',check);pc.removeEventListener('icecandidate',candidate);
   const desc=pc.localDescription;
   if(!desc?.sdp||!/(?:^|\r?\n)a=candidate:/m.test(desc.sdp))reject(Error('Sem candidatos de rede local. Confira o Wi-Fi e a compatibilidade do navegador.'));
   else resolve(desc.sdp);
  };
  const check=()=>{if(pc.iceGatheringState==='complete')finish()};
  const candidate=e=>{if(e.candidate===null)finish()};
  timer=setTimeout(finish,timeout);
  pc.addEventListener('icegatheringstatechange',check);pc.addEventListener('icecandidate',candidate);check();
 });
}
export function connectionStatus(pc){
 const c=pc.connectionState,i=pc.iceConnectionState;
 if(c==='failed'||i==='failed')return 'failed';
 if(c==='closed'||i==='closed')return 'closed';
 if(c==='disconnected'||i==='disconnected')return 'disconnected';
 if(c==='connected'||i==='connected'||i==='completed')return 'connected';
 return 'connecting';
}
export function validSignal(signal){return !!(signal&&typeof signal.id==='string'&&/^[a-f0-9]{32}$/.test(signal.id)&&typeof signal.sdp==='string'&&signal.sdp.length>=10&&signal.sdp.length<=20000)}
export function stopTracks(stream){if(stream)for(const track of stream.getTracks())track.stop()}
export function statsValues(report,previous){
 let audio=null,route=null,transport=null;
 report.forEach(r=>{
  if(r.type==='inbound-rtp'&&(r.kind==='audio'||r.mediaType==='audio'))audio=r;
  if(r.type==='transport'&&r.selectedCandidatePairId)transport=r;
  if(r.type==='candidate-pair'&&r.state==='succeeded'&&(r.nominated||r.selected))route=r;
 });
 if(transport)route=report.get(transport.selectedCandidatePairId)||route;
 let buffer=null,next=null;
 if(audio&&Number.isFinite(audio.jitterBufferDelay)&&Number.isFinite(audio.jitterBufferEmittedCount)){
  next={id:audio.id,delay:audio.jitterBufferDelay,count:audio.jitterBufferEmittedCount};
  const count=previous?.id===next.id?next.count-previous.count:next.count;
  const delay=previous?.id===next.id?next.delay-previous.delay:next.delay;
  if(count>0&&delay>=0)buffer=1000*delay/count;
 }
 return {rtt:route&&Number.isFinite(route.currentRoundTripTime)?route.currentRoundTripTime*1000:null,buffer,next};
}
