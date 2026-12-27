// Loop, physics, traffic, camera, jobs, interface.
{
const $=i=>document.getElementById(i),SLOW=matchMedia('(prefers-reduced-motion:reduce)').matches;
let save={id:7,ci:4,time:1,best:{}};try{Object.assign(save,JSON.parse(localStorage.getItem('barfili')||'{}'))}catch(e){}
if(!MODELS[save.id])save.id=7;if(!PAINT[save.ci])save.ci=0;if(!TIMES[save.time])save.time=1;
const store=()=>{try{localStorage.setItem('barfili',JSON.stringify(save))}catch(e){}};
const ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
let ratio=Math.min(devicePixelRatio||1,TOUCH?1.75:2);ren.setPixelRatio(ratio);ren.toneMapping=THREE.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene();sc.fog=new THREE.FogExp2(0x9aa4b8,.003);const cam=new THREE.PerspectiveCamera(60,1,.25,1700);
const L={sun:new THREE.DirectionalLight(0xffffff,2),hemi:new THREE.HemisphereLight(0xffffff,0x888888,1)};L.sun.castShadow=true;L.sun.shadow.mapSize.set(TOUCH?1024:2048,TOUCH?1024:2048);
Object.assign(L.sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:10,far:260});L.sun.shadow.bias=-.0006;L.sun.shadow.normalBias=.05;sc.add(L.sun,L.sun.target,L.hemi);
const spot=new THREE.SpotLight(0xffe6c0,0,95,.52,.65,1.1);sc.add(spot,spot.target);
const size=()=>{ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};addEventListener('resize',size);size();

const P={mode:'car',veh:null,foot:null},inp={steer:0,thr:0,brk:0,hb:0,mx:0,my:0},keys={};
const parked=[],traffic=[];let playing=false,garage=false,camMode=0,camYaw=0,orbit=0,orbitP=0,orbitT=0,time=0,beam,flakes,glow,spray,track,man;

/* ---------- effects ---------- */
function initFx(){
  // snowfall: quads stretched along their motion relative to the camera
  const n=TOUCH?3800:6500,g=new THREE.InstancedBufferGeometry(),s=new Float32Array(n*4);for(let i=0;i<n;i++)s.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4);
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('s',new THREE.InstancedBufferAttribute(s,4));g.instanceCount=n;
  flakes=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},w:{value:new THREE.Vector2()},g:{value:V3(1.2,0,.5)},o:{value:V3()},v:{value:V3()},c:{value:new THREE.Color(1,1,1)}},
    vertexShader:`attribute vec4 s;uniform float t;uniform vec2 w;uniform vec3 o,v,g;varying vec2 q;varying float a;void main(){vec3 B=vec3(56.,30.,56.);vec3 p=s.xyz*B+vec3(w.x+sin(t*.8+s.w*40.)*.7,-(1.5+s.w*1.4)*t,w.y+cos(t*.7+s.x*40.)*.7);
      p=mod(p-o+B*.5,B)-B*.5;vec4 m=vec4(mat3(viewMatrix)*p,1.);vec3 r=mat3(viewMatrix)*(vec3(g.x,-2.2,g.z)-v)*.02;vec2 dr=r.xy-m.xy/m.z*r.z;float l=min(length(dr),1.1);vec2 e=l>.001?dr/length(dr):vec2(0,1);
      float z=.016+.024*s.w;vec2 n=vec2(-e.y,e.x);m.xy+=e*position.y*(z+l)+n*position.x*z;q=position.xy;a=(1.-smoothstep(16.,28.,length(p)))*smoothstep(.6,2.2,-m.z)*mix(1.,.45,l/1.1);gl_Position=projectionMatrix*m;}`,
    fragmentShader:'varying vec2 q;varying float a;uniform vec3 c;void main(){float d=1.-dot(q,q);if(d<0.)discard;gl_FragColor=vec4(c,a*smoothstep(0.,.7,d)*.88);}'}));flakes.frustumCulled=false;flakes.renderOrder=20;sc.add(flakes);
  // light halos: lamps first, vehicles after
  const nl=W.glowPos.length/3,N2=nl+300,gg=new THREE.BufferGeometry(),p=new Float32Array(N2*3),c=new Float32Array(N2*3),z=new Float32Array(N2);p.set(W.glowPos);for(let i=0;i<nl;i++){c.set([1,.62,.3],i*3);z[i]=5.5}
  gg.setAttribute('position',new THREE.BufferAttribute(p,3));gg.setAttribute('color',new THREE.BufferAttribute(c,3));gg.setAttribute('z',new THREE.BufferAttribute(z,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{h:{value:800},k:{value:1},T:{value:radial()}},vertexShader:'attribute vec3 color;attribute float z;uniform float h;varying vec3 c;varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);c=color;float d=length(m.xyz);f=exp(-d*.0062)*step(.01,z);m.xyz*=1.-.4/d;gl_Position=projectionMatrix*m;gl_PointSize=min(z*h*projectionMatrix[1][1]*.5/-m.z,h*.5)*step(.01,z);}',
    fragmentShader:'uniform sampler2D T;uniform float k;varying vec3 c;varying float f;void main(){gl_FragColor=vec4(c*k*f*texture2D(T,gl_PointCoord).a,1.);}'});
  glow=new THREE.Points(gg,m);glow.frustumCulled=false;glow.renderOrder=15;glow.nl=nl;sc.add(glow);
  // headlight beams in the fog
  const bg=new THREE.CylinderGeometry(.12,3.4,20,20,1,true);bg.translate(0,-10,0);bg.rotateX(-Math.PI/2);
  beam=new THREE.Mesh(bg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:.2}},vertexShader:'varying float z;varying vec3 n,e;void main(){z=position.z/20.;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k;varying float z;varying vec3 n,e;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),1.6)*pow(1.-z,2.2);gl_FragColor=vec4(vec3(1.,.86,.65)*a*k,1.);}'}));beam.renderOrder=16;beam.frustumCulled=false;sc.add(beam);
  // snow spray
  const sn=260,sg=new THREE.BufferGeometry();spray={n:sn,i:0,p:new Float32Array(sn*3),a:new Float32Array(sn),v:new Float32Array(sn*3)};spray.a.fill(0);sg.setAttribute('position',new THREE.BufferAttribute(spray.p,3));sg.setAttribute('a',new THREE.BufferAttribute(spray.a,1));
  spray.o=new THREE.Points(sg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},c:{value:new THREE.Color(1,1,1)}},vertexShader:'attribute float a;uniform float h;varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);f=a;gl_Position=projectionMatrix*m;gl_PointSize=min((.35+(1.-a)*1.7)*h/-m.z,h*.3);}',fragmentShader:'varying float f;uniform vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,max(0.,1.-d)*f*.42);}'}));spray.o.frustumCulled=false;spray.o.renderOrder=14;sc.add(spray.o);
  // tyre marks
  const tn=700,tg=new THREE.BufferGeometry();track={n:tn,i:0,p:new Float32Array(tn*12),last:[]};const ix=[];for(let i=0;i<tn;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);tg.setAttribute('position',new THREE.BufferAttribute(track.p,3));tg.setIndex(ix);
  track.o=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({color:0x63758c,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));track.o.frustumCulled=false;track.o.renderOrder=2.5;sc.add(track.o)}
