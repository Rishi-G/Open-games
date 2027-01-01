// Keeps the picture steady: one mesh per distant vehicle, culling for street furniture, stable shadows and a quality governor.

/* ---------- distant vehicles ---------- */
// All parts of a vehicle become one mesh. A per-vertex code says what is paint or a lamp, so colour and lights stay individual.
const ONE={g:{},b:new Map(),code:{paint:1,head:2,tail:3,iL:4,iR:5,rev:6}};
ONE.pix=k=>{const t=PPL.mat(k).map.image;if(!t||!t.width)return null;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(t,0,0,128,128);return x.getImageData(0,0,128,128).data};
ONE.build=v=>{const m=v.m,F=GEO[v.id],L=[];if(!m.vin)return null;const M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),I=new THREE.Matrix4();
  for(const k in F){if(/^wheel|^arm$|^blur$|^stand$/.test(k))continue;const g=F[k].userData&&F[k].userData.far;if(!g)continue;let T=I;if(k==='sw')T=new THREE.Matrix4().compose(V3(...m.sw),Q.clone().setFromEuler(E.set(m.swr||0,0,0)),V3(1,1,1));L.push([g,T,BASEK(k)])}
  for(const w of v.wheels){const g=(F[w.w.key].userData||{}).far||F[w.w.key];L.push([g,new THREE.Matrix4().makeTranslation(w.p.position.x,w.r,w.p.position.z),'trim'])}
  // riders keep their clothes as vertex colours
  const av=CROWD[(v.id*5+v.ci*3)%CROWD.length];let R=null;if(m.bike){const r=VM.sit(av,m),px=ONE.pix(av);R={g:r.g,px};const H=VM.helmet(),c=new THREE.Color(VM.HC[v.id%6]),h=new THREE.Matrix4().compose(V3(r.head.x,r.head.y+.09,r.head.z+.028),new THREE.Quaternion(),V3(1.13,1.13,1.13));L.push([H.s,h,'lid',c],[H.v,h,'lid',new THREE.Color(0x07090b)])}
  let n=0,t=0;const all=R?[...L,[R.g,I,'rider']]:L;for(const[g]of all){n+=g.attributes.position.count;t+=g.index?g.index.count:g.attributes.position.count}
  const P2=new Float32Array(n*3),N=new Int8Array(n*4),U=new Float32Array(n*2),C=new Uint8Array(n*4),R2=new Uint8Array(n*4),A=new Uint8Array(n*4),X=n>65535?new Uint32Array(t):new Uint16Array(t),p=V3(),q=V3(),nm=new THREE.Matrix3();let o=0,x=0;const B=a=>Math.max(0,Math.min(255,Math.round(a*255)));
  for(const[g,T,k,hc]of all){const a=g.attributes,c=a.position.count,gl=k==='glass',rd=k==='rider',ld=k==='lid';nm.getNormalMatrix(T);for(let i=0;i<c;i++){const j=o+i;p.fromBufferAttribute(a.position,i).applyMatrix4(T).toArray(P2,j*3);q.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();N[j*4]=q.x*127;N[j*4+1]=q.y*127;N[j*4+2]=q.z*127;if(a.uv&&!gl&&k!=='paint'&&!rd&&!ld){U[j*2]=a.uv.getX(i);U[j*2+1]=a.uv.getY(i)}
      let r=.5,G2=.5,b=.5,me=0,ro=.6,ao=a.ao&&!rd&&!ld?a.ao.getX(i):1,cl=a.cl&&!rd&&!ld?a.cl.getX(i):0,cd=ONE.code[k]||0;
      if(gl){r=G2=.16;b=.18;ro=.07;me=.1;cd=0}else if(rd){ro=.85;if(R.px){const u=((a.uv.getX(i)%1)+1)%1,w=((a.uv.getY(i)%1)+1)%1,z=(Math.min(127,(1-w)*128|0)*128+Math.min(127,u*128|0))*4,s=e=>Math.sqrt(Math.pow(R.px[z+e]/255,2.2));r=s(0);G2=s(1);b=s(2)}}
      else if(ld){r=Math.sqrt(hc.r);G2=Math.sqrt(hc.g);b=Math.sqrt(hc.b);ro=.25}else if(a.co){r=a.co.getX(i);G2=a.co.getY(i);b=a.co.getZ(i);if(a.mr){me=a.mr.getX(i);ro=a.mr.getY(i)}if(k==='paint'){cd=me>.5?1:0;me=0}}
      C[j*4]=B(r);C[j*4+1]=B(G2);C[j*4+2]=B(b);R2[j*4]=B(me);R2[j*4+1]=B(ro);R2[j*4+2]=B(ao);A[j*4]=cl;A[j*4+1]=cd}
    if(g.index)for(let i=0;i<g.index.count;i++)X[x++]=g.index.getX(i)+o;else for(let i=0;i<c;i++)X[x++]=o+i;o+=c}
  const G2=new THREE.BufferGeometry();G2.setAttribute('position',new THREE.BufferAttribute(P2,3));G2.setAttribute('normal',new THREE.BufferAttribute(N,4,true));G2.setAttribute('uv',new THREE.BufferAttribute(U,2));G2.setAttribute('co',new THREE.BufferAttribute(C,4,true));G2.setAttribute('mr',new THREE.BufferAttribute(R2,4,true));G2.setAttribute('cl',new THREE.BufferAttribute(A,4));G2.setIndex(new THREE.BufferAttribute(X,1));return G2};
