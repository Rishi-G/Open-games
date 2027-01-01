// Weather states blend into each other and drive clouds, fog, light, wet roads, puddles, ice, settled snow, wind, grip and sound.
// c cloud, rain, snow, wet: damp film, pud: water standing in hollows, ice: frozen puddles and crust, cov: settled snow, w wind, th lightning, dk dark cloud base
const WX={sunny:{n:'Sunny',c:.2,w:.75},cloudy:{n:'Cloudy',c:.8,w:1},rain:{n:'Rain',c:.95,rain:.55,wet:.85,pud:.55,fog:.12,w:1.1,dk:.35},storm:{n:'Thunderstorm',c:1,rain:1,wet:1,pud:.95,fog:.22,w:2.1,th:1,dk:.85},snow:{n:'Light snow',c:.85,snow:.42,cov:.45,wet:.2,ice:.5,pud:.2,fog:.16},blizzard:{n:'Heavy snow',c:1,snow:1,cov:.95,wet:.1,ice:.8,pud:.2,fog:.46,w:2.1,dk:.2},fog:{n:'Fog',c:.7,fog:1,wet:.35,w:.4},mist:{n:'Morning mist',c:.32,fog:.55,wet:.2,w:.4}};
const WXV=['c','wet','pud','ice','cov','fog','rain','snow','w','th','dk'],wx={k:'sunny',t:230,v:Object.fromEntries(WXV.map(k=>[k,k==='c'?.2:k==='w'?.75:0])),flash:0,next:4,tun:0,cold:0,re:0};
W.pud={value:0};W.ice={value:0};W.gloom=0;
// The player's own mix from the weather page. What falls decides what lies on the ground.
function ownWeather(){const q=save.set.wc||{},r=q.rain||0,s=q.snow||0;return{c:Math.max(q.c??.3,r*.95,s*.95),rain:r,snow:s,fog:Math.max(q.fog||0,r*.2,s*.42),w:q.w??1,th:q.th||0,wet:Math.max(r>0?.5+r*.5:0,s*.2,(q.fog||0)*.3),pud:r>0?.25+r*.72:s*.2,ice:q.cov>0||s>0?.35+.5*Math.max(s,q.cov||0):0,cov:Math.max(q.cov||0,s>0?.25+s*.7:0),dk:clamp(r*.8+(q.th||0)*.35,0,.9)}}
const wxNow=()=>wx.k==='own'?ownWeather():WX[wx.k],wxName=k=>k==='auto'?'Changing':k==='own'?'My own mix':WX[k].n;
function setWeather(k,now){wx.k=k;wx.t=130+Math.random()*130;if(now){const T=wxNow();for(const q of WXV)wx.v[q]=T[q]||0}}
// puts a choice on screen at once, also while the game is paused
const wxShow=()=>{const p=P.mode==='car'&&P.veh?P.veh:man;weather(0,p);wx.cold=0;setT();DAY.pick()};
// Changing weather follows a front: clouds build up before rain, rain may turn into a storm, mist stays behind.
const FRONT={sunny:[['sunny',6],['cloudy',3],['mist',.4]],cloudy:[['sunny',4],['rain',1.8],['storm',.5],['snow',.5]],rain:[['cloudy',2],['storm',.8],['mist',1.2],['sunny',2]],storm:[['rain',2],['cloudy',1],['sunny',1]],snow:[['sunny',2],['cloudy',2],['blizzard',.5]],blizzard:[['snow',2],['cloudy',1]],mist:[['sunny',3]],fog:[['sunny',2]]};
function weather(dt,p){const S=save.set;if(S.weather!=='auto'){if(wx.k!==S.weather)setWeather(S.weather)}else if(wx.k==='own')setWeather('sunny');else if((wx.t-=dt)<=0){const L=FRONT[wx.k]||FRONT.sunny;let r=Math.random()*L.reduce((a,b)=>a+b[1],0);for(const[k,w]of L)if((r-=w)<=0){setWeather(k);break}if(wx.k==='sunny')wx.t+=120}
  const T=wxNow(),V=wx.v;
  // it gets colder with height: what falls as rain in the valley comes down as snow on the passes
  const ht=(p.y??0),cold=S.weather==='auto'?sstep(72,108,ht):0;wx.cold+=(cold-wx.cold)*Math.min(1,dt*.25);const C=wx.cold,tgt=q=>{const a=T[q]||0;return C<.01?a:q==='snow'?Math.max(a,(T.rain||0)*C):q==='rain'?a*(1-C):q==='cov'?Math.max(a,(T.rain||0)*.6*C):q==='ice'?Math.max(a,(T.wet||0)*C*.8):q==='pud'?a*(1-C*.7):a};
  for(const q of WXV){const tg=tgt(q),up=tg>V[q],sp=q==='cov'?(up?.02:.014):q==='wet'?(up?.06:.014):q==='pud'?(up?.022:.0065):q==='ice'?.03:.09;V[q]+=clamp(tg-V[q],-sp*dt,sp*dt)}
  W.cloud.value=V.c;W.wet.value=V.wet;W.pud.value=V.pud;W.ice.value=V.ice;W.rain.value=V.rain;W.gloom=V.dk;const low=green(p.x,p.z);W.cover.value=V.cov*(1-.3*clamp(low,0,1));W.frost.value+=((V.snow>.05?Math.min(1,V.snow+.2):0)*(1-wx.tun)-W.frost.value)*Math.min(1,dt*.04);W.fogK=clamp(V.fog,0,1);W.fogD=.0125/clamp(Math.exp(-Math.max(cam.position.y*1.5-8,0)*.011),.35,1);W.fk.value=W.fogK*.92;W.windK=V.w;
  wx.tun+=((inTunnel(p.x,p.z)?1:0)-wx.tun)*Math.min(1,dt*2.2);
  // lightning: never more than two flashes in a second
  if(V.th>.05&&(wx.next-=dt*(.35+V.th))<0){wx.next=3.5+Math.random()*9;BOLT.strike()}
  if(wx.re>0&&(wx.re-=dt)<=0){wx.flash=Math.max(wx.flash,wx.pow*.7);BOLT.a=Math.max(BOLT.a,.8)}wx.flash*=Math.exp(-dt*8);if(wx.flash<.002)wx.flash=0;HDRI.fl.value=wx.flash*2.2;BOLT.step(dt);
  // drops burst on the ground around the camera
  if(V.rain>.1&&wx.tun<.5&&!SLOW){const n=V.rain*(TOUCH?34:80)*dt,cx=cam.position.x,cz=cam.position.z;let k=Math.floor(n)+(Math.random()<n%1?1:0);while(k-->0){const a=camYaw+(Math.random()-.5)*1.7,r=2.5+Math.random()*14,x=cx+Math.sin(a)*r,z=cz+Math.cos(a)*r;puff(x,ground(x,z)+.03,z,rand(.5),.9+Math.random()*.9,rand(.5),5,.8,.55)}}}