function puff(x,y,z,vx,vy,vz){const i=spray.i=(spray.i+1)%spray.n;spray.p.set([x,y,z],i*3);spray.v.set([vx,vy,vz],i*3);spray.a[i]=1}
function marks(v,on){const off=v.m.bike?[0]:[v.m.W/2-.2,-v.m.W/2+.2],hw=v.m.bike?.06:.11,s=Math.sin(v.yaw),c=Math.cos(v.yaw);off.forEach((o,k)=>{const x=v.x+s*v.m.zr+c*o,z=v.z+c*v.m.zr-s*o,l=track.last[k];if(!on){track.last[k]=null;return}
  if(l&&Math.hypot(l[0]-x,l[1]-z)<.7)return;const a=[x+c*hw,0,z-s*hw,x-c*hw,0,z+s*hw];a[1]=ground(a[0],a[2])+.04;a[4]=ground(a[3],a[5])+.04;if(l&&Math.hypot(l[0]-x,l[1]-z)<4){track.i=(track.i+1)%track.n;track.p.set([...l[2],...a],track.i*12);track.o.geometry.attributes.position.needsUpdate=true}track.last[k]=[x,z,a]})}

/* ---------- people ---------- */
function makeMan(){const b=new Builder(),J=0xc23a24,g=new THREE.Group();b.tube('b',J,[0,.92,0],[0,1.42,0],.19,.22);b.ball('b',J,0,1.42,0,.25,.12,.17);for(let i=0;i<4;i++)b.add('b',new THREE.TorusGeometry(.2,.03,6,18),0xa22d1a,0,1+i*.12,0,Math.PI/2);b.ball('b',0x232a33,0,.92,0,.19,.12,.16);b.ball('b',0xb98563,0,1.68,.02,.105,.135,.115);b.ball('b',0x2b5d78,0,1.75,0,.122,.11,.13);b.add('b',new THREE.TorusGeometry(.108,.032,8,18),0xe8edf2,0,1.71,.005,Math.PI/2);b.ball('b',0xe8edf2,0,1.88,0,.045,.045,.045);b.add('b',new THREE.TorusGeometry(.12,.05,8,18),0xe0b13a,0,1.53,.01,Math.PI/2);b.box('b',0x3c4a3a,0,1.2,-.24,.32,.46,.17);
  g.add(new THREE.Mesh(b.geo('b'),MAT.rider));const lim={};for(const s of[1,-1]){const a=new Builder();a.tube('b',J,[0,0,0],[s*.04,-.3,0],.08,.07);a.tube('b',J,[s*.04,-.3,0],[s*.04,-.54,.07],.068,.055);a.ball('b',0x15181b,s*.04,-.59,.09,.055,.07,.06);const A=new THREE.Mesh(a.geo('b'),MAT.rider);A.position.set(s*.26,1.4,0);g.add(A);
    const l=new Builder();l.tube('b',0x232a33,[0,0,0],[0,-.43,.01],.1,.08);l.tube('b',0x232a33,[0,-.43,.01],[0,-.8,0],.078,.06);l.box('b',0x3a2a1f,0,-.85,.05,.13,.12,.3);const G=new THREE.Mesh(l.geo('b'),MAT.rider);G.position.set(s*.11,.91,0);g.add(G);lim[s]={A,G}}
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});g.visible=false;sc.add(g);return{g,lim,x:0,z:0,y:0,yaw:0,ph:0,sp:0}}

/* ---------- driving ---------- */
const SG=[1,.62,.2];
function drive(v,I,dt){const m=v.m,s=Math.sin(v.yaw),c=Math.cos(v.yaw),top=m.top/3.6,su=surface(v.x,v.z),gr=SG[su]*(su===1?clamp(m.gr*m.gr,.8,1.5):m.gr);
  let vl=v.vx*s+v.vz*c,vs=v.vx*c-v.vz*s;const w2=m.wb/2,hf=ground(v.x+s*w2,v.z+c*w2),hr=ground(v.x-s*w2,v.z-c*w2),hl=ground(v.x+c*m.W/2,v.z-s*m.W/2),hh=ground(v.x-c*m.W/2,v.z+s*m.W/2),gy=(hf+hr)/2,slope=(hf-hr)/m.wb;
  if(v.air===undefined)v.air=0;const on=v.y<=gy+.12;
  if(on){let a=0;if(I.thr>0)a+=vl<-1?12*I.thr:I.thr*m.a*Math.max(0,1-(vl/top)**2)*lerp(1,Math.min(1,gr*1.15),.75);if(I.brk>0)a-=vl>.6?I.brk*13*Math.min(1,gr+.12):I.brk*5*Math.max(0,1+vl/9);if(I.hb&&Math.abs(vl)>.3)a-=Math.sign(vl)*6*gr;
    a-=vl*(su===1?.13:.028)+Math.sign(vl)*Math.min(Math.abs(vl)*4,.35);a-=slope*7.2*(Math.abs(vl)>.6||I.thr||I.brk?1:0);vl+=a*dt;if(!I.thr&&!I.brk&&Math.abs(vl)<.15)vl=0;
    const st=I.steer*(m.bike?.55:.6)/(1+Math.pow(Math.abs(vl)/(m.bike?17:15),1.35));v.steer+=(st-v.steer)*Math.min(1,dt*9);
    let yr=vl/m.wb*Math.tan(v.steer);const lim=12*gr/Math.max(4,Math.abs(vl))+.12;yr=clamp(yr,-lim,lim)*(I.hb?1.55:1);v.yr=(v.yr||0)+(yr-(v.yr||0))*Math.min(1,dt*(su===2?3:9));v.yaw+=v.yr*dt;
    vs*=Math.exp(-dt*(I.hb?1.5:7.5)*gr*(m.bike?1.4:1));const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw),os=vs+ -(v.yr||0)*0;v.vx=s2*vl+c2*os;v.vz=c2*vl-s2*os;
    // turning carries old momentum sideways
    const k=Math.min(1,dt*(I.hb?2.2:11)*gr);v.dx=(v.dx??v.vx)+(v.vx-(v.dx??v.vx))*k;v.dz=(v.dz??v.vz)+(v.vz-(v.dz??v.vz))*k;v.slip=(v.dx*c2-v.dz*s2)}
  else{v.dx=v.dx??v.vx;v.dz=v.dz??v.vz}
  v.x+=(v.dx??v.vx)*dt;v.z+=(v.dz??v.vz)*dt;v.x=clamp(v.x,-1150,1150);v.z=clamp(v.z,-1150,1150);
  // bumps
  const n=m.bike?1:Math.max(2,Math.round(m.L/m.W)),R=m.bike?.45:m.W/2;for(let i=0;i<n;i++){const o=n>1?lerp(-m.L/2+R,m.L/2-R,i/(n-1)):0,px=v.x+Math.sin(v.yaw)*o,pz=v.z+Math.cos(v.yaw)*o,q=hit(px,pz,R);
    if(q){v.x+=q[0]*q[2];v.z+=q[1]*q[2];const vn=v.dx*q[0]+v.dz*q[1];if(vn<0){v.dx-=q[0]*vn*1.25;v.dz-=q[1]*vn*1.25;v.vx=v.dx*.97;v.vz=v.dz*.97;if(vn<-4)thud(-vn)}}}
  for(const o of[...traffic,...parked])if(o!==v){const d=Math.hypot(o.x-v.x,o.z-v.z);if(d>7)continue;const RR=(m.bike?.6:m.W*.55),RO=o.m.bike?.6:o.m.W*.55;for(let i=0;i<n;i++)for(let e=-1;e<=1;e++){const a=n>1?lerp(-m.L/2+R,m.L/2-R,i/(n-1)):0,b=e*(o.m.L/2-RO),X=o.x+Math.sin(o.yaw)*b-(v.x+Math.sin(v.yaw)*a),Z=o.z+Math.cos(o.yaw)*b-(v.z+Math.cos(v.yaw)*a),D=Math.hypot(X,Z)||1,pen=RR+RO-D;
    if(pen>0){const nx=X/D,nz=Z/D;v.x-=nx*pen*.6;v.z-=nz*pen*.6;const vn=v.dx*nx+v.dz*nz;if(o.path){o.kx+=nx*pen*.5;o.kz+=nz*pen*.5;o.wait=1.6}else{o.x+=nx*pen*.4;o.z+=nz*pen*.4;o.y=ground(o.x,o.z);poseVehicle(o)}if(vn>0){v.dx-=nx*vn*.9;v.dz-=nz*vn*.9;v.vx=v.dx;v.vz=v.dz;if(vn>4)thud(vn)}}}}
  // height
  const g2=(ground(v.x+s*w2,v.z+c*w2)+ground(v.x-s*w2,v.z-c*w2))/2;v.vy-=19*dt;v.y+=v.vy*dt;if(v.y<=g2){if(v.vy<-6)thud(-v.vy*.6);v.y=lerp(v.y,g2,g2-v.y<.3?Math.min(1,dt*22):1);v.vy=clamp(slope*vl,-14,14)}
  const k=Math.min(1,dt*11);if(on){v.pitch+=(Math.atan(slope)-v.pitch)*k;v.roll+=((m.bike?0:Math.atan((hl-hh)/m.W))-v.roll)*k}
  const lat=(v.yr||0)*vl,acc=(vl-v.speed)/dt;v.bodyRoll+=((m.bike?-clamp(lat*.075,-.8,.8):clamp(lat*.006,-.07,.07))-v.bodyRoll)*Math.min(1,dt*7);v.bodyPitch+=(clamp(-acc*.004,-.035,.045)-v.bodyPitch)*Math.min(1,dt*6);
  v.speed=vl;v.spin+=vl/m.r*dt+(I.thr&&su?I.thr*dt*6:0);v.on=on;v.su=su;poseVehicle(v);
  if(on&&(su||Math.abs(v.slip||0)>2.5)&&Math.abs(vl)>3&&Math.random()<clamp(Math.abs(vl)/16+Math.abs(v.slip||0)/6,0,1)*dt*60){const o=m.bike?0:(Math.random()<.5?1:-1)*m.W*.42;puff(v.x+s*m.zr+c*o,v.y+.15,v.z+c*m.zr-s*o,v.dx*.35+rand(1),1+Math.random()*1.6,v.dz*.35+rand(1))}
  marks(v,on&&su===1)}
