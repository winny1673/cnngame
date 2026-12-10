let missedCalls=17;
try{missedCalls=Number(sessionStorage.getItem('blindspot.missed'))||17}catch{}
document.querySelector('#missed').textContent='林沅　／　'+missedCalls+' 通未接來電';
const dialogue=document.querySelector('#dialogue');
const lab=document.querySelector('#lab');
const photo=new Image();
const screenFace=document.createElement('canvas');
screenFace.width=540;
screenFace.height=1080;
const ink=screenFace.getContext('2d');
const glass=new T.CanvasTexture(screenFace);
glass.colorSpace=T.SRGBColorSpace;
glass.anisotropy=4;
function casing(w,h,d,r,x,y,z,mat){
  const path=new T.Shape();
  path.moveTo(r,0);
  path.lineTo(w-r,0);
  path.quadraticCurveTo(w,0,w,r);
  path.lineTo(w,h-r);
  path.quadraticCurveTo(w,h,w-r,h);
  path.lineTo(r,h);
  path.quadraticCurveTo(0,h,0,h-r);
  path.lineTo(0,r);
  path.quadraticCurveTo(0,0,r,0);
  const mesh=new T.Mesh(new T.ExtrudeGeometry(path,{depth:d,bevelSegments:3,bevelSize:.0007,bevelThickness:.00065}),mat);
  mesh.position.set(x-w/2,y-h/2,z-d/2);
  phone.add(mesh);
}
const graphite=new T.MeshStandardMaterial({color:0x172630,metalness:.32,roughness:.28});
const phoneTrim=new T.MeshStandardMaterial({color:0x90adb8,metalness:.5,roughness:.26});
casing(.111,.221,.01,.014,0,0,0,phoneTrim);
casing(.109,.219,.003,.013,0,0,.005,black);
casing(.108,.218,.002,.013,0,0,-.0055,graphite);
casing(.046,.046,.004,.01,-.025,.077,-.009,trim);
for(const [x,y] of [[-.034,.086],[-.016,.068]]){
  for(const [radius,mat,z] of [[.009,phoneTrim,-.012],[.007,black,-.013],[.004,metal,-.014]]){
    const piece=new T.Mesh(new T.CylinderGeometry(radius,radius,.0017,32),mat);
    piece.rotation.x=Math.PI/2;
    piece.position.set(x,y,z);
    phone.add(piece);
  }
}
for(const y of [.024,.047])casing(.002,.017,.004,.0008,-.056,y,0,phoneTrim);
casing(.002,.032,.004,.0008,.056,.033,0,phoneTrim);
const touchscreen=new T.Mesh(new T.PlaneGeometry(.104,.208),new T.MeshBasicMaterial({map:glass,transparent:true}));
touchscreen.position.z=.0076;
phone.add(touchscreen);
let phoneDisabled=false,returnCall=false,identityKnown=false;
const speakerName=()=>identityKnown?'017':'沈硯';
const lines=[
  ['林沅','沈硯？聽得到嗎？應個聲。'],
  ['我','聽得到。妳從幾點開始找我的？'],
  ['林沅','你先聽我說。雨港公寓有人墜樓了。出事前，有人報警說自己有危險。'],
  ['我','報案的人住幾樓？'],
  ['林沅','他只傳了一張門牌照。我轉給你了。你用晶片讀讀看。'],
  ['林沅','山裡還有一班 N17，會停在公寓門口。'],
  ['我','林沅？……掛了。']
];
let callState='incoming';
let line=0;
let solved=false;
let audioCtx;
function tone(hz,duration,delay=0){
  if(!window.AudioContext)return;
  audioCtx??=new AudioContext();
  const osc=audioCtx.createOscillator(), gain=audioCtx.createGain();
  const at=audioCtx.currentTime+delay;
  osc.frequency.value=hz;
  gain.gain.setValueAtTime(.045,at);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(at);
  osc.stop(at+duration);
}
function drawPhone(){
  const c=ink;
  c.clearRect(0,0,540,1080);
  c.save();
  c.beginPath();
  c.roundRect(0,0,540,1080,51);
  c.clip();
  const bg=c.createLinearGradient(0,0,480,1080);
  bg.addColorStop(0,'#17414d');
  bg.addColorStop(.55,'#0c212f');
  bg.addColorStop(1,'#07151b');
  c.fillStyle=bg;
  c.fillRect(0,0,540,1080);
  function text(value,y,size,color='#e5f7f7',x=270){
    c.fillStyle=color;
    c.textAlign='center';
    c.font='500 '+size+'px "PingFang TC", sans-serif';
    c.fillText(value,x,y);
  }
  function rect(x,y,w,h,r,color){
    c.fillStyle=color;
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fill();
  }
  if(callState!=='home')text('22:43',55,25,'white',78);
  rect(194,20,152,40,21,'#04080b');
  text('▂▄▆  82%',54,21,'white',448);
  rect(183,1050,174,7,4,'#d9e4eb');
  if(callState==='home'){
    paintHome(text,rect,c);
  }else if(callState==='book'){
    text('案件簿',146,47);
    text('點名稱重測　·　點組數看解法',202,25,'#95d9ce');
    Object.keys(cases).forEach((key,i)=>{
      const top=234+i*151,r=records[key],tested=!!r?.previous;
      rect(28,top,484,136,20,tested?'#214651':'#152f39');
      text(tested?cases[key][0]:'證物 0'+(i+1),top+54,32,tested?'#eefafa':'#90a8af',137);
      text(tested?solutionCount(key)+'  ›':'—',top+54,31,tested?'#8cf5cf':'#789699',400);
      text(tested?(r.done?'已解開':'未解開')+'   ·   上次預測  '+r.previous.guess:'完成首次分析後開放',top+105,24,'#bbd0d4');
    });
    rect(28,856,484,82,18,'#85e4cc');text('調查筆記',909,32,'#082628');
    text('‹  回到桌面',1006,29,'#bde0e3');
  }else if(callState==='notes'){
    text('調查筆記',147,43);
    text('調查人　'+speakerName(),204,26,'#8adccf');
    let y=276;
    for(const entry of (evidenceSummary()||'還沒有確認的線索。').split('\n')){
      let line='';
      for(const ch of entry){
        c.font='500 25px "PingFang TC", sans-serif';
        if(c.measureText(line+ch).width>461){text(line,y,25);y+=37;line=''}
        line+=ch;
      }
      text(line,y,25);y+=67;
    }
    rect(38,919,464,91,18,'#85e4cc');text('返回案件簿',978,32,'#082628');
  }else if(callState==='dial'){
    text('緊急通話',240,37,'#a1dfd0');text('110',440,106);
    text('警察局　／　報案',530,34);
    rect(72,812,396,114,57,'#7cf3c4');text('撥出',886,44,'#092d2a');
  }else if(callState==='disabled'){
    c.fillStyle='#020304';c.fillRect(0,0,540,1080);
  }else if(callState==='incoming'||callState==='talk'){
    text(callState==='incoming'?'加密來電':'通話中',189,33,'#8ae3dc');
    text('林沅',295,68);
    text(callState==='incoming'?(returnCall?'助手　／　行動電話':missedCalls+' 通未接來電'):'通話中',358,30,'#b1c8d0');
    for(let k=0;k<55;k++){
      const h=10+Math.abs(Math.sin(k*.68)*Math.cos(k*.15))*115;
      rect(52+k*8,539-h/2,4,h,2,'#75dace');
    }
    if(callState==='incoming'){
      rect(72,812,396,114,57,'#7cf3c4');
      text('接聽來電',886,44,'#092d2a');
    }else text('點擊下方對話繼續',760,32);
  }else if(callState==='note'){
    rect(26,134,488,638,12,'#e9e3cf');
    text('鑑識組　／　交班單',227,37,'#243e44');
    const note=['門牌上的數字分開讀。','用 SVHN，先試 '+winningRows('door')[0].values[0]+' 輪。'];
    note.forEach((value,i)=>text(value,337+i*72,30,'#233238'));
    rect(54,813,432,116,24,'#88f3d5');
    text('返回附件',887,42,'#072723');
  }else{
    text('林沅　／　附件 01',148,34,'#a4c3cb');
    rect(54,949,432,78,20,'#295460');text('案件簿  ·  重測權重  ›',1000,30,'#99f8dc');
    text('雨港公寓',249,58);
    if(photo.naturalWidth){
      c.save();
      c.beginPath();c.rect(30,305,480,241);c.clip();
      c.filter=solved?'none':'blur(16px)';
      c.drawImage(photo,18,298,504,255);
      c.restore();
    }
    text(solved?'門牌 307　已記入案件簿':'門牌影像　讀取不清',618,33);
    rect(54,667,432,95,19,'#264751');
    text('閱讀交班單　›',728,34);
    rect(54,813,432,116,24,'#88f3d5');
    text(solved?'重新鑑識':'開啟影像鑑識',887,42,'#072723');
  }
  c.strokeStyle='#dbffff55';
  c.lineWidth=1.8;
  c.beginPath();c.moveTo(540,74);c.lineTo(475,120);c.lineTo(460,160);c.lineTo(408,198);
  c.moveTo(475,120);c.lineTo(491,159);c.lineTo(487,180);c.stroke();
  c.restore();
  glass.needsUpdate=true;
}
photo.onload=drawPhone;
photo.src=doorPhoto;
drawPhone();
function resumePhone(){
  dialogue.hidden=callState!=='talk';
  if(callState==='incoming'){tone(660,.28);tone(880,.35,.21)}
}
function suspendPhone(){dialogue.hidden=true}
function nextLine(){
  const script=returnCall?lastCall:lines;
  if(line>=script.length){
    if(returnCall){
      returnCall=false;line=lines.length;callState='home';dialogue.hidden=true;
      pocket.textContent='手機　P';drawPhone();inspect(false);chooseEnding();return;
    }
    callState='home';
    phone.rotation.set(0,0,0);zoom=1;
    addBusStop();
    dialogue.hidden=true;
    tone(960,.25);
  }else{
    dialogue.hidden=false;
    dialogue.querySelector('b').textContent=script[line][0]==='我'?speakerName():script[line][0];
    dialogue.querySelector('div').textContent=script[line][1];
  }
  drawPhone();
}
dialogue.onclick=()=>{

  line++;
  nextLine();
};
function touchPhone(){
  pick.setFromCamera(pointer,lensCamera);
  const hit=pick.intersectObject(phone,true)[0];
  if(hit?.object!==touchscreen)return;
  const x=hit.uv.x*540,y=(1-hit.uv.y)*1080;
  if(phoneDisabled)return;
  if(y>=1030&&['attachment','book','notes','note'].includes(callState)){callState='home';drawPhone();return}
  if(callState==='home'){touchHome(x,y);return}
  if(callState==='book'){
    if(x<28||x>512)return;
    const i=Math.floor((y-234)/151),key=Object.keys(cases)[i];
    if(key&&y-234-i*151<136&&records[key]?.previous){
      if(x>=295)showSolutions(key);else openLab(key);
      return;
    }
    if(y>=856&&y<=938)callState='notes';
    else if(y>=950&&y<1040)callState='home';
    drawPhone();return;
  }
  if(callState==='notes'){if(y>918&&y<1011){callState='book';drawPhone()}return}
  if(callState==='attachment'&&x>54&&x<486&&y>949&&y<1027){toggleCasebook();return}
  if(callState==='dial'&&x>72&&x<468&&y>812&&y<926){cutLine();return}
  if(callState==='incoming' && x>72 && x<468 && y>812 && y<926){
    callState='talk';
    tone(530,.16);
    nextLine();
  }else if(callState==='attachment' && x>54 && x<486 && y>667 && y<762){
    callState='note';
    drawPhone();
  }else if(callState==='note' && x>54 && x<486 && y>813 && y<929){
    callState='attachment';
    drawPhone();
  }else if(callState==='attachment' && x>30 && x<510 &&
           ((y>305 && y<546)||(y>813 && y<929))){
    openLab();
  }
}