ONE.mat=()=>ONE.m||(ONE.m=(()=>{const m=VM.trimMat(),base=m.onBeforeCompile;m.onBeforeCompile=s=>{base(s);s.vertexShader='attribute vec4 ls;varying float vP,vE;\n'+s.vertexShader.replace('attribute float ao;varying float vA;','varying float vA;').replace('attribute vec2 mr;','attribute vec4 mr;').replace('attribute float cl;','attribute vec4 cl;').replace('vA=ao;','vA=mr.z;').replace('vC=co;vM=mr;','vC=co;vM=mr.xy;').replace('vK=cl;',"vK=cl.x;{float c=cl.y;vP=c==1.?1.:0.;vE=c==2.?ls.x:c==3.?ls.y:c==4.?ls.z:c==5.?ls.w:0.;}");
  s.fragmentShader='varying float vP,vE;\n'+s.fragmentShader.replace('#include <color_fragment>','if(vP>.5)diffuseColor.rgb=vColor;').replace('roughnessFactor=clamp(vM.y,.035,1.);','roughnessFactor=clamp(vM.y,.035,1.);if(vP>.5){metalnessFactor=.25;roughnessFactor=.27;}').replace('totalEmissiveRadiance=alb*uE*','totalEmissiveRadiance=alb*vE+alb*uE*')};m.customProgramCacheKey=()=>'vone';m.envMapIntensity=1.45;return m})());
ONE.ready=()=>{for(const v of[...traffic,...parked])if(v.m.vin&&!(v.id in ONE.g))ONE.g[v.id]=ONE.build(v);
  const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),t=tex(cv(64,64,c=>{const d=c.createImageData(64,64);for(let j=0;j<64;j++)for(let i=0;i<64;i++){const x=Math.abs(i-31.5)/32,y=Math.abs(j-31.5)/32,a=sstep(1,.45,x)*sstep(1,.6,y);d.data[(j*64+i)*4+3]=a*255}c.putImageData(d,0,0)}),false,false);ONE.sh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:0,map:t,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),96);ONE.sh.renderOrder=2.4;ONE.sh.frustumCulled=false;ONE.sh.count=0;FX.blend(ONE.sh.material);sc.add(ONE.sh);W.small.push(ONE.sh)};