const rand=a=>(Math.random()-.5)*2*a;

/* ---------- traffic ---------- */
function rrect(a,b,r){const o=[],n=[[b,a],[b,b],[a,b],[a,a]];const pts=[];for(let s=a+r;s<=b-r;s+=4)pts.push([s,a]);arc(b-r,a+r,-Math.PI/2);for(let s=a+r;s<=b-r;s+=4)pts.push([b,s]);arc(b-r,b-r,0);for(let s=b-r;s>=a+r;s-=4)pts.push([s,b]);arc(a+r,b-r,Math.PI/2);for(let s=b-r;s>=a+r;s-=4)pts.push([a,s]);arc(a+r,a+r,Math.PI);
  function arc(cx,cz,t){for(let i=1;i<5;i++){const q=t+i/5*Math.PI/2;pts.push([cx+Math.cos(q)*r,cz+Math.sin(q)*r])}}return pts}
function mkPath(p){const c=[0];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];c.push(c[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}return{p,c,L:c[p.length]}}
function at(P2,s){s=((s%P2.L)+P2.L)%P2.L;let a=0,b=P2.p.length;while(b-a>1){const m=(a+b)>>1;P2.c[m]<=s?a=m:b=m}const q=P2.p[a],r=P2.p[(a+1)%P2.p.length],t=(s-P2.c[a])/(P2.c[a+1]-P2.c[a]||1);return[lerp(q[0],r[0],t),lerp(q[1],r[1],t)]}
function initTraffic(){const A=mkPath(LOOP),T1=mkPath(rrect(-180,180,9)),T2=mkPath(rrect(-90,90,9)),ids=MODELS.map(m=>m.id);let k=0;const add=(P2,dir,s,sp)=>{const id=ids[(k*11+5)%ids.length];const v=makeVehicle(id,(k*7+2)%PAINT.length,{rider:1});k++;Object.assign(v,{path:P2,dir,s,sp,cur:sp,kx:0,kz:0,wait:0});sc.add(v.root);traffic.push(v)};
  const n=TOUCH?9:12;for(let i=0;i<n;i++){add(A,1,i*A.L/n,17+i%4*1.5);add(A,-1,(i+.5)*A.L/n,16+i%5*1.4)}for(let i=0;i<4;i++){add(T1,i%2?1:-1,i*T1.L/4+30,9+i%2);add(T2,i%2?-1:1,i*T2.L/4+20,9)}}
function moveTraffic(dt){const pv=P.mode==='car'?P.veh:null,px=pv?pv.x:man.x,pz=pv?pv.z:man.z;
  for(const v of traffic){const far=Math.hypot(v.x-px,v.z-pz);let tgt=v.sp;v.wait=Math.max(0,v.wait-dt);if(v.wait>0)tgt=0;const fx=Math.sin(v.yaw),fz=Math.cos(v.yaw),chk=(x,z,L2,soft)=>{const dx=x-v.x,dz=z-v.z,f=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(f>0&&f<v.m.L/2+L2/2+3+v.cur*(soft?.5:.9)&&l<2.3)tgt=0};
    if(far<140){chk(px,pz,pv?pv.m.L:.5);for(const o of traffic)if(o!==v&&Math.abs(o.x-v.x)<30&&Math.abs(o.z-v.z)<30){const same=Math.sin(o.yaw)*fx+Math.cos(o.yaw)*fz;if(same>.6||(same>-.6&&o.id<v.id))chk(o.x,o.z,o.m.L,1)}}
    v.cur+=clamp(tgt-v.cur,-13*dt,3.5*dt);v.s+=v.cur*dt*v.dir;const a=at(v.path,v.s-v.dir*v.m.wb/2),b=at(v.path,v.s+v.dir*v.m.wb/2);let yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);let dy=yaw-v.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));v.steer=clamp(dy*3,-.4,.4);v.yaw+=dy*Math.min(1,dt*6+(far>300?1:0));v.kx*=Math.exp(-dt*.35);v.kz*=Math.exp(-dt*.35);
    const o=2.7,s=Math.sin(v.yaw),c=Math.cos(v.yaw);v.x=(a[0]+b[0])/2+c*o+v.kx;v.z=(a[1]+b[1])/2-s*o+v.kz;const vis=far<430;v.root.visible=vis;if(!vis)continue;
    const w=v.m.wb/2,hf=ground(v.x+s*w,v.z+c*w),hr=ground(v.x-s*w,v.z-c*w);v.y=(hf+hr)/2;v.pitch=Math.atan((hf-hr)/v.m.wb);v.bodyRoll=v.m.bike?clamp(-dy*v.cur*.5,-.4,.4):0;v.spin+=v.cur/v.m.r*dt;v.speed=v.cur;v.parts.tail.material=tgt<v.cur-.5||v.cur<.5?MAT.brake:MAT.tail;poseVehicle(v)}}
