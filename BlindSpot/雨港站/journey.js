// The call unlocks the route. Photograph analysis can wait until arrival.
function addBusStop(){
  if(outside.actions.length)return;
  interact(outside,sx,.04,-1.46,'搭 N17 前往雨港公寓',()=>enter(town,.65,-3.12),3,.62);
}
prop(new T.SphereGeometry(.095,20,14),brass,2.27,1.12,.06,lobby).scale.y=.69;
interact(lobby,2.24,-.3,.02,'按管理處的服務鈴',()=>{
  tone(1080,.45);
  say([['我','……管理員不在。']]);
},2.1,.85);
// Optional field notes always refer to the same winning run as the lab.
function fieldNote(room,x,y,z,key,heading,turn=0){
  const plate=block(room,x,y,z,.48,.24,.035,linen);
  plate.rotation.y=turn;
  interact(room,x,groundY+y,z,'查看鑑識便條',()=>{
    const row=winningRows(key)[0];
    if(!row)return readItem(heading,'目前沒有這件證物的實測紀錄。');
    const [e,b]=row.values;
    readItem(heading,'紙角只寫著兩個數字。\n'+e+' 輪，每批 '+b+' 張。');
  },1.45,.34);
}
fieldNote(lobby,-3.14,1.66,-1.14,'cup','信箱旁的便條',Math.PI/2);
fieldNote(hall,-.51,1.23,-1.97,'telephone','走廊的便條');
fieldNote(flat,-1.57,1.37,-.37,'id','門框旁的便條');
const scuff=new T.MeshStandardMaterial({color:0x302120,roughness:1});
const fragment=new T.MeshStandardMaterial({color:0x97b4ba,metalness:.57,roughness:.2});
for(let i=0;i<9;i++){
  const mark=block(flat,1.46+i*.1,.033,2.14+i*.12,.023,.004,.37+(i%3)*.17,scuff);
  mark.rotation.y=.49+(i%4)*.12;
}
const fallen=block(flat,1.94,.27,2.46,.52,.5,.09,timber);
fallen.rotation.set(-.34,.6,.07);
for(const side of [-1,1]){
  block(flat,1.94+side*.21,.16,2.17,.045,.045,.61,brass).rotation.x=.21;
  block(flat,1.94+side*.21,.42,2.15,.045,.045,.61,brass).rotation.x=.19;
}
for(let i=0;i<21;i++){
  const shard=prop(new T.TetrahedronGeometry(.047+i%4*.013),fragment,2.53+.69*Math.sin(i*5),.048,3.18+.39*Math.cos(i*3));
  shard.scale.y=.14;shard.rotation.y=i*2.7;
}
interact(flat,2.33,-1.43,3.04,'查看翻倒的椅子和碎玻璃',()=>say([['我','椅腳在地板上刮了兩道。碎玻璃都在屋裡。'],['我','有人在這裡扭打過，一路退到了窗邊。']]),1.7,.68);
