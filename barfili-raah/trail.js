// What moving vehicles do to the ground and the air: powder snow, spray, dust and ruts that stay in fresh snow.

/* ---------- particles, moved by the graphics chip ---------- */
// A particle is written once, when it is born. Its path (drag, gravity, wind) is worked out in the vertex shader.
// kind: 0 powder snow, 1 water mist, 2 dust and earth, 3 tyre smoke, 4 lumps of snow, 5 drops
const DUST={n:TOUCH?760:2000,i:0,lo:1e9,hi:-1,t:-9,
  // life, size at birth, growth, opacity
  K:[[1.9,.55,2.3,.62],[.8,.4,1.5,.3],[1.2,.35,1.7,.5],[2.5,.7,3.4,.3],[1.1,.07,.02,.95],[.5,.03,.01,.6]]};
DUST.init=sc=>{const n=DUST.n,g=new THREE.BufferGeometry(),A=(k,s)=>{const a=new THREE.BufferAttribute(new Float32Array(n*s),s);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a};DUST.a=[A('position',3),A('v',3),A('q',4)];for(let i=0;i<n;i++)DUST.a[2].setXYZW(i,-99,1,0,0);
  const tx=tex(cv(256,256,c=>{const r=localRnd(12);c.clearRect(0,0,256,256);for(let i=0;i<190;i++){const a=r()*6.3,d=Math.sqrt(r())*74,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,q=9+r()*36*(1-d/100),g=c.createRadialGradient(x,y,0,x,y,q),v=140+r()*115|0;g.addColorStop(0,`rgba(${v},${v},${v},.2)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);c.fillStyle=g;c.fillRect(0,0,256,256)}}),false,false);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{h:{value:800},t:{value:0},w:{value:V3()},c:{value:new THREE.Color(1,1,1)},sl:{value:new THREE.Color(0,0,0)},T:{value:tx}},vertexShader:`attribute vec3 v;attribute vec4 q;uniform float h,t;uniform vec3 w;varying float f,k,r;
    void main(){float a=t-q.x,u=a/q.y;k=q.w;if(u<0.||u>1.){gl_Position=vec4(0.,0.,9.,1.);gl_PointSize=0.;f=0.;r=0.;return;}
      float d=k<.5?1.7:k<1.5?2.4:k<2.5?2.:k<3.5?1.5:k<4.5?.5:.4,g=k<.5?-.75:k<1.5?-1.6:k<2.5?-2.2:k<3.5?.34:-9.4;vec3 p=position+v*(1.-exp(-d*a))/d;p.y+=.5*g*a*a;p+=w*(k<.5?.32:k<1.5?.3:k<3.5?.4:.03)*a*a/(1.+a);p.y=max(p.y,position.y-.13);
      vec4 m=viewMatrix*vec4(p,1.);r=fract(q.x*37.7+position.x*3.1)*6.28+a*(fract(position.z*7.)-.5)*1.5;f=(k>3.5?1.-smoothstep(.75,1.,u):smoothstep(0.,.07,u)*pow(1.-u,1.3))*smoothstep(.5,2.6,-m.z);
      gl_Position=projectionMatrix*m;gl_PointSize=min((q.z+(k<.5?2.3:k<1.5?1.5:k<2.5?1.7:k<3.5?3.4:.02)*sqrt(u)*q.z*1.6)*h*projectionMatrix[1][1]*.5/-m.z,h*.55);}`,
    fragmentShader:`varying float f,k,r;uniform vec3 c,sl;uniform sampler2D T;void main(){vec2 p=gl_PointCoord-.5;if(k>3.5){float d=length(p*vec2(1.,k>4.5?.6:1.));if(d>.5)discard;gl_FragColor=vec4((c+sl*.5)*(k>4.5?vec3(.8,.87,.95):mix(vec3(.45,.52,.63),vec3(1.05),smoothstep(.3,-.35,p.y))),f*(k>4.5?.38:.95)*smoothstep(.5,.3,d));return;}
      float s=sin(r),o=cos(r);vec4 t=texture2D(T,mat2(o,s,-s,o)*p+.5);float e=smoothstep(.5,.28,length(p));vec3 b=k<.5?c:k<1.5?c*vec3(.74,.8,.87):k<2.5?c*vec3(.52,.43,.33):c*vec3(.86,.87,.89);
      // lit from above and by the sun: bright crest, grey-blue underside
      float hh=clamp(.42-p.y*1.7+(t.r-.62)*2.4,0.,1.);b=k<.5?b*mix(vec3(.45,.53,.65),vec3(.99,1.,1.02),hh)+sl*.4*hh*hh:b*(.66+.5*t.r-.22*p.y)+sl*.25*t.r*(.6-p.y);gl_FragColor=vec4(b,min(1.,t.a*1.3)*e*f*(k<.5?.8:k<1.5?.3:k<2.5?.5:.32));}`});
  DUST.o=new THREE.Points(g,m);DUST.o.frustumCulled=false;DUST.o.renderOrder=14;DUST.o.visible=false;DUST.o.onAfterRender=()=>{DUST.lo=1e9;DUST.hi=-1};sc.add(DUST.o);return DUST.o};
function puff(x,y,z,vx,vy,vz,k=0,sz=1,lf=1){const D=DUST,i=D.i=(D.i+1)%D.n,K=D.K[k],[p,v,q]=D.a,L=K[0]*lf*(.75+Math.random()*.5);p.setXYZ(i,x,y,z);v.setXYZ(i,vx,vy,vz);q.setXYZW(i,time,L,K[1]*sz*(.7+Math.random()*.6),k);if(i<D.lo)D.lo=i;if(i>D.hi)D.hi=i;D.t=Math.max(D.t,time+L)}
DUST.up=(gx,gz)=>{const D=DUST,u=D.o.material.uniforms;u.t.value=time;u.w.value.set(gx,0,gz);D.o.visible=time<D.t;if(D.hi>=0){for(const a of D.a){a.updateRange.offset=D.lo*a.itemSize;a.updateRange.count=(D.hi-D.lo+1)*a.itemSize;a.needsUpdate=true}}};

/* ---------- ruts ---------- */
// A square of ground around the player is kept as a picture of how far wheels have pressed the snow down.
// It wraps round like a globe, so nothing has to be copied while driving. Ground and road shaders read it.
const RUT={H:36,N:TOUCH?768:1024,T:{value:null},P:{value:V3(0,0,36)},on:0,q:[],last:new Map(),f:0,cx:1e9,cz:1e9};
RUT.glsl=`uniform sampler2D ruT;uniform vec3 ruP;
  float rut(vec2 p){vec2 d=abs(p-ruP.xy);return texture2D(ruT,p/(2.*ruP.z)).r*(1.-smoothstep(.8,.97,max(d.x,d.y)/ruP.z));}`;
RUT.uni=s=>{s.uniforms.ruT=RUT.T;s.uniforms.ruP=RUT.P};
RUT.init=()=>{const R=RUT;R.rt=new THREE.WebGLRenderTarget(R.N,R.N,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping});R.T.value=R.rt.texture;R.cam=new THREE.OrthographicCamera(0,1,1,0,-1,1);
  const n=R.max=96,g=new THREE.BufferGeometry(),ix=[];for(let i=0;i<n;i++)ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2);R.pa=new THREE.BufferAttribute(new Float32Array(n*12),3).setUsage(THREE.DynamicDrawUsage);R.ua=new THREE.BufferAttribute(new Float32Array(n*8),2).setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',R.pa);g.setAttribute('uv',R.ua);g.setIndex(ix);
  const B={depthTest:false,depthWrite:false,transparent:true,toneMapped:false,blending:THREE.CustomBlending};R.m=new THREE.Mesh(g,new THREE.ShaderMaterial({...B,side:THREE.DoubleSide,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;void main(){float a=1.-smoothstep(.55,1.,abs(u.x));gl_FragColor=vec4(a*u.y);}'}));R.m.frustumCulled=false;R.sc=new THREE.Scene();R.sc.add(R.m);
  R.c=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(.5,.5,0),new THREE.ShaderMaterial({...B,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,uniforms:{P:R.P,k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform vec3 P;uniform float k;void main(){vec2 w=abs(mod(u*2.*P.z-P.xy+P.z,2.*P.z)-P.z);gl_FragColor=vec4(max(w.x,w.y)>P.z*.97?0.:k);}'}));R.c.frustumCulled=false;R.cs=new THREE.Scene();R.cs.add(R.c);
  const a0=ren.getClearAlpha();ren.setClearAlpha(0);ren.setRenderTarget(R.rt);ren.clear();ren.setRenderTarget(null);ren.setClearAlpha(a0)};
// one vehicle rolls on: a strip for every wheel that has moved
RUT.roll=(v,k)=>{const m=v.m,s=Math.sin(v.yaw),c=Math.cos(v.yaw),W2=m.bike?[0]:[m.W/2-.2,-m.W/2+.2],L=RUT.last.get(v)||RUT.last.set(v,[]).get(v),hw=m.bike?.1:m.type==='truck'||m.type==='bus'?.22:.17;let i=0;for(const z of[m.zf,m.zr])for(const o of W2){const x=v.x+s*z+c*o,y=v.z+c*z-s*o,l=L[i];if(l&&k>0){const dx=x-l[0],dz=y-l[1],d=Math.hypot(dx,dz);if(d<.22){i++;continue}if(d<6)RUT.q.push([l[0]-dx/d*.06,l[1]-dz/d*.06,x,y,-dz/d*hw,dx/d*hw,k])}L[i++]=k>0?[x,y]:null}};
RUT.step=(me,dt)=>{const R=RUT;if(!R.rt)return;if(!R.q.length&&!R.on)return;if(R.q.length)R.on=40;R.on=Math.max(0,R.on-dt);const S=R.H*2,sh=ren.shadowMap.needsUpdate,ac=ren.autoClear;ren.shadowMap.needsUpdate=false;ren.autoClear=false;R.f+=dt*(wx.v.snow*.05+wx.v.rain*.03+.0006);
  ren.setRenderTarget(R.rt);if(Math.hypot(me.x-R.cx,me.z-R.cz)>.6||R.f>.016){R.cx=me.x;R.cz=me.z;R.P.value.set(me.x,me.z,R.H);R.c.material.uniforms.k.value=R.f>.016?1-R.f:1;if(R.f>.016)R.f=0;ren.render(R.cs,R.cam)}
  let n=0;const P2=R.pa.array,U=R.ua.array,add=(a,ox,oz)=>{if(n>=R.max)return;const b=n*12,e=n*8,f=(i,x,z,u)=>{P2[b+i*3]=x/S-ox;P2[b+i*3+1]=z/S-oz;U[e+i*2]=u;U[e+i*2+1]=a[6]};f(0,a[0]+a[4],a[1]+a[5],-1);f(1,a[0]-a[4],a[1]-a[5],1);f(2,a[2]+a[4],a[3]+a[5],-1);f(3,a[2]-a[4],a[3]-a[5],1);n++};
  for(const a of R.q){const u=(a[0]+a[2])/2/S,w=(a[1]+a[3])/2/S,i=Math.floor(u),j=Math.floor(w),e=.06,X=[i],Z=[j];if(u-i<e)X.push(i-1);if(u-i>1-e)X.push(i+1);if(w-j<e)Z.push(j-1);if(w-j>1-e)Z.push(j+1);for(const x of X)for(const z of Z)add(a,x,z)}R.q.length=0;
  if(n){R.m.geometry.setDrawRange(0,n*6);R.pa.needsUpdate=R.ua.needsUpdate=true;ren.render(R.sc,R.cam)}ren.setRenderTarget(null);ren.shadowMap.needsUpdate=sh;ren.autoClear=ac};

/* ---------- wheels on snow, water and earth ---------- */
const kRate=TOUCH?.62:1;
// how deep the snow is under this vehicle: its own surface, or what has settled on the road
const snowDeep=su=>su===1?1:su===0||su===3?sstep(.12,.7,W.cover.value)*.85:0;
function kick(v,su,av,sl,spin,dt){const m=v.m,s=Math.sin(v.yaw),c=Math.cos(v.yaw),sn=snowDeep(su),E=m.bike?[0]:[1,-1],hw=m.W/2-.18,big=m.type==='truck'||m.type==='bus'?1.5:m.bike?.7:1,dx=v.path?s*v.cur:v.dx??s*v.speed,dz=v.path?c*v.cur:v.dz??c*v.speed;
  const at=(e,z,k,b,u,side,sz,lf)=>{const o=e*hw;puff(v.x+s*z+c*o+rand(.14),v.y+.12+Math.random()*.1,v.z+c*z-s*o+rand(.14),dx*b+c*e*side+rand(.6),u,dz*b-s*e*side+rand(.6),k,sz,lf)};
  if(sn>.05&&(av>2.5||spin>.3)){
    // rooster tails: powder from every wheel, more from the driven ones, and lumps thrown off the tread
    const p=sn*(clamp(av/13,0,1.5)+Math.min(1.6,sl*.16)+spin*.9)*kRate*dt;for(const e of E){if(Math.random()<p*34)at(e,m.zr-.1,0,.34-spin*.3,.9+Math.random()*(1.1+av*.05)+sl*.1,.5+sl*.22,big*(.8+av*.018),1);if(Math.random()<p*13)at(e,m.zf+.1,0,.5,.5+Math.random()*.9,1+av*.05,big*.8,.7);if(Math.random()<p*26)at(e,m.zr-.15,4,.42-spin*.5,1.4+Math.random()*(1.5+av*.09),.6+Math.random(),big*(.6+Math.random()),1)}
    if(sl<2&&av>14&&Math.random()<p*16)at(rand(1),m.zr-m.L*.12,0,.55,.35+Math.random()*.5,0,big*1.9,1.25)}
  if(su===0||su===3||su===6){const w=su===6?1:sstep(.25,1,W.wet.value)*(1-sn);if(w>.03&&av>4){const p=w*clamp(av/17,0,1.5)*kRate*dt;for(const e of E){if(Math.random()<p*30)at(e,m.zr-.1,1,.5,.6+Math.random()*(.7+av*.04),.35,big*(.8+av*.014),1);if(Math.random()<p*34)at(e,m.zr-.2,5,.55,.8+Math.random()*(1+av*.07),.4+Math.random()*.6,big,1)}}}
  if(su>2&&su<6&&su!==3||su===3){const p=(su===5?clamp(av/50+sl/7,0,.5):clamp(av/15+sl/6,0,1))*kRate*dt*(1-sn)*(1-.7*W.wet.value);if(av>3&&Math.random()<p*46)at(m.bike?0:Math.random()<.5?1:-1,m.zr,2,.35,.8+Math.random()*(su===4?2:1.1),.3,big,1)}}
