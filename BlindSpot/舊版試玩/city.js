const $=id=>document.getElementById(id), T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(68,innerWidth/innerHeight,.04,110)
let renderer, yaw=0,pitch=0,keys={},playing=false,drag=false
const pos=cam.position;pos.set(0,1.67,10)
function box(x,y,z,w,h,d,col,lit=false){
 let o=new T.Mesh(new T.BoxGeometry(w,h,d),lit?new T.MeshBasicMaterial({color:col}):new T.MeshLambertMaterial({color:col}))
 o.position.set(x,y,z);scene.add(o);return o
}
function sign(x,y,z,text,w,col='#89fff2',angle=0){
 let a=document.createElement('canvas');a.width=768;a.height=180;let g=a.getContext('2d');g.fillStyle='#081a23';g.fillRect(0,0,768,180);g.strokeStyle=g.fillStyle=col;g.lineWidth=7;g.strokeRect(5,5,758,170);g.font='bold 92px sans-serif';g.textAlign='center';g.fillText(text,384,124,730)
 let mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(a),side:T.DoubleSide});mat.map.colorSpace=T.SRGBColorSpace
 let m=new T.Mesh(new T.PlaneGeometry(w,w*180/768),mat);m.position.set(x,y,z);m.rotation.y=angle;scene.add(m)
}
const sites=[['雨港站',-3,6],['公寓 307',-6,-1],['書房電話',-6,-6],['研究所',4,-10],['中央控制台',-2,-10]]
let drops,beacon
function build(){
 renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));resize()
 scene.background=new T.Color(0x143650);scene.fog=new T.FogExp2(0x174159,.042)
 scene.add(new T.HemisphereLight(0xc3eaff,0x5a7ca4,1.55))
 box(0,-.12,0,32,.2,38,0x13212c)
 for(let k=-6;k<7;k++)box(0,.004,k*2,.09,.01,1,0xfcc570)
 for(let side of [-1,1]){
 box(side*6,-.02,0,4,.14,27,0x334657)
 for(let z=-12;z<13;z+=2)box(side*6,.055,z,4,.01,.035,0x0a1825)
 for(let k=0;k<5;k++){
 let z=k*5-10,h=11+Math.random()*15,x=side*10.5,neon=['#fd8869','#7dffff','#ffc476','#ff7280','#74faf5'][k]
 box(x,h/2,z,6,h,4.96,[0x273848,0x36404c,0x1d3343][k%3])
 for(let y=5;y<h;y+=2.7){
 box(side*7.3,y-.98,z,.6,.16,5,0x101e2a)
 for(let j=-1;j<=1;j++)box(side*7.47,y,z+j*1.43,.08,1.45,1.1,Math.random()<.32?0xffcc83:0x173047,true)}
 box(side*7.1,3.4,z,1.2,.17,5,0x101c2b);box(side*6.51,3.38,z,.05,.07,4.9,neon,true)
 for(let j=-1;j<=1;j++){box(side*7.44,1.42,z+j*1.48,.15,2.8,1.35,0x10181e);box(side*7.35,1.75,z+j*1.48,.05,1.75,1.16,j?0x265166:0x513f36)}
 sign(side*7.2,2.98,z,(side<0?['雨港旅社','電話  ☎','公寓 307','末班車','雜貨']:['醫療中心','霧港商店','晶片維修','深夜食堂','宿舍'])[k],3.3,neon,-side*Math.PI/2)
 let light=new T.PointLight(neon,16,7);light.position.set(side*5.8,2.6,z);scene.add(light)
 for(let j=0;j<10;j++)box(side*(2.6+Math.random()*2),.012,z+Math.random()*3,.07+Math.random()*.55,.004,.032,neon,true)
 }
 for(let z of [-8,2,10]){box(side*4.3,2.3,z,.09,4.6,.09,0x0d1822);box(side*3.8,4.55,z,1.1,.1,.25,0xa0ffff,true)}
 for(let j=0;j<10;j++){let h=12+Math.random()*24;box(side*(j*3),h/2,-23-j%3*3,2.9,h,5,0x193345);box(side*j*3,h,-23-j%3*3,.16,2,.16,0xf76662,true)}
 }
 for(let z of [-13,13]){box(0,4,z,16,8,1,0x1f3645);for(let x=-6;x<=6;x+=2)box(x,5,z-Math.sign(z)*.56,1.5,1.8,.1,0x528591,true)}
 sign(0,3.4,-12.36,'神 經 科 技 研究所',7)
 for(let x of [-2,4]){box(x,1.3,-11,1.6,2.6,.5,0x081521);box(x,1.5,-10.71,1.25,.76,.08,0x38caca,true)}
 box(-3.1,1.35,5.4,.14,2.7,.14,0x24323b);sign(-3.1,2.2,5.55,'雨 港 站',2.9)
 box(-3,.45,5.7,2.4,.14,.6,0x825f45);for(let x of [-4,-2])box(x,.22,5.7,.1,.44,.4,0x222633)
 box(-3,.56,5.78,.32,.04,.18,0x88ffff,true)
 for(let x=-3;x<=3;x++)box(x,.02,-7,.56,.01,2,0xb0c7cb)
 beacon=new T.Mesh(new T.OctahedronGeometry(.22),new T.MeshBasicMaterial({color:0xffab57,wireframe:true}));scene.add(beacon)
 let geo=new T.BufferGeometry(),pts=Array.from({length:3600},(_,i)=>i%3===1?Math.random()*13:Math.random()*32-16);geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));drops=new T.Points(geo,new T.PointsMaterial({color:0xb8e3ff,size:.027,transparent:true,opacity:.6}));scene.add(drops)
}
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer?.setSize(innerWidth,innerHeight)}
onresize=resize
$('world').onpointerdown=e=>{drag=true;$('world').setPointerCapture(e.pointerId)}
onpointerup=()=>drag=false
onpointermove=e=>{if(drag&&playing&&$('veil').hidden){yaw-=e.movementX*.005;pitch=Math.max(-1,Math.min(1,pitch-e.movementY*.004))}}
onkeyup=e=>keys[e.code]=false;onblur=()=>{keys={};drag=false}
let last=0
function frame(t){
 requestAnimationFrame(frame);let dt=Math.min(.05,(t-last)/1000);last=t
 if(!playing||!$('veil').hidden)return
 let v=k=>+!!keys[k],f=v('KeyW')+v('ArrowUp')-v('KeyS')-v('ArrowDown'),r=v('KeyD')-v('KeyA')
 yaw+=(v('ArrowLeft')-v('ArrowRight'))*dt*2.2
 pos.x=T.MathUtils.clamp(pos.x+dt*4*(r*Math.cos(yaw)-f*Math.sin(yaw)),-6.8,6.8)
 pos.z=T.MathUtils.clamp(pos.z-dt*4*(r*Math.sin(yaw)+f*Math.cos(yaw)),-11.8,11.8)
 cam.rotation.set(pitch,yaw,0,'YXZ');let a=sites[stage];beacon.position.set(a[1],1.64+.1*Math.sin(t/310),a[2]);beacon.rotation.y=t/450
 drops.position.y=-(t/140)%7;update();renderer.render(scene,cam)
}
