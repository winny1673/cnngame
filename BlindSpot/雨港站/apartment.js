const outside={world:scene,road,rain,name:'雨港站',bounds:{x:[-9,9],z:[-9,1.8]},blocks:obstacle,actions:[]};
let area=outside;
const item=document.querySelector('#item');
item.querySelector('button').onclick=()=>item.close();
function readItem(title,body){
  keys.clear();
  item.querySelector('h2').textContent=title;
  item.querySelector('p').textContent=body;
  item.showModal();
}
function enter(next,x,z,yaw=0){
  keys.clear();
  drag=null;
  if((area===town&&next===lobby)||(area===hall&&next===flat)||(area===flat&&next===hall))playSound('door');
  area=next;
  player.set(x,0,z);
  target.set(yaw,initialPitch);
  if(next===hall&&chasing())target.x=Math.atan2(x-.97,z+2.2);
  footer.querySelector('strong').textContent=area.name;
  button.hidden=!area.road;
  canvas.animate([{opacity:.1},{opacity:1}],{duration:420});
  showControls();
}
function interact(room,x,y,z,text,use,range=2,radius=1){
  room.actions.push({at:point(x,y,z),text,use,range:range+.6,radius});
}
function nearby(){
  const forward=point(0,0,-1).applyEuler(camera.rotation);
  let best=null,score=-Infinity;
  for(const action of area.actions){
    if(!allowedAction(action))continue;
    const offset=action.at.clone().sub(player);
    const distance=offset.length();
    const facing=offset.normalize().dot(forward);
    if(distance>action.range || facing<.32)continue;
    const rank=facing-distance*.13;
    if(rank>score){best=action;score=rank}
  }
  return best;
}
function block(room,x,y,z,w,h,d,mat,solid=false){
  if(mat===timber)mat=indoor.wood;
  if(mat===cement)mat=indoor.plaster;
  const m=new T.Mesh(cube,mat);
  m.position.set(x,groundY+y,z);
  m.scale.set(w,h,d);
  room.world.add(m);
  if(solid)room.blocks.push(new T.Box3().setFromObject(m).expandByScalar(.2));
  return m;
}
function lampAt(room,x,z,color,power,height=2.74){
  const l=new T.PointLight(color,power,7);
  l.position.set(x,groundY+height,z);
  room.world.add(l);
}
const brass=new T.MeshStandardMaterial({color:0xb28a50,metalness:.46,roughness:.57,roughnessMap:indoor.plaster.map,bumpMap:indoor.plaster.map,bumpScale:.0006});
const linen=new T.MeshStandardMaterial({color:0xb7a991,roughness:1});
const wine=new T.MeshStandardMaterial({color:0x682133,roughness:.92});
function interior(name,w,d,guide,wall=cement){
  const world=new T.Scene();
  const room={world,name,guide,w,d,actions:[],blocks:[],bounds:{x:[-w/2+.35,w/2-.35],z:[-d/2+.38,d/2-.38]}};
  world.add(new T.HemisphereLight(0xc0d7ee,0x7b584b,.67));
  for(let x=-w/2;x<w/2;x+=1)
    block(room,x+.5,-.05,0,.997,.1,d,wall===linen?timber:indoor.stone);
  block(room,0,3.15,0,w,.1,d,indoor.ceiling);
  for(const side of [-1,1]){
    for(const [y,h,mat] of [[1.55,3.1,wall===steel?steel:indoor.plaster],[.49,.98,wall===steel?steel:indoor.panels],[1.01,.04,brass],[.07,.14,metal]]){
      const depth=y===1.55?.08:.15;
      block(room,side*w/2,y,0,depth,h,d,mat);
      block(room,0,y,side*d/2,w,h,depth,mat);
    }
  }
  if(wall!==steel){
    wallDetails(room);
    if(wall!==linen)for(const s of [-1,1])block(room,s*(w/2-.38),.005,0,.02,.008,d,brass);
  }
  return room;
}
function overhead(room,x,z,warm){
  block(room,x,3.03,z,1.28,.1,.32,metal);
  block(room,x,2.97,z,1.15,.03,.24,warm?gold:cyan);
  lampAt(room,x,z,warm?0xffb776:0x81dafe,11);
}
function doorway(room,z,caption,lift=false){
  const sign=Math.sign(z);
  const front=z-sign*.13;
  block(room,0,1.24,front,2.06,2.48,.13,metal);
  for(const s of [-1,1]){
    block(room,s*.452,1.16,front-sign*.08,.895,2.32,.055,lift?trim:timber);
    block(room,s*.94,1.21,front-sign*.14,.065,2.42,.095,brass);
    if(!lift)block(room,s*.13,1.06,front-sign*.15,.033,.45,.065,brass);
  }
  const board=block(room,0,2.57,front-sign*.1,1.55,.31,.045,label(caption,'#ffe5ae','#191a1b'));
  if(sign>0)board.rotation.y=Math.PI;
  block(room,1.18,1.19,front,.24,.42,.08,steel);
  block(room,1.18,1.2,front-sign*.05,.11,.09,.02,cyan);
}
const lobby=interior('雨港公寓　1F',7,8,'往前走，靠近電梯',ceramic);
const liftRoom=interior('電梯',3,3,'面向電梯門選擇樓層',steel);
const hall=interior('三樓走廊',4,12,'沿走廊找到 307 室');
const flat=interior('307 室',10,10,'餐桌在左側，穿過前方門洞可進書房',linen);
doorway(lobby,-4,'電梯　LIFT',true);
doorway(lobby,4,'公車站　EXIT');
overhead(lobby,0,-2,true);
overhead(lobby,0,2,false);
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  block(lobby,-3.34,1+i*.3,-1+j*.5,.18,.28,.47,brass);
  block(lobby,-3.23,1.06+i*.3,-1+j*.5,.05,.035,.34,black);
}
block(lobby,2.7,.52,-1,1.15,1.04,3,timber,true);
block(lobby,2.7,1.06,-1,1.22,.09,3.1,indoor.wood);
block(lobby,2.62,1.38,-1,.18,.51,.84,black);
doorway(liftRoom,-1.5,'1F　／　3F',true);
overhead(liftRoom,0,0,false);
function curtainedWindow(room,x,z,width){
  const panels=[];
  const inward=-Math.sign(z);
  const glass=new T.MeshBasicMaterial({color:0x506e84});
  block(room,x,1.72,z,width,1.95,.045,glass);
  for(const side of [-1,1]){
    block(room,x+side*width/2,1.72,z+inward*.04,.075,2.02,.075,indoor.wood);
  }
  block(room,x,.73,z+inward*.08,width+.18,.085,.21,indoor.wood);
  const pole=prop(new T.CylinderGeometry(.023,.023,width+.28,16),brass,x,2.8,z+inward*.135,room);
  pole.rotation.z=Math.PI/2;
  const fabric=new T.MeshStandardMaterial({
    color:0xc9b9a7,roughness:1,side:T.DoubleSide,
    bumpMap:indoor.wool.map,bumpScale:.0015,emissive:0x141319
  });
  for(const side of [-1,1]){
    const geo=new T.PlaneGeometry(1,1,96,12);
    const positions=geo.attributes.position;
    for(let i=0;i<positions.count;i++){
      const u=positions.getX(i)+.5,v=.5-positions.getY(i);
      const fold=Math.cos(u*Math.PI*16+v*.35);
      const gap=.025+.036*Math.sin(v*Math.PI);
      positions.setXYZ(i,side*(gap+u*(width/2+.045-gap)),2.74-2.13*v+.012*v*fold,
        inward*(.14+.045*fold+.02*v));
    }
    geo.computeVertexNormals();
    panels.push({mesh:prop(geo,fabric,x,0,z,room),side});
    for(let j=0;j<9;j++){
      prop(new T.TorusGeometry(.046,.006,6,16),brass,x+side*(.025+j*width/16),2.77,z+inward*.14,room).rotation.y=Math.PI/2;
    }
  }
  block(room,x,.4,z+inward*.1,width+.1,.72,.2,indoor.wood,true);
  return panels;
}
curtainedWindow(hall,0,-5.85,3.35);
block(hall,-.78,1.55,-2.2,2.44,3.1,.18,cement,true);
block(hall,-.78,1.65,-2.09,1.96,.37,.05,label('306 – 307　→','#ffe7ba','#172e32'));
for(let i=0;i<13;i++)block(hall,-1.93+i*.19,.52,-2.08,.135,1.04,.06,timber);
lampAt(hall,-1,-4,0xffb268,4,2.25);
doorway(hall,6,'電梯　LIFT',true);