ONE.begin=()=>{for(const b of ONE.b.values())b.n=0;ONE.k=0};
const _om=new THREE.Matrix4(),_oq=new THREE.Quaternion(),_ov=V3(),_os=V3(),_oe=new THREE.Euler();
// true when the vehicle was added as a single mesh
ONE.put=v=>{const g=ONE.g[v.id];if(!g)return false;let b=ONE.b.get(v.id);if(!b||b.n===b.cap){const cap=b?b.cap*2:8,im=new THREE.InstancedMesh(g,ONE.mat(),cap);im.frustumCulled=false;im.receiveShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);const ls=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);ls.setUsage(THREE.DynamicDrawUsage);if(b){im.instanceMatrix.array.set(b.im.instanceMatrix.array);im.instanceColor.array.set(b.im.instanceColor.array);ls.array.set(b.ls.array);sc.remove(b.im);b.im.dispose()}g.setAttribute('ls',ls);sc.add(im);im.matrixAutoUpdate=im.matrixWorldAutoUpdate=false;b={im,cap,n:b?b.n:0,ls};ONE.b.set(v.id,b)}
  const n=b.n++,o=v.m.bike?v.lean:v.root;o.matrixWorld.toArray(b.im.instanceMatrix.array,n*16);const c=PAINTC[v.ci];c.toArray(b.im.instanceColor.array,n*3);const M=v.M,pt=v.parts,a=b.ls.array,k=n*4;a[k]=v.dead?0:1.1;a[k+1]=pt.tail.material===M.brake?6:1.1;a[k+2]=pt.iL&&pt.iL.material===M.indOn?4.5:.05;a[k+3]=pt.iR&&pt.iR.material===M.indOn?4.5:.05;return true};
ONE.shade=v=>{if(ONE.k>=96)return;const m=v.m;_oe.set(-v.pitch,v.yaw,v.roll||0,'YXZ');_om.compose(_ov.set(v.x,v.y+.06,v.z),_oq.setFromEuler(_oe),_os.set(m.bike?.85:m.W*1.25,1,m.L*1.16));_om.toArray(ONE.sh.instanceMatrix.array,16*ONE.k++)};
ONE.end=()=>{for(const b of ONE.b.values()){b.im.count=b.n;b.im.visible=b.n>0;if(b.n){b.im.instanceMatrix.needsUpdate=b.im.instanceColor.needsUpdate=b.ls.needsUpdate=true}}ONE.sh.count=ONE.k;ONE.sh.visible=ONE.k>0;ONE.sh.instanceMatrix.needsUpdate=true};

/* ---------- street furniture in blocks, so only what is in view gets drawn ---------- */
W.cells=(im,size,far,small)=>{const M=new THREE.Matrix4(),C=new Map(),n=im.count,out=[];for(let i=0;i<n;i++){im.getMatrixAt(i,M);const e=M.elements,k=Math.floor(e[12]/size)+'/'+Math.floor(e[14]/size);C.has(k)?C.get(k).push(i):C.set(k,[i])}
  for(const L of C.values()){const q=new THREE.InstancedMesh(im.geometry,im.material,L.length);L.forEach((i,k)=>{im.getMatrixAt(i,M);q.setMatrixAt(k,M);if(im.instanceColor){const c=new THREE.Color();im.getColorAt(i,c);q.setColorAt(k,c)}});q.castShadow=im.castShadow;q.receiveShadow=im.receiveShadow;q.renderOrder=im.renderOrder;q.computeBoundingSphere();sc.add(q);out.push(q);W.chunks.push({o:q,x:q.boundingSphere.center.x,z:q.boundingSphere.center.z,far:far*(TOUCH?.7:1)+q.boundingSphere.radius});if(small)W.small.push(q)}
  sc.remove(im);im.dispose();return out};