/* ---------- lightning ---------- */
// A forked channel from the cloud base to the ground, built anew for every strike.
const BOLT={a:0,n:420};
BOLT.init=()=>{const g=new THREE.BufferGeometry(),n=BOLT.n,ix=[];for(let i=0;i<n;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);BOLT.p=new THREE.BufferAttribute(new Float32Array(n*12),3);BOLT.q=new THREE.BufferAttribute(new Float32Array(n*12),3);BOLT.s=new THREE.BufferAttribute(new Float32Array(n*8),2);g.setAttribute('position',BOLT.p);g.setAttribute('e',BOLT.q);g.setAttribute('s',BOLT.s);g.setIndex(ix);
  BOLT.o=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{a:{value:0}},vertexShader:`attribute vec3 e;attribute vec2 s;varying vec2 u;void main(){vec4 m=viewMatrix*vec4(position,1.),q=viewMatrix*vec4(e,1.);vec2 d=normalize(q.xy/-q.z-m.xy/-m.z+1e-6)*sign(s.y);float w=abs(s.y)*max(1.,-m.z*.0022);m.xy+=vec2(-d.y,d.x)*s.x*w;u=vec2(s.x,min(1.,abs(s.y)));gl_Position=projectionMatrix*m;}`,
    fragmentShader:'varying vec2 u;uniform float a;void main(){float d=abs(u.x),k=exp(-d*d*120.)*1.6+exp(-d*d*7.)*.16;gl_FragColor=vec4(mix(vec3(.45,.55,1.),vec3(1.),smoothstep(.3,1.,k))*k*a*u.y,1.);}'}));BOLT.o.frustumCulled=false;BOLT.o.renderOrder=-8;BOLT.o.visible=false;sc.add(BOLT.o)};