function park(id,ci,x,z,yaw,o){const v=makeVehicle(id,ci,o);v.x=x;v.z=z;v.yaw=yaw;v.y=ground(x,z);sc.add(v.root);poseVehicle(v);parked.push(v);return v}
function initParked(){const[cx,cz]=W.show;let k=0;for(let r=0;r<3;r++)for(let i=0;i<6;i++){const id=(k*7+3)%MODELS.length;park(id,(k*3)%PAINT.length,cx-27+i*10.8,cz-24+r*24,r===1?Math.PI:0);k++}
  for(let i=0;i<22;i++){const s=(i%5-2)*90,t=-150+(i*37)%300,sd=i%2?1:-1;if(Math.abs(((t%90)+90)%90-45)>33)continue;const id=(i*5+1)%MODELS.length;i%3?park(id,(i*3+1)%10,s+sd*5.7,t,sd>0?0:Math.PI,{snow:1}):park(id,(i*3+1)%10,t,s+sd*5.7,sd>0?-Math.PI/2:Math.PI/2,{snow:1})}
  const e=(P2,i,o,id)=>{const q=W.along(P2,i,o);park(id,id%10,q[0],q[1],q[3],{snow:1})};const v=Math.round(LOOP.length*4.4/12),d=Math.round(LOOP.length*10.5/12),t=Math.round(PASS.length*.47);e(LOOP,v+2,8.5,20);e(LOOP,v-7,-8.5,24);e(LOOP,d+3,-9,8);e(LOOP,d-3,-9,25);e(LOOP,d+6,-9,21);e(PASS,t+3,-9,23);e(PASS,t-4,-9,5)}

/* ---------- in and out ---------- */
function ride(v){P.mode='car';P.veh=v;man.g.visible=false;let i=parked.indexOf(v);if(i>=0)parked.splice(i,1);i=traffic.indexOf(v);if(i>=0){traffic.splice(i,1);v.path=null}v.parts.tail.material=MAT.tail;v.dx=v.dz=v.vx=v.vz=v.vy=0;v.yr=0;v.speed=0;if(v.parts.rider)v.parts.rider.visible=true;if(v.parts.snow)v.parts.snow.visible=false;camYaw=v.yaw;v.root.visible=true;$('vn').textContent=v.m.brand+' '+v.m.name;save.id=v.id;save.ci=v.ci;store();ui()}
function near(){let b=null,bd=4.2;for(const v of[...parked,...traffic]){const d=Math.hypot(v.x-man.x,v.z-man.z)-(v.m.L-3.5)*.35;if(d<bd){bd=d;b=v}}return b}
function toggleRide(){if(garage)return;if(P.mode==='car'){const v=P.veh;if(Math.abs(v.speed)>5){toast('पहले गाड़ी धीमी करो');return}const s=Math.sin(v.yaw),c=Math.cos(v.yaw),o=v.m.W/2+.75;let X=v.x-c*o,Z=v.z+s*o;if(hit(X,Z,.35)){X=v.x+c*o;Z=v.z-s*o}man.x=X;man.z=Z;man.y=ground(X,Z);man.yaw=v.yaw;P.mode='foot';man.g.visible=true;if(v.parts.rider)v.parts.rider.visible=false;v.steer=v.bodyRoll=0;v.y=ground(v.x,v.z);poseVehicle(v);parked.push(v);P.veh=null;$('vn').textContent='पैदल'}else{const v=near();if(v)ride(v);else{toast('पास में कोई गाड़ी नहीं, Change Vehicle दबाओ')}}ui()}
function swap(id,ci){let x,z,yaw;if(P.mode==='car'){const o=P.veh;x=o.x;z=o.z;yaw=o.yaw;sc.remove(o.root)}else{yaw=man.yaw;x=man.x+Math.sin(yaw)*3;z=man.z+Math.cos(yaw)*3;const q=hit(x,z,1.2);if(q){x=man.x;z=man.z}}const v=makeVehicle(id,ci,{rider:1});v.x=x;v.z=z;v.yaw=yaw;v.y=ground(x,z);sc.add(v.root);ride(v);poseVehicle(v)}
function walk(dt){const m=man;let mx=inp.mx,my=inp.my;const l=Math.min(1,Math.hypot(mx,my));const sp=l*(keys.ShiftLeft||l>.92?6.2:3.4);m.sp+=(sp-m.sp)*Math.min(1,dt*8);if(l>.08){const a=camYaw+orbit+Math.atan2(-mx,my);let d=a-m.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));m.yaw+=d*Math.min(1,dt*9)}
  m.x+=Math.sin(m.yaw)*m.sp*dt;m.z+=Math.cos(m.yaw)*m.sp*dt;m.x=clamp(m.x,-1150,1150);m.z=clamp(m.z,-1150,1150);const q=hit(m.x,m.z,.35);if(q){m.x+=q[0]*q[2];m.z+=q[1]*q[2]}for(const v of parked){const dx=m.x-v.x,dz=m.z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw),f=dx*s+dz*c,e=dx*c-dz*s,hw=v.m.W/2+.3,hl=v.m.L/2+.3;if(Math.abs(f)<hl&&Math.abs(e)<hw){const g=Math.sign(e)||1;m.x+=c*(g*hw-e);m.z-=s*(g*hw-e)}}
  m.y+=(ground(m.x,m.z)-m.y)*Math.min(1,dt*14);m.ph+=m.sp*dt*2.3;const a=Math.sin(m.ph)*Math.min(.85,m.sp*.17);for(const s of[1,-1]){m.lim[s].G.rotation.x=a*s;m.lim[s].A.rotation.x=-a*s*.9;m.lim[s].A.rotation.z=s*.1}m.g.position.set(m.x,m.y+Math.abs(Math.cos(m.ph))*.035*Math.min(1,m.sp),m.z);m.g.rotation.y=m.yaw;m.g.rotation.x=m.sp*.015}

/* ---------- jobs ---------- */
let jobs=[],job=null,rings=[];
function initJobs(){const li=f=>LOOP[Math.round(LOOP.length*f/12)%LOOP.length],pi=f=>PASS[Math.round((PASS.length-1)*f)];
  jobs=[{n:'चाय की डिलीवरी',at:[0,66],pts:[[0,120],[90,135],[180,45],[135,-90],[0,-135],[-90,-45],[-135,90]]},{n:'झील का चक्कर',at:[470,20],pts:[li(.5),li(1),[LAKE.x+60,LAKE.z-40],[LAKE.x-60,LAKE.z+40],[LAKE.x+20,LAKE.z+70],li(1.4),li(2)]},{n:'पहाड़ी दौड़',at:li(6.02),pts:[.12,.24,.36,.47,.58,.7,.82,.96].map(pi)},{n:'हाईवे तूफ़ान',at:li(9.6),pts:[10.2,11,11.8,.6,1.4,2.2,3].map(li)}];
  jobs.forEach(j=>{let l=0,a=j.at;j.pts.forEach(p=>{l+=Math.hypot(p[0]-a[0],p[1]-a[1]);a=p});j.t=Math.round(l/17+14)});
  const g=new THREE.CylinderGeometry(4,4,10,36,1,true),mk=c=>new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'varying float h;void main(){h=position.y/10.+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float h;void main(){gl_FragColor=vec4(c*pow(1.-h,2.6)*.42,1.);}'}));
  jobs.forEach(j=>{j.o=mk(0x3fb7ff);j.o.position.set(j.at[0],ground(...j.at)+5,j.at[1]);sc.add(j.o)});rings=[mk(0xff6a2a)];rings[0].visible=false;sc.add(rings[0])}