W.cull=()=>{for(const o of sc.children.slice())if(o.userData.cut)W.cells(o,...o.userData.cut);W.join()};
// neighbouring pieces of pavement, wall and roof with one material become one mesh
W.join=()=>{const G2=new Map();for(const c of W.chunks){const o=c.o;if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||o.parent!==sc||Array.isArray(o.material)||c.near||o.userData.k)continue;const a=o.geometry.attributes,n=a.position.count;if(n>2600)continue;const k=[o.material.uuid,Object.keys(a).sort().map(q=>q+a[q].itemSize+a[q].array.constructor.name+a[q].normalized).join(),o.castShadow,o.receiveShadow,o.renderOrder,(W.roads||[]).includes(o),W.small.includes(o),Math.round(c.far/60),Math.floor(c.x/(c.far>=600?420:150)),Math.floor(c.z/(c.far>=600?420:150))].join('/');G2.has(k)?G2.get(k).push(c):G2.set(k,[c])}
  let cut=0;for(const L of G2.values()){if(L.length<2)continue;const A=L[0].o.geometry.attributes,g=new THREE.BufferGeometry();let n=0,t=0;for(const c of L){const q=c.o.geometry;n+=q.attributes.position.count;t+=q.index?q.index.count:q.attributes.position.count}
    for(const k in A){const S=A[k].itemSize,X=new A[k].array.constructor(n*S);let o=0;for(const c of L){const src=c.o.geometry.attributes[k];let b=src;if(k==='position'||k==='normal'){c.o.updateMatrixWorld(true);b=src.clone();k==='position'?b.applyMatrix4(c.o.matrixWorld):b.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(c.o.matrixWorld))}X.set(b.array,o);o+=b.array.length}g.setAttribute(k,new THREE.BufferAttribute(X,S,A[k].normalized))}
    const ix=n>65535?new Uint32Array(t):new Uint16Array(t);let o=0,v=0;for(const c of L){const q=c.o.geometry,m=q.attributes.position.count;if(q.index)for(let i=0;i<q.index.count;i++)ix[o++]=q.index.getX(i)+v;else for(let i=0;i<m;i++)ix[o++]=i+v;v+=m}g.setIndex(new THREE.BufferAttribute(ix,1));g.computeBoundingSphere();
    const r=L[0].o,m=new THREE.Mesh(g,r.material);m.castShadow=r.castShadow;m.receiveShadow=r.receiveShadow;m.renderOrder=r.renderOrder;m.onBeforeRender=r.onBeforeRender;sc.add(m);for(const q of[W.small,W.roads||[]])if(q.includes(r)){for(const c of L)q.splice(q.indexOf(c.o),1);q.push(m)}for(const c of L){sc.remove(c.o);c.o.geometry.dispose();c.gone=1}const C=g.boundingSphere.center;W.chunks.push({o:m,x:C.x,z:C.z,far:Math.max(...L.map(c=>c.far+Math.hypot(c.x-C.x,c.z-C.z)))});cut+=L.length-1}
  W.chunks=W.chunks.filter(c=>!c.gone);W.joined=cut};
// kerb stones: only the top and the street side can ever be seen
W.skin=(g,R)=>{const p=g.attributes.position,ix=g.index?g.index.array:Array.from({length:p.count},(_,i)=>i),o=[],a=V3(),b=V3(),c=V3(),n=V3(),m=V3();for(let i=0;i<ix.length;i+=3){a.fromBufferAttribute(p,ix[i]);b.fromBufferAttribute(p,ix[i+1]);c.fromBufferAttribute(p,ix[i+2]);n.subVectors(b,a).cross(m.subVectors(c,a)).normalize();m.copy(a).add(b).add(c).divideScalar(3);const f=Math.abs(m.x)>Math.abs(m.z)?n.x*Math.sign(m.x):n.z*Math.sign(m.z);if(n.y>.5||f>.5)o.push(ix[i],ix[i+1],ix[i+2])}g.setIndex(o);return g};

