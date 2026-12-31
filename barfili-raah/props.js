// Houses, street furniture, power lines and clutter. Props are photographed models from Poly Haven (CC0) sharing one texture set.
const PR={g:{}};
PR.load=async()=>{PR.M=await AS.pack('props.bin')};
PR.mat=snow=>PR['m'+snow]||(PR['m'+snow]=(()=>{const o={srgb:false,flip:false},r=AS.image('prr.webp',o),m=new THREE.MeshStandardMaterial({map:AS.image('prd.webp',{flip:false}),normalMap:AS.image('prn.webp',o),aoMap:r,roughnessMap:r,metalnessMap:r,roughness:1,metalness:1,envMapIntensity:1});m.normalScale.set(1,-1);
  return PBR.solid(m,'prop'+snow,s=>{s.uniforms.cover=W.cover;s.vertexShader='varying vec3 vUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vUp=normal;
  #ifdef USE_INSTANCING
  vUp=mat3(instanceMatrix)*vUp;
  #endif`);s.fragmentShader='varying vec3 vUp;uniform float cover;\n'+s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
  {float q=max(${snow.toFixed(2)},cover*.9);float k=q*smoothstep(1.02-q*.75,1.2-q*.75,normalize(vUp).y+.12*sin(dot(vUp,vec3(9.,3.,7.))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.92),k);metalnessFactor*=1.-k;roughnessFactor=mix(roughnessFactor,.9,k);}`)})})());
PR.geo=(k,l)=>{const q=k+l;return PR.g[q]||(PR.g[q]=(()=>{const g=AS.geo(PR.M,PR.M[k]['l'+l]);for(const a of['co','mr','cl'])g.deleteAttribute(a);g.userData.k=k;return g})())};
// L: [x, y, z, yaw, scale]. The few props close by are drawn in full, the rest as light copies; the split is redone as you move.
PR.sets=[];PR.thin=[];
PR.put=(sc,k,L,o={})=>{if(!L.length)return;const D=new THREE.Object3D(),mt=PR.mat(o.snow||0),n=L.length,M=new Float32Array(n*16),cap=Math.min(n,TOUCH?24:48),mk=(l,c)=>{const im=new THREE.InstancedMesh(PR.geo(k,l),mt,c);im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.frustumCulled=false;im.castShadow=l===1&&!o.flat;im.receiveShadow=true;im.count=0;sc.add(im);W.small.push(im);return im};
  L.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,q[3]||0,0);D.scale.setScalar(q[4]||1);D.updateMatrix();D.matrix.toArray(M,i*16)});W.copies+=n;const b=mk(2,n);if(!k.startsWith('pole'))PR.thin.push(b);PR.sets.push({M,n,cap,a:mk(1,cap),b,near:(o.near||34)*(TOUCH?.6:1),far:(o.far||300)*(TOUCH?.6:1)})};
PR.update=(x,z,on)=>{for(const s of PR.sets){let a=0,b=0;if(on)for(let i=0;i<s.n;i++){const o=i*16,dx=s.M[o+12]-x,dz=s.M[o+14]-z,d=dx*dx+dz*dz;if(d>s.far*s.far)continue;if(d<s.near*s.near&&a<s.cap)s.a.instanceMatrix.array.set(s.M.subarray(o,o+16),16*a++);else s.b.instanceMatrix.array.set(s.M.subarray(o,o+16),16*b++)}s.a.count=a;s.b.count=b;s.a.visible=a>0;s.b.visible=b>0;s.a.instanceMatrix.needsUpdate=s.b.instanceMatrix.needsUpdate=true}};

/* ---------- houses ---------- */
const HB=new Map();
const hbuf=(x,z)=>{const k=Math.floor(x/260)+'/'+Math.floor(z/260);if(!HB.has(k))HB.set(k,new Builder());return HB.get(k)};
function house(_b,x,z,ry,o={}){const b=hbuf(x,z),r=localRnd(Math.round(x*13+z*7)&65535),R=(a,c)=>a+(c-a)*r(),pick=a=>a[r()*a.length|0],y=ground(x,z)-.4,w=o.w||8,d=o.d||9.5,h=(o.h||3.4)*(o.w?1:R(1,1.12)),c=Math.cos(ry),s=Math.sin(ry),T=new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(1,1,1));
  const B=(k,col,px,py,pz,sx,sy,sz,rz=0,rx=0)=>{const m=new THREE.Matrix4().compose(V3(px,py,pz),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,0,rz)),V3(sx,sy,sz));b.addM(k,Builder.unit,col,m.premultiply(T))},P=(px,py,pz)=>V3(px,py,pz).applyMatrix4(T).toArray();
  const wood=r()<.3&&!o.c,wall=o.c?0xf0dcc0:wood?0xb98a5c:pick([0xf4e6cc,0xe9d3b4,0xd6e0e2,0xf0c9a2,0xcfdcc4,0xe8b7a4,0xffffff]),WK=wood?'ht':'hw',TM=pick([0x6e4a30,0x8a5f3c,0x4e3626]),PA=pick([0x2f5d50,0x7c2f28,0x2e4a6b,0x8a6a34,0x5b6b73]),FR=0xf2ede2,b0=.6,ty=h+b0;
  B('hs',0xffffff,0,.3,0,w+.34,1,d+.34);B(WK,wall,0,h/2+b0,0,w,h,d);
  for(const e of[1,-1])for(const f of[1,-1])B('ht',TM,e*(w/2-.02),h/2+b0,f*(d/2-.02),.24,h,.24);for(const e of[1,-1]){B('ht',TM,0,ty-.1,e*(d/2+.02),w+.2,.22,.14);B('ht',TM,e*(w/2+.02),ty-.1,0,.14,.22,d+.2)}
  const rh=w*.44,a=Math.atan2(rh,w/2),L=Math.hypot(rh,w/2)+.75,ov=.8;
  for(const e of[1,-1]){const q=e*(d/2);e>0?b.tri('ht',P(-w/2,ty,q),P(w/2,ty,q),P(0,ty+rh,q),0xb98a5c):b.tri('ht',P(w/2,ty,q),P(-w/2,ty,q),P(0,ty+rh,q),0xb98a5c);
    const cx=e*(w/4+.17),cy=ty+rh/2-.13;B('hr',o.dry?0xff9a74:0xffffff,cx,cy,0,L,.12,d+ov*2,-e*a);for(const g of[1,-1])B('ht',TM,cx,cy-.03,g*(d/2+ov),L,.26,.07,-e*a);for(let i=0;i<=Math.round(d/1.1);i++)B('ht',TM,e*(w/2+.32),ty-.2,-d/2-ov+.2+i*1.1,.7,.1,.09,-e*a);
    // gutter and downpipe
    B('hm',0x7d858b,e*(w/2+.62),ty-.36,0,.12,.1,d+ov*2);B('hm',0x7d858b,e*(w/2+.1),ty/2+.1,d/2-.4,.08,ty-.6,.08);
    if(!o.dry){for(let i=0;i<4;i++){const t=(i+.5)/4-.5,th=.2+.16*r();B('sn',0xffffff,cx+e*.04-Math.sin(a)*0,cy+.08+th/2,t*(d+ov*2)*.985,L-.12*r(),th,(d+ov*2)/4+.02,-e*a)}B('sn',0xffffff,0,ty+rh+.24,0,.7,.22,d+ov*2-.1);for(let i=0;i<d*1.6;i++)if(r()<.7)b.addM('hi',PR.ice||(PR.ice=new THREE.ConeGeometry(.035,1,5).rotateX(Math.PI).translate(0,-.5,0)),0xffffff,new THREE.Matrix4().compose(V3(e*(w/2+.66),ty-.4,-d/2-ov+.2+i*.62),new THREE.Quaternion(),V3(1,.12+r()*.42,1)).premultiply(T))}}
  // windows: recessed glass, frame, bars, sill and shutters
  const win=(px,py,pz,yaw,ww,hh,sh)=>{const q=(lx,ly,lz)=>yaw===0?[px+lx,py+ly,pz+lz]:yaw===1?[px+lz,py+ly,pz-lx]:yaw===2?[px-lx,py+ly,pz-lz]:[px-lz,py+ly,pz+lx],E=(k,col,lx,ly,lz,sx,sy,sz)=>{const p=q(lx,ly,lz);B(k,col,p[0],p[1],p[2],yaw%2?sz:sx,sy,yaw%2?sx:sz)};E('win',0xffffff,0,0,.012,ww,hh,.05);for(const e of[1,-1]){E('hp',FR,e*(ww/2+.04),0,.04,.1,hh+.18,.13);E('hp',FR,0,e*(hh/2+.04),.04,ww+.18,.1,.13)}E('hp',FR,0,0,.04,.05,hh,.07);E('hp',FR,0,hh*.18,.04,ww,.045,.07);E('hs',0xffffff,0,-hh/2-.13,.1,ww+.36,.09,.3);if(!o.dry)E('sn',0xffffff,0,-hh/2-.06,.12,ww+.3,.07,.24);
    if(sh)for(const e of[1,-1]){E('hp',PA,e*(ww/2+.36),0,.06,.52,hh+.1,.06);for(let i=0;i<5;i++)E('hp',PA,e*(ww/2+.36),-hh/2+.16+i*(hh-.2)/4.4,.1,.42,.035,.03)}};
  const wy=b0+h*.53;for(const k of[-.29,.29]){win(k*w,wy,d/2,0,1.15,1.25,1);win(k*w,wy,-d/2,2,1.15,1.25,1)}const nw=Math.max(2,Math.round(d/4));for(let i=0;i<nw;i++){const t=((i+.5)/nw-.5)*d*.92;win(w/2,wy,t,1,1.1,1.25,w>7.5);win(-w/2,wy,t,3,1.1,1.25,w>7.5)}for(const e of[0,2])win(0,ty+rh*.36,(e?-1:1)*d/2,e,.8,.85,0);
  // door under a small porch
  const dz=d/2;B('ht',0x7a4a2c,0,b0+1.08,dz+.05,1.02,2.15,.09);for(const e of[1,-1]){B('hp',FR,e*.58,b0+1.1,dz+.08,.13,2.3,.15);for(const g of[.55,1.45])B('ht',0x55321d,0,b0+g+.05,dz+.1,.78,.62,.03)}B('hp',FR,0,b0+2.27,dz+.08,1.29,.14,.15);B('hm',0xc9a14a,.4,b0+1.02,dz+.13,.05,.05,.09);
  if(!o.sign){B('hs',0xffffff,0,.42,dz+.85,2.5,.36,1.7);B('hs',0xffffff,0,.2,dz+1.95,2,.3,.6);for(const e of[1,-1]){B('ht',TM,e*1.1,b0+1.25,dz+1.5,.14,2.6,.14);B('ht',TM,e*1.1,b0+.85,dz+.8,.07,.08,1.4);for(let i=0;i<5;i++)B('ht',TM,e*1.1,b0+.42,dz+.25+i*.28,.045,.85,.045)}B('hr',o.dry?0xff9a74:0xffffff,0,b0+2.68,dz+.85,2.9,.1,2.05,0,.2);if(!o.dry)B('sn',0xffffff,0,b0+2.83,dz+.85,2.85,.2,2,0,.2)}
  const chx=w*.24,chz=-d*.2;B('hk',0xffffff,chx,ty+rh*.86,chz,.85,2.3,.85);B('hs',0xffffff,chx,ty+rh*.86+1.18,chz,1.05,.14,1.05);if(!o.dry)B('sn',0xffffff,chx,ty+rh*.86+1.31,chz,1,.16,1);W.chim.push([x+chx*c+chz*s,y+ty+rh*.86+1.4,z-chx*s+chz*c]);
  // firewood by the side wall
  if(r()<.55){const e=r()<.5?1:-1,z0=-d*.18;for(let j=0;j<5;j++)for(let i=0;i<9-j%2;i++)b.addM('ht',PR.log||(PR.log=new THREE.CylinderGeometry(.1,.1,.62,7).rotateZ(Math.PI/2)),0xc79a6b,new THREE.Matrix4().makeTranslation(e*(w/2+.5),b0-.18+j*.18,z0-.8+i*.2+(j%2)*.1).premultiply(T));if(!o.dry)B('sn',0xffffff,e*(w/2+.5),b0+.78,z0+.02,.66,.12,1.85)}
  W.homes.push([x,z,ry,w,d,!!o.dry,r()]);addBox(x,z,w/2,d/2,ry)}
W.homes=[];W.chim=[];
function buildHouses(sc){const V=()=>new THREE.MeshStandardMaterial({vertexColors:true,envMapIntensity:.8}),M={hw:PBR.world(V(),'pp',2.6,{nk:1.1}),ht:PBR.world(V(),'wd',1.7,{gain:1.5}),hr:PBR.world(V(),'rf',2.6,{gain:2.1}),hs:PBR.world(V(),'cb',1.8,{gain:1.5,snow:.4}),hk:PBR.world(V(),'cb',1.1,{gain:1.2}),sn:PBR.world(V(),'sn',2.4,{gain:1.6}),hp:PBR.triplanar(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),PBR.plank,.9,.35,'1.'),hm:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.7}),hi:new THREE.MeshStandardMaterial({color:0xdff0ff,roughness:.08,transparent:true,opacity:.62,envMapIntensity:1.8}),win:W.winMat};
  for(const b of HB.values())for(const k in b.m){const g=b.geo(k,30);g.computeBoundingSphere();const m=new THREE.Mesh(g,M[k]);m.castShadow=k!=='hi'&&k!=='win';m.receiveShadow=true;sc.add(m);const s=g.boundingSphere;W.chunks.push({o:m,x:s.center.x,z:s.center.z,far:(k==='hi'||k==='hm'?160:k==='hp'?420:1100)+s.radius})}HB.clear()}

/* ---------- streets ---------- */
function buildProps(sc){const r=localRnd(4711),R=(a,b)=>a+(b-a)*r(),L={},add=(k,x,z,yaw=0,s=1,dy=0,rad=0)=>{(L[k]||(L[k]=[])).push([x,ground(x,z)+dy,z,yaw,s]);if(rad)addCirc(x,z,rad)};
  const wires=[],P2=[];// power lines: poles at even spacing with three sagging wires between them
  const line=(pts,closed)=>{let last=null;for(const[x,z,ya,k]of pts){add(k||'pole',x,z,ya,1,-.05,.22);const y=ground(x,z),c=Math.cos(ya),s=Math.sin(ya),A=[-.68,0,.68].map(o=>[x+c*o,y+7.98,z-s*o]).concat([[x,y+6.05,z]]);if(last&&Math.hypot(last[0][0]-A[0][0],last[0][2]-A[0][2])<62)A.forEach((p,i)=>wires.push([last[i],p]));last=A}};
  // country roads
  ROADS.forEach((rd,i)=>{if(rd.kind===2)return;const n=rd.p.length;let acc=0;const pts=[],side=i%2?1:-1;for(let k=1;k<n;k++){acc+=Math.hypot(rd.p[k][0]-rd.p[k-1][0],rd.p[k][1]-rd.p[k-1][1]);if(acc<38)continue;const q=along(rd.p,k,side*(rd.w/2+5.2)),[x,z]=q;if(townAt(x,z,4)||sample(DG,x,z)<rd.w/2+2.6||hit(x,z,1.2)||W.tunnels.some(t=>t.P===rd.p&&k>=t.i0-2&&k<=t.i1+2)||BR.some(t=>t.P===rd.p&&k>=t.i0-2&&k<=t.i1+2)||LAKES.some(l=>Math.hypot(x-l.x,z-l.z)<l.r+4)||W.noTree.some(t=>Math.hypot(t[0]-x,t[1]-z)<Math.min(t[2],20))||Math.abs(baseH(x,z)-baseH(rd.p[k][0],rd.p[k][1]))>5){if(pts.length>2)line(pts);pts.length=0;acc=0;continue}pts.push([x,z,q[3]+Math.PI/2*0+Math.PI/2,(pts.length%4)?'pole2':'pole']);acc=0}if(pts.length>2)line(pts)});
  // town streets
  TOWNS.forEach((T,q)=>{const near=s=>Math.abs(((s%T.step)+T.step)%T.step-T.step/2),ok=(x,z,rr)=>!hit(x,z,rr)&&Math.abs(x-T.x)<T.lim&&Math.abs(z-T.z)<T.lim;
    for(let i=-T.n;i<=T.n;i++)for(const v of[0,1])for(const e of[1,-1]){const at=(s,o)=>v?[T.x+i*T.step+e*o,T.z+s]:[T.x+s,T.z+i*T.step+e*o],face=v?(e>0?-Math.PI/2:Math.PI/2):(e>0?Math.PI:0);
      if(e>0&&(i+v)%2===0){const pts=[];for(let s=-T.lim+20;s<T.lim-16;s+=30){const a=at(s,7.62);if(near(s)>T.step/2-9||!ok(a[0],a[1],.4)){continue}pts.push([a[0],a[1],v?0:Math.PI/2,(pts.length%3)?'pole2':'pole'])}line(pts)}
      for(let s=-T.lim+9;s<T.lim-9;s+=R(5.2,8.6)){if(near(s)>T.step/2-13.5)continue;const f=at(s,9.62),k=at(s,7.72),u=r();if(!ok(f[0],f[1],.32))continue;const j=(d,o=9.62)=>at(s+d,o),yw=face;
        if(u<.13)add('bench',f[0],f[1],yw,1,.1,.45);
        else if(u<.22){add('ub1',f[0],f[1],yw,1,.1,.4)}
        else if(u<.3){add('ub2',f[0],f[1],yw,1,.1,.5)}
        else if(u<.4){const a=j(.75);add(r()<.6?'can':'canr',f[0],f[1],R(0,6),1,.1,.35);if(r()<.6)add('bag',a[0],a[1],R(0,6),1,.1);if(r()<.4){const c=j(1.35);add('bag',c[0],c[1],R(0,6),.85,.1)}}
        else if(u<.5){const a=j(1.3);add('plant',f[0],f[1],yw,1,.1,.5);add('plant',a[0],a[1],yw,1,.1,.5)}
        else if(u<.6){const a=j(.62),c=j(.3,9.3);add('carton',f[0],f[1],R(0,6),1.3,.1);add('carton',a[0],a[1],R(0,6),1.1,.1);add('crate',c[0],c[1],R(0,6),1,.1);if(r()<.5)add('crate',c[0],c[1],R(0,6),1,.36)}
        else if(u<.71){const a=j(.85),c=j(1.6);add('chair',f[0],f[1],yw+R(-.3,.3),1,.1);add('chair',a[0],a[1],yw+R(-.4,.4),1,.1);if(r()<.5)add('chair',c[0],c[1],yw+R(-.4,.4),1,.1)}
        else if(u<.77){const a=j(.5);add('lpg',f[0],f[1],R(0,6),1,.1);add('lpg',a[0],a[1],R(0,6),1,.1);const c=j(1.1);add('tyre',c[0],c[1],yw,1,.1)}
        else if(u<.83&&ok(k[0],k[1],.2))add('hyd',k[0],k[1],yw,1,.1,.22);
        else if(u<.88)add('cart',f[0]+(v?-e*.5:0),f[1]+(v?0:-e*.5),yw,1,.1,.9)}
      for(let s=-T.lim+30;s<T.lim-20;s+=R(34,52)){if(near(s)>T.step/2-14)continue;const a=v?[T.x+i*T.step+e*R(1.2,3.6),T.z+s]:[T.x+s,T.z+i*T.step+e*R(1.2,3.6)];(L.man||(L.man=[])).push([a[0],T.y-.002,a[1],R(0,6),1])}
      for(let s=-T.lim+24;s<T.lim-20;s+=R(60,110)){if(near(s)>T.step/2-17)continue;const a=v?[T.x+i*T.step+e*5.75,T.z+s]:[T.x+s,T.z+i*T.step+e*5.75],yw=v?(e>0?0:Math.PI):(e>0?-Math.PI/2:Math.PI/2);if(parked.some(p=>Math.hypot(p.x-a[0],p.z-a[1])<7)||!ok(a[0],a[1],1)||r()<.45||Math.hypot(a[0]-2.7,a[1]-22)<34)continue;add('ccar',a[0],a[1],yw);addBox(a[0],a[1],.9,2.2,yw)}}});
  // yards round the houses
  for(const[x,z,ry,w,d,dry,k]of W.homes){const c=Math.cos(ry),s=Math.sin(ry),at=(lx,lz)=>[x+c*lx+s*lz,z-s*lx+c*lz],e=k<.5?1:-1,put=(n,lx,lz,yw,sz=1,rad=0)=>{const p=at(lx,lz);if(sample(DG,p[0],p[1])>6.5)add(n,p[0],p[1],ry+yw,sz,0,rad)};
    if(k<.35){put('chair',e*2.2,d/2+1.2,.3);put('chair',e*3,d/2+1.3,-.3)}if(k>.3&&k<.6)put('bench',-e*w*.3,d/2+.55,0,1,.4);if(k>.2&&k<.75){put('lpg',e*(w/2+.4),d/2-1.2,1);put('can',e*(w/2+.45),d/2-2,2)}if(k>.62)put('tyre',-e*(w/2+.3),d/2-1.5,Math.PI/2);if(k>.7)put('crate',e*1.9,d/2+.5,.4);if(k<.18)put('picnic',e*(w/2+3.2),1,.3,1,1);if(k>.45&&k<.55)put('ccar',e*(w/2+2.6),-.5,0,1,1.4)}
  // barriers and stones at look-outs, tea sets on the stalls
  for(const p of W.poi){const y0=ground(p.x,p.z);if(p.k==='tea'){for(let i=0;i<4;i++){const a=i*1.57+.5;const x=p.x+Math.cos(a)*2.2,z=p.z+Math.sin(a)*2.2;if(!hit(x,z,.4)&&sample(DG,x,z)>7)add('chair',x,z,a+Math.PI/2+R(-.5,.5),1,.06)}}}
  for(const k in L)PR.put(sc,k,L[k],{snow:0,far:k.startsWith('pole')?560:k==='ccar'?380:k==='man'?120:210,near:k.startsWith('pole')?42:k==='ccar'||k==='cart'?30:undefined,flat:k==='man'});
  // air conditioners on the walls
  if(W.acs)for(const[k,q]of[['ac',0],['acr',1]])PR.put(sc,k,W.acs.filter((a,i)=>i%3===2?q:!q),{snow:.5,far:120,near:16});
  // rocks scattered by the forest streamer
  W.stone=PR.mat(.55);W.rocks=['rock1','rock2','rock3','bould'].map(k=>{const g=PR.geo(k,2).clone(),b=PR.M[k].b,s=2/Math.max(b[0],b[2]);return g.scale(s,s,s).translate(0,-.18,0)});
  // wires hang in a shallow curve; thin crossed strips keep them visible from every side
  {const cells=new Map();for(const w of wires){const k=Math.floor(w[0][0]/300)+'/'+Math.floor(w[0][2]/300);cells.has(k)?cells.get(k).push(w):cells.set(k,[w])}const m=new THREE.LineBasicMaterial({color:0x14171a,transparent:true,opacity:.85});for(const c of cells.values()){const p=[];for(const[A,B]of c){const n=9,l=Math.hypot(B[0]-A[0],B[2]-A[2]),sag=l*.022;let o=null;for(let i=0;i<=n;i++){const t=i/n,v=[lerp(A[0],B[0],t),lerp(A[1],B[1],t)-sag*4*t*(1-t),lerp(A[2],B[2],t)];if(o)p.push(...o,...v);o=v}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeBoundingSphere();const s=new THREE.LineSegments(g,m);sc.add(s);W.small.push(s);W.chunks.push({o:s,x:g.boundingSphere.center.x,z:g.boundingSphere.center.z,far:330+g.boundingSphere.radius})}}
  W.wires=wires.length}