function startJob(j){job={j,i:0,t:j.t};jobs.forEach(o=>o.o.visible=false);$('job').hidden=false;$('jn').textContent=j.n;toast(j.n+' शुरू! नारंगी निशान तक पहुँचो');ping(660);next()}
function next(){const p=job.j.pts[job.i];rings[0].visible=true;rings[0].position.set(p[0],ground(...p)+5,p[1])}
function endJob(msg){job=null;jobs.forEach(o=>o.o.visible=true);rings[0].visible=false;$('job').hidden=true;if(msg)toast(msg,4)}
let arm=0;function jobTick(dt,x,z){arm-=dt;if(!job){if(P.mode==='car'&&arm<0)for(const j of jobs)if(Math.hypot(j.at[0]-x,j.at[1]-z)<5){arm=6;startJob(j);break}return}
  job.t-=dt;const p=job.j.pts[job.i],d=Math.hypot(p[0]-x,p[1]-z);$('jt').textContent=Math.max(0,job.t).toFixed(1)+' से.';$('jd').textContent=`निशान ${job.i+1}/${job.j.pts.length}, ${Math.round(d)} मी`;
  if(d<8){ping(880);if(++job.i>=job.j.pts.length){const u=+(job.j.t-job.t).toFixed(1),b=save.best[job.j.n];const r=!b||u<b;if(r){save.best[job.j.n]=u;store()}arm=8;endJob(`काम पूरा! ${u} सेकंड`+(r?', नया रिकॉर्ड':`, रिकॉर्ड ${b}`));return}next()}
  if(job.t<=0){arm=8;endJob('समय ख़त्म, फिर कोशिश करो')}}

/* ---------- sound ---------- */
let au=null,muted=false;
function initAudio(){try{const c=new(window.AudioContext||window.webkitAudioContext)(),m=c.createGain();m.gain.value=.5;m.connect(c.destination);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=500;const g=c.createGain();g.gain.value=0;f.connect(g).connect(m);const o=[1,.5,1.51].map((k,i)=>{const q=c.createOscillator();q.type=i===1?'square':'sawtooth';const e=c.createGain();e.gain.value=[.34,.22,.1][i];q.connect(e).connect(f);q.start();return[q,k]});
    const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=l*.96+(Math.random()*2-1)*.04;d[i]=l*6}const n=c.createBufferSource();n.buffer=b;n.loop=true;const nf=c.createBiquadFilter();nf.type='bandpass';nf.frequency.value=420;nf.Q.value=.5;const ng=c.createGain();ng.gain.value=.12;n.connect(nf).connect(ng).connect(m);n.start();au={c,m,f,g,o,nf,ng}}catch(e){au=null}}
function engine(dt){if(!au)return;const v=P.veh,t=au.c.currentTime;let gg=0,sp=0;if(v&&P.mode==='car'){sp=Math.abs(v.speed);const top=v.m.top/3.6,gn=v.m.ev?1:5,k=sp/top*gn,fr=gn===1?k:k-Math.floor(k),rpm=v.m.ev?.2+k*1.6:.28+(k<1?k*.72:.35+fr*.4)+inp.thr*.08,b=v.m.bike?88:v.m.type==='super'?78:52;au.o.forEach(([o,k2])=>o.frequency.setTargetAtTime(b*rpm*2.2*k2*(v.m.ev?3:1),t,.05));au.f.frequency.setTargetAtTime(220+rpm*700+inp.thr*700,t,.06);gg=(v.m.ev?.05:.13)+inp.thr*.13}au.g.gain.setTargetAtTime(garage?0:gg,t,.08);const gu=W.gust.value;au.ng.gain.setTargetAtTime(.1+gu*.26+Math.min(.45,sp*.011),t,.5);au.nf.frequency.setTargetAtTime(230+gu*260+sp*14,t,.6)}
function tone(f,d,ty='sine',g=.25){if(!au)return;const o=au.c.createOscillator(),e=au.c.createGain(),t=au.c.currentTime;o.type=ty;o.frequency.value=f;e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(e).connect(au.m);o.start();o.stop(t+d)}
const ping=f=>{tone(f,.3);setTimeout(()=>tone(f*1.5,.4),110)};let lt=0;function thud(v){if(time-lt<.2)return;lt=time;tone(60,.25,'triangle',Math.min(.6,v*.04))}
const horn=()=>{tone(392,.45,'square',.09);tone(494,.45,'square',.09)};

/* ---------- camera ---------- */
const cp=V3(),ct=V3(),cv0=V3(),last=V3();let ca=0;
function camera(dt,snap){const v=P.veh,car=P.mode==='car'&&v,x=car?v.x:man.x,y=car?v.y:man.y,z=car?v.z:man.z;
  if(garage||!playing){if(!SLOW)ca+=dt*.32;const m=v?v.m:{L:3,bike:1},r=(m.bike?3.2:m.L*1.02+1.6)*(innerWidth<innerHeight?1.42:1),yw=(v?v.yaw:0)+.7+ca+orbit;cam.position.set(x+Math.sin(yw)*r,Math.max(y+1.25+orbitP*2+(m.L>6?1:0),ground(x+Math.sin(yw)*r,z+Math.cos(yw)*r)+.5),z+Math.cos(yw)*r);const dn=garage?(innerWidth<innerHeight?.55:.35):innerWidth<innerHeight?.3:.1;cam.fov=50;cam.lookAt(x,y+(m.bike?.65:.7)-dn,z);cam.updateProjectionMatrix();last.copy(cam.position);cv0.set(0,0,0);return}
  const sp=car?v.speed:0;if(car){const back=sp<-2.5,ty=Math.abs(sp)>4&&v.dx!==undefined?v.yaw+clamp((v.slip||0)*.03,-.3,.3):v.yaw;let d=ty+(back?Math.PI:0)-camYaw;d=Math.atan2(Math.sin(d),Math.cos(d));camYaw+=d*Math.min(1,dt*(snap?99:4.2));orbitT-=dt;if(orbitT<0&&Math.abs(sp)>3){orbit*=Math.exp(-dt*2.5);orbitP*=Math.exp(-dt*2.5)}}else{camYaw+=orbit;orbit=0}
  const a=camYaw+orbit;
  if(car&&camMode===2){const m=v.m,f=m.bike?.1:m.fb-.15,h=m.bike?1.55:m.H-.06,s=Math.sin(v.yaw),c=Math.cos(v.yaw);cam.position.set(v.x+s*f,v.y+h+v.pitch*f+.08,v.z+c*f);ct.set(v.x+Math.sin(v.yaw+orbit)*20,v.y+h-.9+v.pitch*20+orbitP*-8,v.z+Math.cos(v.yaw+orbit)*20);cam.fov=68;cam.lookAt(ct);cam.rotateZ(m.bike?v.bodyRoll*-.5:0)}
  else{const m=car?v.m:null,D=car?(m.bike?4.3:m.L*.92+2.3)*(camMode===1?1.65:1)*(innerWidth<innerHeight?1.15:1)+Math.abs(sp)*.022:4.1,H2=car?(m.bike?1.75:m.H*.72+1.15)*(camMode===1?1.45:1):1.95;const e=clamp(orbitP,-.35,1);
    cp.set(x-Math.sin(a)*D*Math.cos(e*.8),y+H2+Math.sin(e)*D,z-Math.cos(a)*D*Math.cos(e*.8));const g=ground(cp.x,cp.z)+.55;if(cp.y<g)cp.y=g;if(snap||cam.position.distanceTo(cp)>40)cam.position.copy(cp);else{cam.position.x=cp.x;cam.position.z=cp.z;cam.position.y+=(cp.y-cam.position.y)*Math.min(1,dt*9)}ct.set(x+Math.sin(a)*2.2,y+(car?m.bike?1.05:m.H*.62:1.45),z+Math.cos(a)*2.2);cam.lookAt(ct);cam.fov=lerp(cam.fov,58+Math.min(20,Math.abs(sp)*.27)+(innerWidth<innerHeight?6:0),Math.min(1,dt*4))}
  cam.updateProjectionMatrix();if(dt>0)cv0.lerp(cp.copy(cam.position).sub(last).divideScalar(dt),.3);if(cv0.length()>120)cv0.set(0,0,0);last.copy(cam.position)}