for(const z of [-4,0,4]){
  overhead(hall,0,z,z!==0);
  for(const s of [-1,1]){
    const number=z===-4?(s<0?307:306):z===0?(s<0?303:304):(s<0?301:302);
    block(hall,s*1.82,1.66,z,.72,.21,.04,label(String(number),'#ffe4ad','#211b18')).rotation.y=-s*Math.PI/2;
    for(const edge of [-1,1])block(hall,s*1.86,1.18,z+.69*edge,.14,2.36,.075,metal);
    block(hall,s*1.91,1.16,z,.1,2.32,1.32,timber);
    block(hall,s*1.84,1,z+.43,.08,.055,.2,brass);
    block(hall,s*1.84,2.47,z,.08,.068,.65,gold);
  }
}
let floorNumber=1;
let pressed=false;
function board(floor){
  floorNumber=floor;
  pressed=false;
  enter(liftRoom,.36,.59,-.32);
  liftKeys.forEach(b=>b.position.z=-1.14);
}
interact(town,1,-.05,-11.6,'推開雨港公寓大門',()=>enter(lobby,0,2.65),2.3,1.45);
interact(town,sx,.04,-1.46,'搭 N17 回雨港站',()=>enter(outside,0,0),1.85,.49);
interact(lobby,0,-.1,3.78,'回到公寓前街區',()=>enter(town,1,-9.8,Math.PI));
interact(lobby,0,0,-3.78,'進入電梯',()=>!solved?readItem('樓層管制','林沅傳的門牌照片還在手機裡。'):!records.cup?.read?readItem('值班簿','信箱旁的白瓷杯底下壓著一張登記單。'):board(1));
const liftKeys=[];
function pressFloor(n){
  playSound('liftKey');
  if(n===floorNumber)return;
  if(n===3&&!pressed){
    pressed=true;
    liftKeys.find(b=>b.userData.floor===3).position.z=-1.157;
    return;
  }
  playSound('arrival');
  if(n===3)enter(hall,0,4.65);
  else enter(lobby,0,-2.6,Math.PI);
}
doorway(liftRoom,1.5,'原樓層　BACK',true);
interact(liftRoom,0,0,1.28,'返回原樓層',()=>floorNumber===1?enter(lobby,0,-2.6,Math.PI):enter(hall,0,4.65));
interact(hall,0,0,5.78,'搭電梯下樓',()=>board(3));
interact(hall,-1.83,0,-4,'打開 307 室',()=>records.telephone?.read?enter(flat,0,3.8):readItem('門上的字條','給來找我的人：先聽電梯旁的電話留言。'),2.1,1.1);
doorway(flat,5,'307　／　出口');
interact(flat,0,0,4.78,'返回三樓走廊',()=>enter(hall,-.4,-4,-Math.PI/2));
for(const s of [-1,1]){
  block(flat,s*3,1.55,-.55,4,3.1,.18,indoor.plaster,true);
  block(flat,s*1.02,1.23,-.55,.1,2.46,.25,timber);
  block(flat,s*3,.44,-.44,4,.88,.06,timber);
}
block(flat,0,2.79,-.55,2.06,.62,.23,timber);
block(flat,0,2.53,-.41,1.04,.2,.025,label('書　房','#ffe8c0','#281b18'));
overhead(flat,-2.45,2,true);
overhead(flat,2.5,-3,false);
lampAt(flat,-3,-3,0xff8442,9);
lampAt(flat,3,3,0xe7648d,7);
function table(x,z,w,d){
  block(flat,x,.76,z,w,.11,d,timber,true);
  for(const dx of [-1,1])for(const dz of [-1,1])
    block(flat,x+dx*(w/2-.1),.36,z+dz*(d/2-.1),.082,.72,.082,steel);
}
table(-1.98,2,1.96,1.22);
for(const z of [.93,3.07]){
  block(flat,-1.98,.44,z,.62,.1,.57,timber,true);
  block(flat,-1.98,.73,z+Math.sign(z-2)*.26,.62,.6,.07,steel);
  for(const s of [-1,1])block(flat,-1.98+s*.22,.21,z,.067,.42,.44,timber);
}
function prop(geometry,material,x,y,z,room=flat){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,groundY+y,z);
  room.world.add(mesh);
  return mesh;
}
const porcelain=new T.MeshStandardMaterial({color:0xfff7e6,roughness:.32,side:T.DoubleSide});
block(lobby,-2.34,.4,1.32,1.37,.8,.8,timber,true);
block(lobby,-2.34,.82,1.32,1.52,.06,.92,indoor.wood);
lampAt(lobby,-2.3,1.3,0xffc077,4,2.15);
const tea=new T.MeshStandardMaterial({color:0x743912,roughness:.19});
const stain=new T.MeshStandardMaterial({color:0xb18053,roughness:.51});
for(const x of [-2.64,-2.04]){
  prop(new T.CylinderGeometry(.164,.16,.023,32),linen,x,.865,1.32,lobby);
  prop(new T.CylinderGeometry(.115,.09,.22,32,1,true),porcelain,x,.99,1.32,lobby);
  prop(new T.CylinderGeometry(.109,.109,.008,32),tea,x,1.058,1.32,lobby);
  prop(new T.TorusGeometry(.114,.006,8,32),porcelain,x,1.1,1.32,lobby).rotation.x=Math.PI/2;
  if(x===-2.04){
    for(const [dx,h] of [[0,.072],[.022,.045]]){
      prop(new T.CylinderGeometry(.003,.002,h,8),stain,x+dx,1.1-h/2,1.437,lobby).rotation.x=.11;
    }
  }
  prop(new T.TorusGeometry(.074,.015,8,24),porcelain,x+.117,.99,1.32,lobby);
}
interact(lobby,-2.22,-.53,1.32,'影像鑑識　／　白瓷杯',()=>solved?useCup():readItem('兩只茶杯','還不知道報案人住哪一戶。'),2.35,.78);
table(1.62,-3.28,3.36,1.24);
const red=new T.MeshStandardMaterial({color:0x861818,roughness:.25,bumpMap:indoor.plaster.map,bumpScale:.00028,roughnessMap:indoor.plaster.map});
block(hall,1.6,.55,2,.73,1.1,1.36,timber,true);
block(hall,1.55,1.11,2,.87,.06,1.43,metal);
block(hall,1.88,1.89,2,1.17,.24,.05,label('公用電話','#ffb798','#401312')).rotation.y=-Math.PI/2;
lampAt(hall,1.34,2,0xff5934,2,1.95);
interact(hall,1.48,-.18,2,'影像鑑識　／　紅電話',()=>useLandline(),2.25,.62);
block(flat,1.33,.83,-2.92,.37,.02,.23,linen);
block(flat,1.33,.842,-2.92,.3,.006,.058,metal);
block(flat,2.5,1.12,-3.54,.13,.58,.15,steel);
block(flat,2.5,1.46,-3.52,1.25,.77,.11,black);
const monitorFace=block(flat,2.5,1.46,-3.455,1.18,.63,.015,label('CAM  01   •   22:17','#7ef6df','#092729'));
block(flat,1.33,.846,-2.98,.29,.006,.055,label('▥ ▥ ▥','#161711','#ded6ba')).rotation.x=-Math.PI/2;
block(flat,1.33,.84,-3.21,.033,.014,.35,wine);
interact(flat,1.33,-.69,-2.92,'影像鑑識　／　識別證',()=>openLab('id'),2.12,.48);
interact(flat,2.5,-.06,-3.45,'查看監視器',()=>reviewTape(),1.89,.64);
for(let i=0;i<5;i++){
  block(flat,-3, .18+i*.5,-4.55,3,.08,.62,timber,true);
  for(let j=0;j<13;j++)block(flat,-4.29+j*.21,.39+i*.5,-4.53,.17,.28+(j%3)*.061,.34,[wine,steel,linen,brass][(i+j)%4]);
}
curtainedWindow(flat,1.7,-4.87,2.82);
const livingCurtains=curtainedWindow(flat,3.1,4.87,2.82);
// 閱讀角。軟墊、地毯飾邊與落地燈
const moss=new T.MeshStandardMaterial({color:0x305354,roughness:.94});
block(flat,2.88,.014,2.25,3.55,.023,3.62,wine);
for(const s of [-1,1]){
  block(flat,2.88+s*1.65,.029,2.25,.025,.006,3.4,linen);
  block(flat,2.88,.029,2.25+s*1.69,3.33,.006,.025,linen);
  block(flat,4.08,.49,2.24+s*1.43,1,.63,.19,moss);
}
block(flat,4.08,.22,2.24,1,.39,3.05,timber,true);
for(let i=0;i<3;i++){
  const z=1.35+i*.89;
  block(flat,4,.455,z,.87,.16,.87,moss);
  block(flat,4.41,.79,z,.23,.83,.87,moss).rotation.z=-.13;
  if(i!==1)block(flat,4.08,.75,z,.21,.51,.51,i?wine:linen).rotation.z=-.34;
}
prop(new T.CylinderGeometry(.24,.27,.05,32),metal,3.83,.05,4.22);
prop(new T.CylinderGeometry(.026,.026,1.62,16),brass,3.83,.84,4.22);
prop(new T.CylinderGeometry(.22,.38,.43,32,1,true),new T.MeshStandardMaterial({color:0xffdba4,emissive:0xb86b38,side:T.DoubleSide}),3.83,1.7,4.22);
lampAt(flat,3.83,4.22,0xffb257,4,1.49);
for(const [room,x,z] of [[flat,-4.27,4.25],[flat,4.32,-4.14],[lobby,2.88,2.97],[hall,-1.49,-5.36]]){
  prop(new T.CylinderGeometry(.28,.19,.48,20),ceramic,x,.24,z,room);
  for(let i=0;i<11;i++){
    const a=i*2.4;
    const leaf=prop(new T.SphereGeometry(1,8,6),moss,x+.19*Math.cos(a),.79+i*.027,z+.19*Math.sin(a),room);
    leaf.scale.set(.108,.47,.049);
    leaf.rotation.set(.54*Math.sin(a),0,-.54*Math.cos(a));
  }
}
for(let i=0;i<3;i++){
  const x=-2.38+i*.4;
  block(flat,x,.827+i*.009,2,.49,.008,.68,linen).rotation.y=.12*i;
  for(let j=0;j<6;j++)block(flat,x,.833+i*.009,1.84+j*.052,.31,.002,.013,steel);
  block(flat,2+i,1.8,-.41,.85,1.23,.09,timber);
  block(flat,2+i,1.8,-.35,.73,1.1,.025,[indoor.plaster,indoor.wool,indoor.stone][i]);
}
interact(flat,-1.98,-.68,2,'翻閱筆記',()=>readItem('桌上的筆記','「我把證件放在書房。要是連自己的名字都不記得，就拿它去開監視器。」'),1.95,.8);