/* ---------- shadows that do not crawl ---------- */
// The sun creeps round in quarter-degree steps and the shadow map moves by whole texels, so edges stay put while driving.
const SHD={d:V3(),x:V3(),y:V3()};
SHD.aim=(me,L)=>{if(SHD.d.lengthSq()<.5||SHD.d.dot(W.light)<.99999){SHD.d.copy(W.light);SHD.x.set(0,1,0).cross(SHD.d).normalize();SHD.y.copy(SHD.d).cross(SHD.x)}const c=L.sun.shadow.camera,tx=(c.right-c.left)/L.sun.shadow.mapSize.x,t=L.sun.target.position.set(me.x,me.y,me.z),a=t.dot(SHD.x),b=t.dot(SHD.y);t.addScaledVector(SHD.x,Math.round(a/tx)*tx-a).addScaledVector(SHD.y,Math.round(b/tx)*tx-b);L.sun.position.copy(t).addScaledVector(SHD.d,120)};

/* ---------- light of the day, prepared while loading ---------- */
// What paint and snow reflect is worked out for a few times of day, then the two nearest are faded into one picture: no stall and no jump.
const DAY={n:12,no:TOUCH?5:6,m:[],c:[],at:-1,ov:-1};
DAY.make=()=>{const z=TOUCH?128:256,cu=new THREE.WebGLCubeRenderTarget(z,{type:THREE.HalfFloatType}),cc=new THREE.CubeCamera(.1,20,cu);setEnv(sc,ren);W.es.add(cc);
  for(const[M,n,o]of[[DAY.m,DAY.n,0],[DAY.c,DAY.no,1]]){HDRI.solo=o;for(let i=0;i<n;i++){setSky(i/n,sc,ren,L);W.envU();if(z===256)M.push(W.pm.fromScene(W.es,0,.1,20));else{cc.update(ren,W.es);M.push(W.pm.fromCubemap(cu.texture))}}}HDRI.solo=null;
  cu.dispose();W.env.dispose();const a=DAY.m[0],t=DAY.rt=W.env=new THREE.WebGLRenderTarget(a.width,a.height,{magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter,generateMipmaps:false,type:THREE.HalfFloatType,format:THREE.RGBAFormat,colorSpace:THREE.LinearSRGBColorSpace,depthBuffer:false});t.texture.mapping=THREE.CubeUVReflectionMapping;
  DAY.mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{a:{value:null},b:{value:null},c:{value:null},d:{value:null},k:{value:0},l:{value:0},o:{value:0},g:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D a,b,c,d;uniform float k,l,o,g;void main(){vec4 q=vec4(0.);if(o<.999)q+=mix(texture2D(a,u),texture2D(b,u),k)*(1.-o);if(o>.001)q+=mix(texture2D(c,u),texture2D(d,u),l)*o;gl_FragColor=q*g;}'});
  DAY.qs=new THREE.Scene();const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),DAY.mat);q.frustumCulled=false;DAY.qs.add(q);DAY.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);setT();DAY.pick()};
DAY.pick=()=>{if(SR.on||!DAY.rt)return;if(sc.environment!==DAY.rt.texture)sc.environment=DAY.rt.texture;const x=(save.ph%1+1)%1*DAY.n,i=Math.floor(x),ov=HDRI.w.value.z,gl=1-.5*(W.gloom||0),y=(save.ph%1+1)%1*DAY.no,j=Math.floor(y);if(Math.abs(x-DAY.at)<.004&&Math.abs(ov+gl-DAY.ov)<.012)return;DAY.at=x;DAY.ov=ov+gl;const u=DAY.mat.uniforms,sh=ren.shadowMap.needsUpdate;u.a.value=DAY.m[i%DAY.n].texture;u.b.value=DAY.m[(i+1)%DAY.n].texture;u.k.value=x-i;u.c.value=DAY.c[j%DAY.no].texture;u.d.value=DAY.c[(j+1)%DAY.no].texture;u.l.value=y-j;u.o.value=ov;u.g.value=gl;ren.shadowMap.needsUpdate=false;ren.setRenderTarget(DAY.rt);ren.render(DAY.qs,DAY.cam);ren.setRenderTarget(null);ren.shadowMap.needsUpdate=sh};