/* ---------- light halos ---------- */
function glows(){const A=glow.geometry.attributes,k0=glow.nl;let k=k0;const put=(x,y,z,s,r,g,b)=>{if(k>=k0+300)return;A.position.setXYZ(k,x,y,z);A.color.setXYZ(k,r,g,b);A.z.setX(k,s);k++};
  const one=v=>{if(!v.root.visible||!v.parts.head)return;const m=v.m,s=Math.sin(v.yaw),c=Math.cos(v.yaw),dx=cam.position.x-v.x,dz=cam.position.z-v.z,d=Math.hypot(dx,dz)||1,f=(dx*s+dz*c)/d,xs=m.bike?[0]:[m.W*.31,-m.W*.31],hy=m.bike?m.hl[0]:m.nose-.15,hz=m.bike?m.hl[1]:m.L/2+.06;for(const o of xs){if(f>.1)put(v.x+s*hz+c*o,v.y+hy+v.pitch*hz,v.z+c*hz-s*o,2.6*f+.4,1,.88,.68);else if(f<-.1){const z2=m.bike?m.zr-.2:-m.L/2-.06,b=v.parts.tail.material===MAT.brake;put(v.x+s*z2+c*o,v.y+(m.bike?.75:m.deck-.16)+v.pitch*z2,v.z+c*z2-s*o,b?1.9:1,b?.95:.5,.06,.03)}}};
  traffic.forEach(one);if(P.mode==='car'&&P.veh)one(P.veh);for(let i=k;i<k0+300;i++)A.z.setX(i,0);A.position.needsUpdate=A.color.needsUpdate=A.z.needsUpdate=true}

/* ---------- interface ---------- */
let tt=0;const toast=(s,d=2.6)=>{$('toast').textContent=s;$('toast').style.opacity=1;tt=d};
function ui(){const f=P.mode==='foot',n=f?near():null,e=$('enter');e.textContent=f?(n?'Get in '+n.m.name:''):P.veh.m.bike?'Get Off':'Get Out';if(n&&n.m.bike)e.textContent='Ride '+n.m.name;e.style.display=f&&!n?'none':'';$('ped').style.visibility=f?'hidden':''}
const base=cv(800,800,c=>{});
function drawBase(){const c=base.getContext('2d'),k=800/SIZE,X=v=>(v+HALF)*k;const d=c.createImageData(800,800);for(let y=0;y<800;y++)for(let x=0;x<800;x++){const wx=x/k-HALF,wz=y/k-HALF,h=sample(HG,wx,wz),s=clamp(.86+(h-sample(HG,wx+6,wz+6))*.03-(noise(wx/130+2,wz/130)>-.05&&sample(DG,wx,wz)>12?.06:0),.55,1),i=(y*800+x)*4;d.data[i]=226*s;d.data[i+1]=235*s;d.data[i+2]=244*s;d.data[i+3]=255}c.putImageData(d,0,0);
  c.fillStyle='#8fbad0';c.beginPath();c.arc(X(LAKE.x),X(LAKE.z),LAKE.r*k,0,7);c.fill();c.lineJoin='round';const ln=(p,cl,w,s)=>{c.strokeStyle=s;c.lineWidth=w;c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),X(q[1])));if(cl)c.closePath();c.stroke()};
  c.fillStyle='#b9c3cd';c.fillRect(X(-187),X(-187),374*k,374*k);for(const[w,s]of[[8,'#fff'],[5,'#39444f']]){ROADS.forEach(r=>ln(r.p,r.closed,w,s));for(let i=-2;i<=2;i++){ln([[i*90,-187],[i*90,187]],0,w*.7,s);ln([[-187,i*90],[187,i*90]],0,w*.7,s)}}}
function mini(){const c=$('mc').getContext('2d'),x=P.mode==='car'?P.veh.x:man.x,z=P.mode==='car'?P.veh.z:man.z,a=camYaw,k=800/SIZE,S=2.6;c.setTransform(1,0,0,1,0,0);c.fillStyle='#dfe8f1';c.fillRect(0,0,248,248);c.translate(124,140);c.rotate(a-Math.PI);c.scale(S,S);c.drawImage(base,-(x+HALF)*k,-(z+HALF)*k);
  const dot=(px,pz,r,s,cl)=>{let dx=(px-x)*k,dz=(pz-z)*k;const l=Math.hypot(dx,dz),m=40;if(cl&&l>m){dx*=m/l;dz*=m/l}c.fillStyle=s;c.beginPath();c.arc(dx,dz,r/S,0,7);c.fill();c.lineWidth=2/S;c.strokeStyle='#fff';c.stroke()};
  if(job){const p=job.j.pts[job.i];dot(p[0],p[1],9,'#ff6a3d',1)}else jobs.forEach(j=>dot(j.at[0],j.at[1],8,'#1f8fd6',1));
  c.setTransform(1,0,0,1,124,140);const y=(P.mode==='car'?P.veh.yaw:man.yaw)-a;c.rotate(-y);c.fillStyle='#d8330f';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(0,-15);c.lineTo(11,12);c.lineTo(0,6);c.lineTo(-11,12);c.closePath();c.fill();c.stroke()}
