const opening=document.querySelector('#opening');
const thought=document.querySelector('#thought');
const openingLines=[
  '山裡連盞路燈都沒有。口袋裡倒有張打過孔的車票。',
  '我明明坐在最後一排。有人叫我下車嗎？',
  '是我的鈴聲。原來手機掉在長椅上了。'
];
let openingStep=-1,introStart=0,introDuration=2600;
let lineTimer;
let ringTimer;
footer.hidden=true;
hint.hidden=pin.hidden=true;
function stopRinging(){
  clearInterval(ringTimer);
  ringTimer=null;
}
function startRinging(){
  if(ringTimer)return;
  function ring(){
    if(document.hidden || area!==outside || inspecting || item.open)return;
    tone(660,.34);
    tone(880,.4,.22);
    tone(660,.3,.48);
  }
  ring();
  ringTimer=setInterval(ring,2700);
}
function finishOpening(){
  clearTimeout(lineTimer);
  if(opening.classList.contains('leaving'))return;
  opening.classList.add('leaving');
  const progress=clamp((performance.now()-introStart)/introDuration,0,1);
  introDuration=500;introStart=performance.now()-progress*introDuration;
  setTimeout(()=>{
  opening.hidden=true;
  footer.hidden=false;
  keys.clear();
  startRinging();
  showControls();
  },lowMotion.matches?0:560);
}
function advanceOpening(){
  clearTimeout(lineTimer);
  if(opening.classList.contains('leaving'))return;
  openingStep++;
  if(openingStep===openingLines.length){finishOpening();return}
  if(openingStep===2)startRinging();
  thought.querySelector('span').textContent=openingLines[openingStep];
  if(!lowMotion.matches)thought.querySelector('span').animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:400});
  lineTimer=setTimeout(advanceOpening,3600);
}
document.querySelector('#begin').onclick=()=>{
  if(window.AudioContext){
    audioCtx??=new AudioContext();
    audioCtx.resume().catch(()=>{});
  }
  introStart=performance.now();
  document.querySelector('#titlePage').inert=true;
  document.querySelector('#prologue').hidden=false;
  opening.classList.add('story');
  thought.focus();
  advanceOpening();
};
thought.onclick=advanceOpening;
document.querySelector('#skip').onclick=finishOpening;
addEventListener('keydown',e=>{
  if(opening.hidden || openingStep<0 || e.repeat)return;
  if(e.code==='Escape')finishOpening();
});