/* ---------- pace: finds the screen's refresh rate and holds it ---------- */
// Sharpness comes first: the picture never drops below a clean size. When steps down bring no speed they are taken back.
const PACE={w:[],t:0,hz:60,i:0,s:1,cut:0,bad:0,fps:0,good:0,hold:25,trial:0,F:[],cap:0,dens:1,view:1};
const HZ=[60,72,75,80,90,100,120,144,165,240];
// size of the picture, and how much of the far scenery is given up
PACE.L=TOUCH?[[1,0],[.92,1],[.84,1],[.84,2],[.76,3]]:[[1,0],[.92,1],[.86,2],[.8,3]];
PACE.seen=dt=>{const h=1/dt;let b=60;for(const q of HZ)if(Math.abs(q-h)<Math.abs(b-h))b=q;if(b>PACE.hz&&Math.abs(b-h)<b*.06)PACE.hz=b};
PACE.probe=()=>{let a=0,n=0;const L=[],f=t=>{if(a)L.push(t-a);a=t;if(++n<40)requestAnimationFrame(f);else{L.sort((x,y)=>x-y);PACE.seen(L[L.length>>1]/1000)}};requestAnimationFrame(f)};
// Whole refreshes only: the clock behind the animation never wobbles, so movement is even.
PACE.dt=raw=>{const n=Math.round(raw*PACE.hz),d=n/PACE.hz;return Math.max(.001,Math.min(.05,n>0&&Math.abs(raw-d)<.0025?d:raw))};
PACE.set=i=>{i=Math.max(0,Math.min(PACE.L.length-1,i));const[s,cut]=PACE.L[i];PACE.i=i;PACE.s=s;PACE.size();if(PACE.cut!==cut){PACE.cut=cut;PACE.trim(cut)}save.pace={v:3,i}};
// showroom and photos are always drawn at full size
PACE.size=()=>{const s=garage||photo.on?1:PACE.s;if(FX.scale!==s){FX.scale=s;FX.size()}};
PACE.reset=i=>{Object.assign(PACE,{bad:0,good:0,hold:25,trial:0,F:[],cap:0,cut:0,dens:1,view:1,i:0,s:1,t:0});PACE.w.length=0;FX.bloom=true;FX.scale=1;W.grass.forEach(g=>g.visible=true);if(i)PACE.set(i)};
PACE.trim=c=>{const L2=L.sun.shadow,sm=c>=3?Math.min(768,FX.sh||1024):FX.sh||1024,ex=c>=3?26:FX.ex||34;if(L2.mapSize.x!==sm){L2.mapSize.set(sm,sm);if(L2.map){L2.map.dispose();L2.map=null}Object.assign(L2.camera,{left:-ex,right:ex,top:ex,bottom:-ex});L2.camera.updateProjectionMatrix()}W.grass.forEach(g=>g.visible=c<3);PACE.dens=c>=3?.6:c>=2?.75:c>=1?.9:1;PACE.view=c>=3?.65:c>=2?.78:c>=1?.9:1;FX.level=Math.min(FX.lv0,c>2?0:c>1?1:9);STREAM.scale=(FX.st||.8)*PACE.view};
PACE.tick=raw=>{if(raw>.6){PACE.w.length=PACE.t=0;return}PACE.w.push(raw);PACE.t+=raw;const N=PACE.w.length;if(N<48&&(PACE.t<1.5||N<8))return;
  // the two longest pictures of a round are left out: one hiccup says nothing about the pace
  const a=PACE.w.slice().sort((x,y)=>x-y),q=a.slice(0,-2),mean=q.reduce((p,q)=>p+q,0)/q.length,T=PACE.t,I=PACE.i,end=PACE.L.length-1;PACE.w.length=PACE.t=0;const f=fpsNow=PACE.fps=1/mean;PACE.seen(a[Math.min(6,a.length>>2)]);if(save.set.gfx!=='auto'&&save.set.gfx!=='smooth')return;
  // full refresh rate at full quality, or at least 80 pictures a second with something given up
  if(PACE.cap&&f>PACE.cap*1.12)PACE.cap=f;const top=Math.min(PACE.hz,120,PACE.cap||1e3),need=(I?Math.min(top,86):top)*.93;PACE.F[I]=f;
  if(f<need){PACE.good=0;if(++PACE.bad<2)return;PACE.bad=0;
    if(PACE.trial){PACE.trial=0;PACE.hold=Math.min(900,PACE.hold*3);PACE.set(I+1)}
    else if(I<end)PACE.set(I+1);
    else{let b=end;while(b>0&&PACE.F[b-1]>f*.93)b--;PACE.cap=f;PACE.hold=90;if(b!==end)PACE.set(b)}}
  else{PACE.bad=0;PACE.good+=T;if(PACE.trial&&PACE.good>4)PACE.trial=0;if(I&&PACE.good>PACE.hold){PACE.good=0;PACE.trial=1;PACE.set(I-1)}}};