BOLT.strike=()=>{if(!BOLT.o)BOLT.init();const near=Math.random()<.72,d=350+Math.random()*1500,a=near?camYaw+(Math.random()-.5)*1.5:Math.random()*6.28,x=cam.position.x+Math.sin(a)*d,z=cam.position.z+Math.cos(a)*d,y0=ground(clamp(x,-HALF,HALF),clamp(z,-HALF,HALF)),top=y0+420+Math.random()*160;let n=0;
  const seg=(A,B,w)=>{if(n>=BOLT.n)return;const i=n*12,j=n*8,P=BOLT.p.array,Q=BOLT.q.array,S2=BOLT.s.array;[[A,B,-1,w],[A,B,1,w],[B,A,-1,-w],[B,A,1,-w]].forEach(([p,q,s,k],c)=>{P.set(p,i+c*3);Q.set(q,i+c*3);S2[j+c*2]=s;S2[j+c*2+1]=k});n++},
  fork=(p,ex,ez,ey,w,lv)=>{let A=p;const N=Math.max(4,Math.round((p[1]-ey)/13));for(let i=1;i<=N;i++){const t=i/N,j=(1-t)*13+5,B=[lerp(p[0],ex,t)+rand(j),lerp(p[1],ey,t)+rand(6),lerp(p[2],ez,t)+rand(j)];seg(A,B,w*(lv?1-t*.7:1));if(lv<2&&Math.random()<(lv?.07:.16)&&t<.85){const l=(60+Math.random()*130)*(1-t*.5),h=Math.random()*6.28;fork(B,B[0]+Math.cos(h)*l,B[2]+Math.sin(h)*l,Math.max(ey+10,B[1]-l*(.7+Math.random()*.6)),w*.5,lv+1)}A=B}};
  fork([x+rand(90),top,z+rand(90)],x,z,y0,2.3,0);BOLT.o.geometry.setDrawRange(0,n*6);for(const k of['p','q','s'])BOLT[k].needsUpdate=true;
  const pw=wx.pow=clamp(1.15-d/2200,.35,1);wx.flash=pw;wx.re=Math.random()<.6?.5+Math.random()*.1:0;BOLT.a=1;HDRI.fd.value.set(Math.sin(a),.22,Math.cos(a)).normalize();setTimeout(()=>thunder(pw),d/340*1000)};
BOLT.step=dt=>{if(!BOLT.o)return;BOLT.a*=Math.exp(-dt*5.5);BOLT.o.visible=BOLT.a>.03&&wx.tun<.5;BOLT.o.material.uniforms.a.value=Math.min(1,BOLT.a*1.3)};
const inTunnel=(x,z)=>W.tunnels.some(t=>{const m=t.P[(t.i0+t.i1)>>1];if(Math.hypot(m[0]-x,m[1]-z)>(t.i1-t.i0)*3.2)return false;for(let i=t.i0;i<=t.i1;i++)if(Math.hypot(t.P[i][0]-x,t.P[i][1]-z)<8.5)return true;return false});
