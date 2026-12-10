// Use the original project assets so the offline HTML entry works without a build.
const soundFiles={
  lobby:['大廳一樓',.24],
  hall:['大廳三樓伴奏',.23],
  heartbeat:['心跳聲',.42],
  phone:['手機響',.48],
  cup:['杯子',.66],
  rain:['雨聲',.32],
  indoorSteps:['室內腳步聲',.39],
  outdoorSteps:['室外腳步聲',.39],
  landline:['紅電話',.64],
  background:['背景底音(混疊)',.20],
  coat:['拿外套',.65],
  jar:['拿茶罐',.64],
  analysis:['訓練資料咻咻咻',.36],
  detective:['偵探辦案主題曲',.22],
  ending:['無盡的黑(結局背景音樂)',.29],
  door:['開門',.66],
  lift:['電梯中背景音',.24],
  arrival:['電梯抵達樓層',.55],
  liftKey:['電梯按鍵',.56],
  menu:['選單介面觸控建一',.43],
  paper:['翻書抽紙',.63],
  touch:['觸鍵',.39],
  scare:['驚嚇點',.60]
};
const soundPlayers=new Map();
const soundLoops=new Set();
let gameSoundStarted=false,stationRinging=false;

function soundPlayer(key){
  if(!soundPlayers.has(key)){
    const [name,volume]=soundFiles[key];
    const audio=new Audio('../../音效/'+encodeURIComponent(name)+'.mp3');
    audio.volume=volume;
    soundPlayers.set(key,audio);
  }
  return soundPlayers.get(key);
}
function playSound(key){
  if(!gameSoundStarted||document.hidden)return;
  const audio=soundPlayer(key);
  audio.currentTime=0;
  audio.play().catch(()=>{});
}
function setSoundLoop(key,on){
  if(!on){stopSoundLoop(key);return}
  if(soundLoops.has(key))return;
  soundLoops.add(key);
  const audio=soundPlayer(key);
  audio.loop=true;
  audio.play().catch(()=>{});
}
function stopSoundLoop(key){
  if(!soundLoops.delete(key))return;
  const audio=soundPlayers.get(key);
  audio.pause();
  audio.currentTime=0;
}
function startGameSound(){
  gameSoundStarted=true;
  playSound('menu');
  updateGameSound();
}
function updateGameSound(){
  if(!gameSoundStarted||document.hidden)return;
  const ending=filmActive||endingPath==='end';
  const urgent=chasing();
  const music=ending?'ending':urgent?null:area===liftRoom?'lift':
    lab.open||area===flat?'detective':area===hall?'hall':area===lobby?'lobby':'background';
  for(const key of ['ending','lift','detective','hall','lobby','background'])setSoundLoop(key,key===music);
  setSoundLoop('heartbeat',urgent);
  setSoundLoop('rain',!ending&&Boolean(area.road)&&!paused);
  setSoundLoop('phone',!ending&&!item.open&&!lab.open&&!storyBox.open&&
    (stationRinging&&area===outside||carrying&&!phoneDisabled&&callState==='incoming'));
  setSoundLoop('analysis',Boolean(playback)&&lab.open);
  if(filmActive||!opening.hidden||inspecting||shot||storyBox.open||item.open||lab.open||solutions.open){
    updateFootsteps(false);
  }
}
function updateFootsteps(moving){
  const audible=gameSoundStarted&&!document.hidden&&moving;
  setSoundLoop('outdoorSteps',audible&&Boolean(area.road));
  setSoundLoop('indoorSteps',audible&&!area.road);
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    for(const key of soundLoops)stopSoundLoop(key);
    for(const audio of soundPlayers.values())audio.pause();
  }else updateGameSound();
});
document.addEventListener('click',event=>{
  if(event.target.closest('button:not(#begin, #hint)'))playSound('menu');
},true);