const lastCall=[
  ['林沅','沈硯？聽得到嗎？應個聲。'],
  ['我','妳剛才也這樣叫我。錄影裡，答話的是站在門口的那個人。'],
  ['林沅','……你看到哪裡了？'],
  ['我','看到沈硯死了。可我連他家茶葉放在哪裡都記得。'],
  ['林沅','他把記憶給了你。你醒來的第一天，還問我怎麼沒去接你下班。'],
  ['我','我也記得他掉下去以前，我想拉他一把。那十一秒，誰在動我的手？'],
  ['林沅','我。是我讓你鬆手的。'],
  ['我','妳一直打給我，非要我回來查自己的案子。妳到底要我做什麼？'],
  ['林沅','那份錄影只有你能刪。刪了它。你還能回去當你的偵探。']
];
function cutLine(){
  if(endingPath!=='dial'||phoneDisabled)return;
  phoneDisabled=true;callState='disabled';endingPath='warning';
  publicPhone.text='拿起紅電話報案';
  tone(440,.19);tone(155,.26,.29);drawPhone();
  phone.rotation.set(0,0,0);zoom=1;
  renderer.render(detail,lensCamera);
  say([['手機　／　通話未接通','林沅已遠端停用這支手機。'],['林沅','還想打給誰？我現在就接管你的身體。'],['我','只剩三十秒。衝出客廳，去電梯旁的紅電話！按住 Shift 跑。']],startOverride);
}
function ringBack(){
  storyBox.close();returnCall=true;line=0;callState='incoming';
  pocket.textContent='林沅來電　P';drawPhone();inspect(true);
}

