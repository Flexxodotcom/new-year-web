const MUSIC_FILE='https://soft-frangollo-0d6e42.netlify.app/assets/music.mp3', VOLUME=0.35;
(()=>{
const note=document.getElementById('note'), cover=document.getElementById('cover');
const AC=window.AudioContext||window.webkitAudioContext, local=location.protocol==='file:';
let ac,gain,audio,on=false,started=false,timer;
const data=local?null:fetch(MUSIC_FILE).then(r=>r.ok?r.arrayBuffer():Promise.reject(Error('music missing')));
if(data)data.catch(()=>{});
function label(){note.textContent=on?'❚❚ pause':'♫ play';note.setAttribute('aria-label',on?'pause music':'play music')}
function ramp(to,sec){const g=gain.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(to,t+sec)}
function fadeFile(to,sec){clearInterval(timer);const from=audio.volume,t0=Date.now();timer=setInterval(()=>{const k=Math.min(1,(Date.now()-t0)/sec/1000);audio.volume=from+(to-from)*k;if(k===1){clearInterval(timer);if(!to)audio.pause()}},40)}
function setup(){
 if(local){audio=new Audio(MUSIC_FILE);audio.loop=true;audio.volume=0;return}
 ac=new AC();gain=ac.createGain();gain.gain.value=0;gain.connect(ac.destination);
 if(navigator.audioSession)navigator.audioSession.type='playback';
 data.then(b=>ac.decodeAudioData(b)).then(buf=>{
  const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.loopStart=.5;s.loopEnd=buf.duration-.5;s.connect(gain);s.start(0,.5);
  if(on)ramp(VOLUME,4);
 }).catch(()=>{on=false;label()});
}
function play(){
 if(!ac&&!audio)setup();
 on=started=true;label();clearTimeout(timer);
 if(audio){audio.play().then(()=>fadeFile(VOLUME,4)).catch(()=>{on=false;label()});return}
 ac.resume();ramp(VOLUME,3);
}
function pause(){
 on=false;label();
 if(audio){fadeFile(0,1.2);return}
 ramp(0,1.2);timer=setTimeout(()=>ac.suspend(),1300);
}
note.onclick=()=>on?pause():play();
cover.addEventListener('click',()=>{if(!started)play()});
document.addEventListener('visibilitychange',()=>{if(ac&&on)document.hidden?ac.suspend():ac.resume()});
label();
})();