// Scenery never moves, so its matrices are worked out once
W.freeze=()=>{const still=o=>{o.updateMatrixWorld(true);o.traverse(q=>{q.matrixAutoUpdate=false;q.matrixWorldAutoUpdate=false})};for(const c of W.chunks)still(c.o);for(const o of sc.children)if(o.isInstancedMesh)still(o);for(const e of STREAM.t.values())[e.g,...e.tr].forEach(o=>o&&still(o));W.still=still;
  // a scene that updates its own matrix forces all its children to do the same
  sc.updateMatrixWorld(true);sc.matrixAutoUpdate=false;sc.matrixWorldNeedsUpdate=false;
  // see-through double-sided surfaces are drawn once, not back and front with two programs
  sc.traverse(o=>{if(o.material)for(const m of[].concat(o.material))if(m.transparent&&m.side===THREE.DoubleSide)m.forceSinglePass=true})};
// Every kind of vehicle and lamp is drawn once while loading, so nothing is prepared in the middle of a drive
PACE.warm=()=>{const sz=FX.scale;FX.scale=.1;FX.size();const o=[],c=cam.position.clone(),q=cam.quaternion.clone(),L2=[...traffic,...parked],seen=new Set(),back=[];for(const v of L2)if(!seen.has(v.id)){seen.add(v.id);o.push(v)}
  const hid=[];sc.traverse(m=>{if((m.isMesh||m.isPoints)&&m.frustumCulled){hid.push(m);m.frustumCulled=false}});const vis=W.chunks.map(k=>k.o.visible);W.chunks.forEach(k=>k.o.visible=true);
  for(const far of[0,1]){for(const v of o)back.push([v,v.x,v.z]);cam.position.set(P.veh.x,P.veh.y+2,P.veh.z-6);cam.lookAt(P.veh.x,P.veh.y+1,P.veh.z+10);o.forEach((v,i)=>{v.x=P.veh.x+(far?60:12)*Math.sin(i);v.z=P.veh.z+(far?60:12)*Math.cos(i);v.y=P.veh.y;v.root.visible=true;poseVehicle(v)});G.draw();for(const[v,x,z]of back.splice(0)){v.x=x;v.z=z;v.y=ground(x,z);poseVehicle(v)}}
  hid.forEach(m=>m.frustumCulled=true);W.chunks.forEach((k,i)=>k.o.visible=vis[i]);cam.position.copy(c);cam.quaternion.copy(q);FX.scale=sz;FX.size();G.draw()};
