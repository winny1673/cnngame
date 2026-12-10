const T = THREE;
const canvas = document.querySelector('canvas');
const renderer = new T.WebGLRenderer({canvas, antialias:true});
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(53, 1, .03, 85);
const time = {value:0};

const initialPitch = -.084;
const target = new T.Vector2(0,initialPitch);
const footer = document.querySelector('footer');
const button = document.querySelector('button');
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let drag;
let hideTimer;

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 2100 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = 2 * Math.atan(Math.min(.50, .89 / camera.aspect)) * 180 / Math.PI;
  camera.updateProjectionMatrix();
}
resize();
addEventListener('resize', resize);

const metal = new T.MeshStandardMaterial({color:0x30434a,metalness:.54,roughness:.39});
const trim = new T.MeshStandardMaterial({color:0x63777c,metalness:.45,roughness:.32});
const cube = new T.BoxGeometry();
function beam(x,y,z,w,h,d,material=metal) {
  const part = new T.Mesh(cube,material);
  part.scale.set(w,h,d);
  part.position.set(x,y,z);
  scene.add(part);
  return part;
}
// Each streak wraps independently in world space, behind the shelter.
const rainCount=12000;
const vertices=new Float32Array(rainCount*6);
for(let i=0;i<vertices.length;i+=6){
  const x=Math.random()*34-17;
  const y=Math.random()*10;
  const z=Math.random()*26-12;
  vertices.set([x,y,z,x,y,z],i);
}
const geo=new T.BufferGeometry();
geo.setAttribute('position',new T.BufferAttribute(vertices,3));
const rain=new T.LineSegments(geo,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{clock:time},
  vertexShader:`
    uniform float clock;
    varying float opacity;
    void main(){
      vec3 p=position;
      float speed=6.+fract(p.z*34.)*3.;
      float endOffset=float(gl_VertexID%2)*(.085+.17*fract(p.z*21.));
      p.y=mod(p.y-clock*speed,10.)-5.+endOffset;
      p.x+=p.y*.12;
      opacity=.09+.17*fract(p.z*78.);
      if(p.y<1.12 && abs(p.x-.69)<2.07 && abs(p.z+1.65)<1.54)opacity=0.;
      opacity*=smoothstep(.35,1.65,distance(cameraPosition,p));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    varying float opacity;
    void main(){gl_FragColor=vec4(.69,.82,.86,opacity);}`
}));
rain.frustumCulled=false;
scene.add(rain);

function showControls(){
  clearTimeout(hideTimer);
  footer.classList.remove('hide');
  hideTimer=setTimeout(()=>footer.classList.add('hide'),3400);
}
function updateButton(){
  button.textContent=paused?'播放雨景':'暫停雨景';
}
button.onclick=()=>{paused=!paused;updateButton();showControls()};
button.onfocus=showControls;
updateButton();
showControls();
