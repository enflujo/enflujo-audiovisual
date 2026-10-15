import * as THREE from './vendor/three.module.js';
import { APERTURES } from './optics.js';
import { convexHull } from './diagram.js';

export function createStudio(canvas, onFocus, onLayout) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#969c8b');
  const camera = new THREE.PerspectiveCamera(40, 1.5, .08, 40);
  camera.filmGauge = 36;
  const mat = (color, roughness = .8) => new THREE.MeshStandardMaterial({ color, roughness });
  const cream = mat('#ddd5b5'), terracotta = mat('#b55432', .35), dark = mat('#3f4c3b'), wood = mat('#8e6950'), brass = mat('#a99058',.3);
  function mesh(geometry, material, x, y, z, parent = scene) {
    const m = new THREE.Mesh(geometry, material); m.position.set(x,y,z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  const box = (w,h,d,m,x,y,z,p=scene) => mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
  const cyl = (rt,rb,h,m,x,y,z,p=scene) => mesh(new THREE.CylinderGeometry(rt,rb,h,48),m,x,y,z,p);
  function texture(draw) { const c=document.createElement('canvas');c.width=1024;c.height=1024;draw(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t; }
  const tabletopTexture = texture(ctx => {ctx.fillStyle='#ae9476';ctx.fillRect(0,0,1024,1024);for(let i=0;i<180;i++){ctx.strokeStyle=`rgba(65,44,24,${.025+(i%6)*.009})`;ctx.beginPath();ctx.moveTo(0,i*6);ctx.bezierCurveTo(320,i*6+8,700,i*6-5,1024,i*6+2);ctx.stroke();}});
  const table=box(3.8,.09,1.9,new THREE.MeshStandardMaterial({map:tabletopTexture,roughness:.85}),0,.74,.05);
  for(const x of [-1.6,1.6]) for(const z of [-.65,.65]) box(.08,.74,.08,wood,x,.35,z);
  // The main subject: a glazed ceramic pitcher, with an open neck and a handle.
  const pitcher = new THREE.Group();scene.add(pitcher);pitcher.userData.focusTarget='subject';
  const profile=[[.0,0],[.18,0],[.235,.04],[.25,.15],[.225,.38],[.16,.52],[.15,.61],[.17,.64],[.145,.655],[.13,.62],[.13,.53],[.20,.37],[.22,.15],[.20,.05],[0,.05]].map(([x,y])=>new THREE.Vector2(x,y));
  // Fine painted detail and a readable maker's mark reveal changes in sharpness.
  const glazeMap=texture(ctx=>{
    ctx.fillStyle='#b55432';ctx.fillRect(0,0,1024,1024);
    let seed=417;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(let i=0;i<18000;i++){const x=random()*1024,y=random()*1024;ctx.fillStyle=i%3?'rgba(66,28,14,.28)':'rgba(255,225,169,.38)';ctx.fillRect(x,y,1+random()*2,1+random()*2);}
    for(const y of [82,93,104,742,754,766,808]){ctx.fillStyle='#f0d5a4';ctx.fillRect(0,y,1024,4);}
    ctx.strokeStyle='#e7bd89';ctx.lineWidth=3;
    for(let x=0;x<1024;x+=32){ctx.beginPath();ctx.moveTo(x,776);ctx.lineTo(x+16,800);ctx.lineTo(x+32,776);ctx.stroke();}
  });
  const glaze=new THREE.MeshStandardMaterial({map:glazeMap,roughness:.5,bumpMap:glazeMap,bumpScale:.001});
  mesh(new THREE.LatheGeometry(profile,96),glaze,0,.79,0,pitcher);
  const makerMap=texture(ctx=>{
    ctx.fillStyle='#eee2bd';ctx.fillRect(0,0,1024,1024);
    ctx.strokeStyle='#483e2c';ctx.lineWidth=9;ctx.strokeRect(45,55,934,914);ctx.lineWidth=3;ctx.strokeRect(65,75,894,874);
    ctx.textAlign='center';ctx.fillStyle='#483e2c';ctx.font='110px Georgia';ctx.fillText('ENFLUJO',512,235);
    ctx.font='340px Georgia';ctx.fillText('01',512,625);
    ctx.font='54px monospace';ctx.fillText('HECHO PARA MIRAR',512,770);
    for(let i=0;i<31;i++){ctx.fillRect(170+i*22,825,i%3===0?9:3,55);}
  });
  mesh(new THREE.CylinderGeometry(.239,.251,.22,64,1,true,-.70,1.40),new THREE.MeshStandardMaterial({map:makerMap,roughness:.85,side:THREE.DoubleSide}),0,1.025,0,pitcher);
  const handle=mesh(new THREE.TorusGeometry(.19,.035,16,48),terracotta,.22,1.10,0,pitcher);handle.scale.set(.8,1.18,1);
  const lip=mesh(new THREE.SphereGeometry(.065,24,12),terracotta,-.13,1.415,0,pitcher);lip.scale.set(1.1,.25,.65);
  cyl(.31,.32,.025,cream,0,.795,0);
  // Foreground: books and a small ceramic bowl, rich in fine edges for judging focus.
  const pages=mat('#ded9bd');
  const books=new THREE.Group();scene.add(books);
  for(let i=0;i<3;i++){const g=new THREE.Group();g.rotation.y=(i-1)*.12;g.position.set(-.66,.79+i*.07,.36);books.add(g);box(.48,.055,.33,pages,0,.028,0,g);for(const y of [0,.06])box(.5,.008,.35,i===1?terracotta:dark,0,y,0,g);for(let j=1;j<6;j++)box(.475,.001,.333,mat('#bfb89d'),0,j*.009,0,g);}
  const bowl = mesh(new THREE.SphereGeometry(.13,32,20,0,Math.PI*2,0,Math.PI/2),cream,.57,.83,.48);bowl.rotation.x=Math.PI;
  cyl(.115,.115,.012,mat('#5b4635'),.57,.835,.48);
  // Linen runner.
  box(.51,.009,1.75,mat('#c7b99d'),.62,.793,.05);
  const floorTex=texture(ctx=>{ctx.fillStyle='#8d8d78';ctx.fillRect(0,0,1024,1024);ctx.strokeStyle='#757964';ctx.lineWidth=3;for(let i=0;i<=8;i++){ctx.beginPath();ctx.moveTo(i*128,0);ctx.lineTo(i*128,1024);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i*128);ctx.lineTo(1024,i*128);ctx.stroke();}});
  floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(5,5);
  box(30,.05,30,new THREE.MeshStandardMaterial({map:floorTex,roughness:1}),0,-.08,-4);
  const background = new THREE.Group();scene.add(background);background.userData.focusTarget='background';
  const wall=box(20,8,.12,mat('#a9ac93'),0,3,-.6,background);
  // Framed graphic with crisp lines and type to make blur legible.
  const art=texture(ctx=>{ctx.fillStyle='#e9dfbd';ctx.fillRect(0,0,1024,1024);ctx.fillStyle='#b44d32';ctx.beginPath();ctx.arc(570,420,245,Math.PI,0);ctx.lineTo(815,830);ctx.lineTo(325,830);ctx.fill();ctx.fillStyle='#334b3b';ctx.fillRect(120,580,320,250);ctx.strokeStyle='#e4c778';ctx.lineWidth=5;for(let i=0;i<10;i++){ctx.beginPath();ctx.moveTo(100,300+i*24);ctx.lineTo(600,300+i*24);ctx.stroke();}ctx.fillStyle='#324336';ctx.font='42px Georgia';ctx.fillText('FORMAS DE MIRAR',95,130);ctx.font='20px monospace';ctx.fillText('ESTUDIO   /   01',95,925);});
  const picture=box(1.18,1.48,.055,wood,.72,1.72,-.49,background);
  mesh(new THREE.PlaneGeometry(1.08,1.38),new THREE.MeshStandardMaterial({map:art,roughness:.85}),.72,1.72,-.455,background);
  for(const y of [.78,1.53])box(1.6,.055,.28,wood,-1.32,y,-.35,background);
  const bookColors=['#435b48','#c4b074','#ad603d','#d9cfac','#667a6b','#e3d9bb'];
  for(let i=0;i<9;i++) {const h=.30+(i%3)*.06;box(.075,h,.15,mat(bookColors[i%6]),-1.97+i*.085,.81+h/2,-.30,background);box(.06,.008,.155,cream,-1.97+i*.085,.90,-.298,background);}
  cyl(.095,.12,.24,terracotta,-1.62,1.68,-.30,background);
  cyl(.09,.09,.15,cream,-1.25,1.635,-.30,background);
  // A tall plant at a second depth.
  const plant = new THREE.Group();plant.position.set(-1.12,0,.1);plant.userData.focusTarget='plant';plant.userData.focusName='Planta';background.add(plant);
  cyl(.23,.17,.43,mat('#c3ad83'),0,.2,0,plant);
  cyl(.013,.02,1.3,dark,0,1.0,0,plant);
  const leafMap=texture(ctx=>{
    ctx.fillStyle='#36532c';ctx.fillRect(0,0,1024,1024);
    for(const mid of [256,768]){
      ctx.strokeStyle='#a4b866';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(mid,0);ctx.lineTo(mid,1024);ctx.stroke();
      for(let y=60;y<1024;y+=55){ctx.strokeStyle=y%110?'#779749':'#b1bf73';ctx.lineWidth=4;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(mid,y);ctx.quadraticCurveTo(mid+side*100,y-40,mid+side*220,y-170);ctx.stroke();}}
    }
  });
  const leafMaterial=new THREE.MeshStandardMaterial({map:leafMap,roughness:.7});
  for(let i=0;i<12;i++){const angle=i*2.4;const leaf=mesh(new THREE.SphereGeometry(1,24,20),leafMaterial,Math.sin(angle)*.25,.65+i*.095,Math.cos(angle)*.22,plant);leaf.scale.set(.10,.32,.025);leaf.rotation.set(.4,angle,Math.sin(angle)*.9);}
  // Warm points of light give background blur a recognizable shape.
  for(let i=0;i<5;i++){const x=1.65+i*.29,y=1.7+Math.sin(i*.85)*.16;mesh(new THREE.SphereGeometry(.035,16,12),new THREE.MeshStandardMaterial({color:'#ffe2a0',emissive:'#ffd482',emissiveIntensity:3}),x,y,-.3,background);}
  const ambient=new THREE.HemisphereLight('#fff6df','#5a6250',2.5);scene.add(ambient);
  const sun=new THREE.DirectionalLight('#fff0d0',4);sun.position.set(-3,6,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-7;sun.shadow.camera.right=7;sun.shadow.camera.top=7;sun.shadow.camera.bottom=-7;sun.shadow.normalBias=.025;scene.add(sun);
  const fill=new THREE.DirectionalLight('#c5d8ec',1);fill.position.set(4,3,1);scene.add(fill);
  // Derive plan footprints from mesh vertices, not a second hand-drawn scene.
  scene.updateMatrixWorld(true);
  const planObjects=[['table',table,'#a49070'],['wall',wall,'#78856b'],['picture',picture,'#8f6850'],['books',books,'#617455'],['bowl',bowl,'#9a8867'],['pitcher',pitcher,'#b35b37'],['plant',plant,'#547545']].map(([id,object,color])=>{
    const inverse=object.matrixWorld.clone().invert(),points=[];
    object.traverse(child=>{if(!child.isMesh)return;const positions=child.geometry.attributes.position;const transform=inverse.clone().multiply(child.matrixWorld);for(let i=0;i<positions.count;i++){const p=new THREE.Vector3().fromBufferAttribute(positions,i).applyMatrix4(transform);points.push({x:p.x,z:p.z});}});
    return {id,object,color,outline:convexHull(points)};
  });
  // A depth-aware blur driven by the thin-lens circle of confusion, in sensor mm.
  const target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  target.samples=4;
  target.depthTexture=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const uniforms={tColor:{value:target.texture},tDepth:{value:target.depthTexture},resolution:{value:new THREE.Vector2(1,1)},near:{value:.08},far:{value:40},focal:{value:50},fNumber:{value:2.8},focus:{value:2.8}};
  const post=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
    uniform sampler2D tColor,tDepth;uniform vec2 resolution;uniform float near,far,focal,fNumber,focus;varying vec2 vUv;
    float depthAt(vec2 uv){float d=texture2D(tDepth,uv).x;return near*far/(far-d*(far-near));}
    float radiusAt(float z){float s=focus*1000.;float d=z*1000.;float coc=focal*focal*abs(d-s)/(fNumber*d*(s-focal));return min(coc/36.*resolution.x*.5,32.);}
    void main(){float centerDepth=depthAt(vUv);float r=radiusAt(centerDepth);float gatherRadius=r;
      // Foreground blur must spread beyond its silhouette onto the background.
      for(int i=0;i<16;i++){float a=float(i)*2.39996323;float reach=4.+float(i%4)*8.;vec2 uv=clamp(vUv+vec2(cos(a),sin(a))*reach/resolution,vec2(.001),vec2(.999));float z=depthAt(uv);float sr=radiusAt(z);if(z<centerDepth-.02&&sr>reach)gatherRadius=max(gatherRadius,sr);}
      vec3 base=texture2D(tColor,vUv).rgb;vec3 color=vec3(0.);float weight=0.;
      for(int i=0;i<96;i++){float fi=float(i)+.5;float a=fi*2.39996323;float distance=sqrt(fi/96.)*gatherRadius;vec2 offset=vec2(cos(a),sin(a))*distance;vec2 uv=clamp(vUv+offset/resolution,vec2(.001),vec2(.999));float sd=depthAt(uv);float sr=radiusAt(sd);float sampleRadius=sd<centerDepth-.02?sr:r;float w=1.-smoothstep(sampleRadius-.5,sampleRadius+.5,distance);color+=texture2D(tColor,uv).rgb*w;weight+=w;}
      gl_FragColor=vec4(weight>.001?color/weight:base,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const postScene=new THREE.Scene();postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),post));
  const postCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  let state, scheduled=false;
  function render(){scheduled=false;if(!state)return;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCamera);}
  function requestRender(){if(!scheduled){scheduled=true;requestAnimationFrame(render);}}
  function resize(){const width=canvas.clientWidth,height=canvas.clientHeight;renderer.setSize(width,height,false);const size=renderer.getDrawingBufferSize(new THREE.Vector2());target.setSize(size.x,size.y);uniforms.resolution.value.copy(size);camera.aspect=width/height;camera.setFocalLength(state?.focal||50);requestRender();onLayout?.();}
  new ResizeObserver(resize).observe(canvas.parentElement);
  function update(next){state=next;camera.position.set(0,1.18,state.distance);camera.lookAt(0,1.18,0);camera.setFocalLength(state.focal);camera.updateMatrixWorld();background.position.z=-state.separation+.45;uniforms.focal.value=state.focal;uniforms.fNumber.value=APERTURES[state.aperture];uniforms.focus.value=state.focus;requestRender();}
  const raycaster=new THREE.Raycaster();
  canvas.addEventListener('click',event=>{if(!state)return;scene.updateMatrixWorld(true);const rect=canvas.getBoundingClientRect();const x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;raycaster.setFromCamera(new THREE.Vector2(x*2-1,1-y*2),camera);const hit=raycaster.intersectObjects(scene.children,true)[0];if(!hit)return;let object=hit.object,targetName='manual',focusName='Punto elegido';while(object){if(object.userData.focusTarget){targetName=object.userData.focusTarget;focusName=object.userData.focusName||(targetName==='subject'?'Jarra':'Fondo');break;}object=object.parent;}const depth=-hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z;onFocus(depth,targetName,x,y,focusName,{x:hit.point.x,y:hit.point.y,z:hit.point.z});});
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();const message=document.getElementById('loading');message.textContent='El estudio perdió la conexión gráfica. Recarga la página para volver a explorar.';message.hidden=false;});
  resize();
  return { update, subjectPoint(){scene.updateMatrixWorld(true);raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hit=raycaster.intersectObject(pitcher,true)[0];return hit?{x:hit.point.x,y:hit.point.y,z:hit.point.z}:null;}, diagram(){
    if(!state)return null;scene.updateMatrixWorld(true);
    const objects=planObjects.map(item=>{const outline=item.outline.map(p=>{const v=new THREE.Vector3(p.x,0,p.z).applyMatrix4(item.object.matrixWorld);return {x:v.x,z:v.z};});const minX=Math.min(...outline.map(p=>p.x)),maxX=Math.max(...outline.map(p=>p.x)),minZ=Math.min(...outline.map(p=>p.z)),maxZ=Math.max(...outline.map(p=>p.z));return {id:item.id,color:item.color,outline,center:{x:(minX+maxX)/2,z:(minZ+maxZ)/2}};});
    return {camera:{x:camera.position.x,z:camera.position.z},tanHalfFov:1/camera.projectionMatrix.elements[0],wallDepth:camera.position.z-Math.max(...objects.find(o=>o.id==='wall').outline.map(p=>p.z)),focus:state.focus,focusPoint:state.focusPoint,objects};
  }, capture(){render();return canvas.toDataURL('image/jpeg',.85);} };
}