function openMap(o){$('map').hidden=!o;if(!o)return;const c=$('mb').getContext('2d');c.drawImage(base,0,0);const x=P.mode==='car'?P.veh.x:man.x,z=P.mode==='car'?P.veh.z:man.z;c.fillStyle='#1f8fd6';c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc((x+HALF)/3,(z+HALF)/3,11,0,7);c.fill();c.stroke()}
function initMap(){const pl=[['City',[0,40],0],['Pine Village',W.village],['Highway Dhaba',W.dhaba],['Hill Temple',W.temple],['Frozen Lake',[LAKE.x+100,LAKE.z-30],-1.7]];pl.forEach(([n,p,y])=>{const b=document.createElement('button');b.textContent=n;b.style.left=(p[0]+HALF)/SIZE*100+'%';b.style.top=(p[1]+HALF)/SIZE*100+'%';b.onclick=()=>{let yaw=y;if(yaw===undefined){const R=[LOOP,PASS].find(r=>r.includes(p)),i=R.indexOf(p),q=W.along(R,i,3);yaw=q[3]}const x=p[0]+Math.cos(yaw)*2.7,z=p[1]-Math.sin(yaw)*2.7;if(job)endJob();if(P.mode==='car'){const v=P.veh;Object.assign(v,{x,z,yaw,y:ground(x,z),dx:0,dz:0,vx:0,vz:0,vy:0,yr:0,speed:0})}else Object.assign(man,{x,z,yaw,y:ground(x,z)});camYaw=yaw;orbit=0;arm=3;openMap(false);camera(.016,true);toast(n)};$('mw').append(b)})}
let tab=0;const TB=[['All',()=>1],['Cars',m=>!m.bike&&!['suv','off','pickup','van','bus'].includes(m.type)],['SUVs & Big',m=>['suv','off','pickup','van','bus'].includes(m.type)],['Bikes',m=>m.bike]];
function drawGar(scroll){const v=P.veh;$('gn').textContent=v.m.brand+' '+v.m.name;$('gs').textContent=`${TYPE[v.m.type]}, ${v.m.top} km/h`+(v.m.ev?', Electric':'');$('tabs').innerHTML=TB.map((t,i)=>`<button class="${i===tab?'on':''}" data-i="${i}">${t[0]}</button>`).join('');$('cars').innerHTML=MODELS.filter(TB[tab][1]).map(m=>`<button class="${m.id===v.id?'on':''}" data-i="${m.id}"><small>${m.brand}</small><b>${m.name}</b><small>${TYPE[m.type]}</small><small>${m.top} km/h</small></button>`).join('');$('cols').innerHTML=PAINT.map((c,i)=>`<button aria-label="Colour ${i+1}" class="${i===v.ci?'on':''}" data-i="${i}" style="background:#${c.toString(16).padStart(6,'0')}"></button>`).join('');if(scroll){const e=$('cars').querySelector('.on');if(e)$('cars').scrollLeft=e.offsetLeft-60}}
function openGar(o){if(o&&P.mode==='foot')swap(save.id,save.ci);if(o&&Math.abs(P.veh.speed)>1){const v=P.veh;v.dx=v.dz=v.vx=v.vz=v.speed=0}garage=o;$('gar').hidden=!o;$('hud').hidden=o;orbit=orbitP=0;if(o){ca=0;drawGar(true)}else{camYaw=P.veh.yaw;camera(.016,true)}}
const tap=(id,f)=>$(id).addEventListener('click',e=>{f();e.currentTarget.blur()});
const row=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b)f(+b.dataset.i)});
function initUI(){
  row('tabs',i=>{tab=i;drawGar();$('cars').scrollLeft=0});row('cars',i=>{const s=$('cars').scrollLeft;swap(i,P.veh.ci);drawGar();$('cars').scrollLeft=s});row('cols',i=>{setPaint(P.veh,i);save.ci=i;store();const s=$('cols').scrollLeft,q=$('cars').scrollLeft;drawGar();$('cols').scrollLeft=s;$('cars').scrollLeft=q});
  const cy=()=>{camMode=(camMode+1)%3;toast(['पीछे से','दूर से','ड्राइवर की नज़र'][camMode],1.2)},tm=()=>{save.time=(save.time+1)%3;setT();store()},reset=()=>{if(P.mode!=='car')return;const v=P.veh;let b=null,bd=1e9;for(const r of ROADS)r.p.forEach((p,i)=>{const d=Math.hypot(p[0]-v.x,p[1]-v.z);if(d<bd){bd=d;b=[r.p,i]}});if(!inTown(v.x,v.z)&&bd>5){const q=W.along(b[0],clamp(b[1],1,b[0].length-2),2.7);v.x=q[0];v.z=q[1];v.yaw=q[3]}else if(inTown(v.x,v.z)){v.x=Math.round(v.x/90)*90+2.7;v.yaw=0}v.y=ground(v.x,v.z)+.3;v.dx=v.dz=v.vx=v.vz=v.vy=v.yr=v.speed=0;camYaw=v.yaw;camera(.016,true)},snd=()=>{muted=!muted;if(au)au.m.gain.value=muted?0:.5;$('bS').textContent=muted?'Sound Off':'Sound On'};
  const nxt=()=>{if(garage)return;swap((save.id+1)%MODELS.length,save.ci);toast(P.veh.m.brand+' '+P.veh.m.name,1.6)};tap('bG',()=>openGar(true));tap('bN',nxt);tap('gok',()=>openGar(false));tap('bC',cy);tap('bT',tm);tap('bS',snd);tap('bR',reset);tap('mini',()=>openMap(true));tap('mx',()=>openMap(false));tap('enter',toggleRide);tap('jx',()=>endJob('काम छोड़ दिया'));$('horn').addEventListener('pointerdown',horn);
  const hold={gas:0,brk:0,hb:0};for(const k in hold){const e=$(k),s=v=>ev=>{ev.preventDefault();hold[k]=v;e.classList.toggle('on',!!v);if(v)try{e.setPointerCapture(ev.pointerId)}catch(_){}};e.addEventListener('pointerdown',s(1));for(const n of['pointerup','pointercancel','lostpointercapture'])e.addEventListener(n,s(0))}
  const J=$('joy'),K=J.firstElementChild,jy={x:0,y:0,id:null};const mv=e=>{const r=J.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left-R)/(R*.8),y=(e.clientY-r.top-R)/(R*.8);const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}jy.x=x;jy.y=-y;K.style.transform=`translate(${x*R*.62}px,${y*R*.62}px)`};
  J.addEventListener('pointerdown',e=>{jy.id=e.pointerId;J.setPointerCapture(e.pointerId);mv(e)});J.addEventListener('pointermove',e=>{if(e.pointerId===jy.id)mv(e)});for(const n of['pointerup','pointercancel'])J.addEventListener(n,()=>{jy.x=jy.y=0;jy.id=null;K.style.transform=''});
  let dr=null;$('c').addEventListener('pointerdown',e=>{dr=[e.clientX,e.clientY,e.pointerId]});addEventListener('pointermove',e=>{if(!dr||e.pointerId!==dr[2])return;orbit-=(e.clientX-dr[0])*.006;orbitP=clamp(orbitP+(e.clientY-dr[1])*.005,-.3,1);orbitT=1.6;dr[0]=e.clientX;dr[1]=e.clientY});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(dr&&e.pointerId===dr[2])dr=null});
  addEventListener('keydown',e=>{if(!playing)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=1;const f={KeyE:toggleRide,KeyC:cy,KeyT:tm,KeyH:horn,KeyR:reset,KeyV:nxt,KeyG:()=>openGar(!garage),KeyM:()=>openMap($('map').hidden),Escape:()=>{openMap(false);if(garage)openGar(false)}}[e.code];if(f)f()});addEventListener('keyup',e=>{keys[e.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
  document.addEventListener('visibilitychange',()=>{if(au)document.hidden?au.c.suspend():au.c.resume()});document.addEventListener('contextmenu',e=>e.preventDefault());
  G.read=()=>{const l=keys.KeyA||keys.ArrowLeft?1:0,r=keys.KeyD||keys.ArrowRight?1:0,u=keys.KeyW||keys.ArrowUp?1:0,d=keys.KeyS||keys.ArrowDown?1:0;const jx=Math.abs(jy.x)<.1?0:jy.x*Math.abs(jy.x)**.4;inp.steer=clamp(l-r-jx,-1,1);inp.thr=Math.max(u,hold.gas);inp.brk=Math.max(d,hold.brk);inp.hb=keys.Space||hold.hb?1:0;inp.mx=clamp(r-l+jy.x,-1,1);inp.my=clamp(u-d+jy.y,-1,1)}}
function setT(){setTime(save.time,sc,ren,L);$('bT').textContent=TIMES[save.time].n;glow.material.uniforms.k.value=Math.min(1.25,.35+W.lit*.6);const q=save.time===2?.55:.96;flakes.material.uniforms.c.value.setRGB(q,q*1.02,q*1.05);spray.o.material.uniforms.c.value.setRGB(q*.95,q*.98,q)}

/* ---------- loop ---------- */
const G=window.game={P,inp,cam,sc,ren,traffic,parked,MODELS,swap,openGar,toggleRide,save,setT};let fr=0;
function step(dt){time+=dt;const pause=!$('map').hidden;
  if(playing&&!garage&&!pause){G.read();if(G.force)Object.assign(inp,G.force);if(P.mode==='car'){const n=Math.ceil(dt/.017);for(let i=0;i<n;i++)drive(P.veh,inp,dt/n);const b=inp.brk||inp.hb;P.veh.parts.tail.material=b?MAT.brake:MAT.tail}else walk(dt);const p=P.mode==='car'?P.veh:man;jobTick(dt,p.x,p.z)}
  if(!pause&&!garage)moveTraffic(dt);if(!pause)camera(dt);
  const p=P.mode==='car'&&P.veh?P.veh:man,v=P.mode==='car'?P.veh:null;
  L.sun.target.position.set(Math.round(p.x*2)/2,p.y,Math.round(p.z*2)/2);L.sun.position.copy(L.sun.target.position).addScaledVector(SUN,120);
  if(v){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),hz=v.m.bike?v.m.hl[1]:v.m.L/2,hy=v.m.bike?v.m.hl[0]:v.m.nose-.12;spot.position.set(v.x+s*hz,v.y+hy+v.pitch*hz+.1,v.z+c*hz);spot.target.position.set(v.x+s*(hz+18),v.y+hy-1.2+v.pitch*18,v.z+c*(hz+18));spot.intensity=[0,190,480][save.time];beam.visible=save.time>0&&camMode!==2;beam.material.uniforms.k.value=[0,.1,.15][save.time];beam.position.copy(spot.position);beam.rotation.set(-v.pitch+.05,v.yaw,0,'YXZ')}else{spot.intensity=0;beam.visible=false}
  const gu=W.gust.value=clamp(.45+.33*Math.sin(time*.37)+.22*Math.sin(time*.91+1.3),0,1);W.wt.value=SLOW?time*.3:time;
  const u=flakes.material.uniforms,wx=.6+gu*2.9,wz=wx*.43;u.g.value.set(wx,0,wz);u.w.value.x+=wx*dt*(SLOW?.4:1);u.w.value.y+=wz*dt*(SLOW?.4:1);
  if(!SLOW&&!pause&&Math.random()<dt*22*gu){const a=Math.random()*6.3,r=4+Math.random()*20,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(surface(x,z))puff(x,ground(x,z)+.12,z,wx*1.5,.9,wz*1.5)}
  u.t.value=SLOW?time*.4:time;u.o.value.copy(cam.position);u.v.value.copy(cv0);
  for(let i=0;i<spray.n;i++)if(spray.a[i]>0){spray.a[i]=Math.max(0,spray.a[i]-dt*1.5);spray.v[i*3+1]-=2.2*dt;for(let k=0;k<3;k++)spray.p[i*3+k]+=spray.v[i*3+k]*dt}spray.o.geometry.attributes.position.needsUpdate=spray.o.geometry.attributes.a.needsUpdate=true;
  const H=ren.domElement.height;glow.material.uniforms.h.value=H;spray.o.material.uniforms.h.value=H;glows();
  jobs.forEach(j=>{j.o.visible=!job&&!garage&&playing;j.o.scale.x=j.o.scale.z=1+Math.sin(time*2.4)*.05});rings[0].scale.x=rings[0].scale.z=1.4+Math.sin(time*4)*.1;
  if(fr++%8===0){for(const c of W.chunks)c.o.visible=Math.hypot(c.x-cam.position.x,c.z-cam.position.z)<c.far;for(const o of parked)o.root.visible=Math.hypot(o.x-cam.position.x,o.z-cam.position.z)<240;if(P.mode==='foot'&&playing)ui()}
  if(playing&&fr%3===0){$('sv').textContent=Math.round(v?Math.abs(v.speed)*3.6:man.sp*3.6);mini()}if(tt>0&&(tt-=dt)<=0)$('toast').style.opacity=0;engine(dt)}
G.step=step;G.draw=()=>ren.render(sc,cam);
let t0=0,ac=0,an=0;function loop(t){if(G.stop)return;requestAnimationFrame(loop);const raw=(t-t0)/1000;t0=t;const dt=clamp(raw,.001,.05);step(dt);ren.render(sc,cam);
  if(raw<.5&&playing){ac+=raw;if(++an===50){const f=50/ac,mx=Math.min(devicePixelRatio||1,TOUCH?1.75:2);let q=ratio;if(f<38)q=Math.max(.7,ratio*.85);else if(f>57)q=Math.min(mx,ratio*1.06);if(Math.abs(q-ratio)>.03){ratio=q;ren.setPixelRatio(q);size()}ac=an=0}}}
async function boot(){const bar=$('bar').firstElementChild,st=[()=>{PBR.init();initMats()},()=>{buildHeights()},()=>{W.clear=[];const v=Math.round(LOOP.length*4.4/12);for(let k=-28;k<=28;k+=4)W.clear.push([...LOOP[v+k],30]);const d=LOOP[Math.round(LOOP.length*10.5/12)];W.clear.push([...d,34]);for(const f of[.12,.2,.34,.47,.5,.68,.8,.9])W.clear.push([...PASS[Math.round(PASS.length*f)],f===.47?42:30]);buildTerrain(sc)},()=>buildRoads(sc),()=>buildTown(sc),()=>buildOutside(sc),()=>buildForest(sc),()=>{buildSky(sc);initFx();setT();man=makeMan()},()=>{initParked()},()=>{initTraffic()},()=>{initJobs();drawBase();initMap();initUI()},()=>{const v=makeVehicle(save.id,save.ci,{rider:1});v.x=2.7;v.z=22;v.y=ground(2.7,22);sc.add(v.root);ride(v);poseVehicle(v)}];
  try{await Promise.race([document.fonts.load('700 78px Mukta','चाय'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
  for(let i=0;i<st.length;i++){st[i]();bar.style.width=(i+1)/st.length*100+'%';await new Promise(r=>setTimeout(r,16))}
  G.ready=true;$('bar').hidden=true;$('go').disabled=false;$('go').textContent='Start Driving';requestAnimationFrame(loop);
  $('go').onclick=()=>{$('start').hidden=true;$('hud').hidden=false;playing=true;initAudio();arm=2;orbit=0;camera(.016,true);toast('नीले निशान में जाओ तो काम मिलेगा',4);ui()}}
boot().catch(e=>{$('go').textContent='इस ब्राउज़र में गेम नहीं खुल पाया';console.error(e)})
}