function toggleCasebook(){
  if(!carrying||phoneDisabled||heldObject||shot)return;
  if(!inspecting)inspect(true);
  if(callState==='book'){inspect(false);return}
  if(!['home','attachment','note','notes'].includes(callState))return;
  callState='book';
  phone.rotation.set(0,0,0);zoom=1;
  drawPhone();
}

const solutions=document.querySelector('#solutions');
document.querySelector('#backList').onclick=()=>solutions.close();
function showSolutions(key){
  if(!records[key]?.previous||playback)return;
  const rows=solutions.querySelector('#rows');
  rows.replaceChildren();
  solutions.querySelector('h2').textContent=cases[key][0]+'　可解 '+solutionCount(key);
  winningRows(key).forEach((row,i)=>{
    const [epochs,batch,lr,drop,patience]=row.values;
    const choice=document.createElement('button');
    choice.textContent=(i===0?'★ 最高分　':'')+percent(row[key].score)+'　'+epochs+' 輪　Batch '+batch+'　LR '+lr+
      '　Dropout '+Math.round(drop*100)+'%　耐心 '+patience;
    choice.onclick=()=>{
      solutions.close();
      if(!lab.open)openLab(key);
      Object.assign(config,settingsFor(row,'Dropout'));
      options();
      advice.textContent='已載入這組設定。按「開始分析」查看結果。';
    };
    rows.append(choice);
  });
  solutions.showModal();solutions.scrollTop=0;
}
const apps=[
  ['attachment','門牌附件','#78ded0'],['book','案件簿','#f5c784'],
  ['notes','調查筆記','#98c3f4'],['note','交班單','#d6bbf6']
];
function paintHome(text,rect,c){
  text('22:43',235,88);
  text('雨港市　／　夜間小雨',301,28,'#b4d2db');
  rect(35,355,470,110,26,'#ffffff13');
  const count=Object.values(records).filter(r=>r.done).length;
  text('已確認證物　'+count+' / 4',404,32);
  rect(79,429,382,7,3,'#54777e');
  if(count)rect(79,429,382*count/4,7,3,'#85ead2');
  apps.forEach(([,name,color],i)=>{
    const x=147+(i%2)*246,y=566+Math.floor(i/2)*231;
    rect(x-61,y-61,122,122,31,color);
    c.save();c.translate(x,y);c.strokeStyle='#102937';c.lineWidth=6;c.lineCap='round';c.lineJoin='round';
    const paths=[
      'M-33 -26 H33 V26 H-33 Z M-30 18 L-10 -4 L5 10 L17 0 L32 14 M13 -14 h4',
      'M-34 -22 H-9 L0 -12 H34 V27 H-34 Z M-33 -4 H33',
      'M-24 -32 H25 V32 H-24 Z M-32 -17 H-17 M-32 0 H-17 M-32 17 H-17 M-5 -13 H13 M-5 2 H13',
      'M-28 -23 H-13 M13 -23 H28 V32 H-28 V-23 M-12 -30 H12 V-16 H-12 Z M-13 6 L-4 15 L14 -3'
    ];
    c.stroke(new Path2D(paths[i]));c.restore();
    text(name,y+107,30,'#e5f7f7',x);
  });
  text('Tab　快速開啟案件簿',1003,24,'#a7ccce');
}
function touchHome(x,y){
  apps.forEach(([state],i)=>{
    const dx=x-147-(i%2)*246,dy=y-566-Math.floor(i/2)*231;
    if(Math.abs(dx)<103&&dy>-79&&dy<125){callState=state;drawPhone()}
  });
}
