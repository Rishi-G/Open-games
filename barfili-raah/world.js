// The valley: one height function, roads draped on it, forest, town, village, frozen lake.
const TOUCH=matchMedia('(pointer:coarse)').matches;
const SIZE=2400,N=400,CELL=SIZE/N,HALF=SIZE/2,TOWN=187,BLK=38,SUN=new THREE.Vector3(-.62,.3,.72).normalize();
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646},rr2=(a,b)=>a+(b-a)*rnd();
const PERM=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=rnd()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  const g=(i,j,a,b)=>{const h=PERM[(PERM[(X+i)&255]+Y+j)&255]*.0245437;return Math.cos(h)*a+Math.sin(h)*b};
  return lerp(lerp(g(0,0,fx,fy),g(1,0,fx-1,fy),u),lerp(g(0,1,fx,fy-1),g(1,1,fx-1,fy-1),u),v)*1.5}
const LAKE={x:340,z:350,r:125,y:-1.5};
// Gentle base used by every road, so roads always meet at the same height.
function baseH(x,z){const r=Math.hypot(x,z);let h=(noise(x/620+9,z/620)*30+noise(x/300,z/300+5)*7);
  h+=68*Math.exp(-((x+640)**2+(z+640)**2)/(2*270*270));h*=sstep(235,520,Math.max(Math.abs(x),Math.abs(z))*.6+r*.4);
  const l=Math.hypot(x-LAKE.x,z-LAKE.z);return lerp(LAKE.y+1.2,h,sstep(LAKE.r*.95,LAKE.r+150,l))}
// Roads
const ROADS=[],PATHS=[];
function curve(pts,closed){const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],0,p[1])),closed,'centripetal');c.arcLengthDivisions=1200;const n=Math.round(c.getLength()/5);const a=c.getSpacedPoints(n).map(p=>[p.x,p.z]);if(closed)a.pop();return a}
const ringR=[640,690,735,640,600,640,600,640,660,620,590,610],ringP=ringR.map((r,i)=>[Math.cos(i*Math.PI/6)*r,Math.sin(i*Math.PI/6)*r]);
const LOOP=curve(ringP,true);
ROADS.push({p:LOOP,closed:true,w:11});
ROADS.push({p:curve([[180,0],[300,-24],[430,30],[540,12],ringP[0]]),w:10},{p:curve([[0,180],[-30,290],[26,410],[10,520],ringP[3]]),w:10},{p:curve([[-180,0],[-290,34],[-420,-26],[-540,6],ringP[6]]),w:10},{p:curve([[0,-180],[34,-290],[-28,-400],[10,-500],ringP[9]]),w:10});
const PASS=curve([ringP[6],[-760,-90],[-900,-260],[-800,-420],[-960,-600],[-820,-800],[-640,-700],[-520,-860],[-330,-960],[-160,-840],ringP[9]]);ROADS.push({p:PASS,w:10});
ROADS.push({p:curve([ringP[1],[520,360],[480,330]]),w:8});
// Height grid: mountains grow with distance from the nearest road
const HG=new Float32Array((N+1)*(N+1)),DG=new Float32Array((N+1)*(N+1)).fill(9999),gi=(i,j)=>j*(N+1)+i;
function buildHeights(){
  for(const r of ROADS)for(const[x,z]of r.p){const ci=(x+HALF)/CELL,cj=(z+HALF)/CELL;for(let j=Math.max(0,cj-5|0);j<=Math.min(N,cj+6);j++)for(let i=Math.max(0,ci-5|0);i<=Math.min(N,ci+6);i++){const d=Math.hypot(i*CELL-HALF-x,j*CELL-HALF-z),k=gi(i,j);if(d<DG[k])DG[k]=d}}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=Math.abs(i*CELL-HALF),z=Math.abs(j*CELL-HALF),d=Math.hypot(Math.max(0,x-TOWN-10),Math.max(0,z-TOWN-10)),k=gi(i,j);if(d<DG[k])DG[k]=d}
  const c=CELL,q=CELL*1.414;
  for(let j=1;j<=N;j++)for(let i=1;i<N;i++){const k=gi(i,j);DG[k]=Math.min(DG[k],DG[k-1]+c,DG[k-N-1]+c,DG[k-N-2]+q,DG[k-N]+q)}
  for(let j=N-1;j>=0;j--)for(let i=N-1;i>0;i--){const k=gi(i,j);DG[k]=Math.min(DG[k],DG[k+1]+c,DG[k+N+1]+c,DG[k+N+2]+q,DG[k+N]+q)}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i*CELL-HALF,z=j*CELL-HALF,k=gi(i,j),d=DG[k];let h=baseH(x,z)-.12;
    const l=Math.hypot(x-LAKE.x,z-LAKE.z),lk=sstep(LAKE.r+20,LAKE.r+130,l);
    const rg=1-Math.abs(noise(x/230+3,z/230)),r2=1-Math.abs(noise(x/90,z/90+8));
    h+=(rg*rg*92+r2*r2*20*rg)*sstep(28,250,d)*lk*(1+sstep(850,1150,Math.hypot(x,z))*1.2);
    h+=(noise(x/38,z/38)*2.4+.8)*sstep(9,36,d)*Math.max(lk,.12);
    if(l<LAKE.r)h=Math.min(h,LAKE.y-2.2*(1-(l/LAKE.r)**2)-.1);HG[k]=h}}
function sample(A,x,z){const fx=clamp((x+HALF)/CELL,0,N-.001),fz=clamp((z+HALF)/CELL,0,N-.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=gi(i,j),a=A[k],b=A[k+1],c=A[k+N+1],d=A[k+N+2];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const inTown=(x,z)=>Math.abs(x)<TOWN&&Math.abs(z)<TOWN;
function inBlock(x,z){const a=((x+225)%90+90)%90,b=((z+225)%90+90)%90;return Math.abs(a-0)>7&&Math.abs(a-90)>7&&Math.abs(b)>7&&Math.abs(b-90)>7}
const inBlk=(x,z)=>{const f=v=>{const q=((v%90)+90)%90;return q>7&&q<83};return f(x)&&f(z)&&Math.abs(x)<180&&Math.abs(z)<180};
function ground(x,z){if(inTown(x,z))return inBlk(x,z)?.12:.02;const h=sample(HG,x,z),d=sample(DG,x,z);const g=h+.13*(1-sstep(5,8,d));return Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+14?Math.max(g,LAKE.y):g}
function surface(x,z){if(inTown(x,z))return 0;if(sample(DG,x,z)<6.4)return 0;return Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r&&sample(HG,x,z)<LAKE.y?2:1}
// Colliders
const HASH=new Map(),HC=12;
function addCol(o,r){for(let i=Math.floor((o.x-r)/HC);i<=Math.floor((o.x+r)/HC);i++)for(let j=Math.floor((o.z-r)/HC);j<=Math.floor((o.z+r)/HC);j++){const k=i*4096+j;let a=HASH.get(k);if(!a)HASH.set(k,a=[]);a.push(o)}}
const addCirc=(x,z,r)=>addCol({x,z,r},r+1.4),addBox=(x,z,hw,hd,yaw=0)=>addCol({x,z,hw,hd,c:Math.cos(yaw),s:Math.sin(yaw)},Math.hypot(hw,hd)+1.4);
function hit(x,z,r){const a=HASH.get(Math.floor(x/HC)*4096+Math.floor(z/HC));if(!a)return null;
  for(const o of a){const dx=x-o.x,dz=z-o.z;if(o.r){const d=Math.hypot(dx,dz);if(d<o.r+r)return[dx/(d||1),dz/(d||1),o.r+r-d]}
    else{const lx=dx*o.c-dz*o.s,lz=dx*o.s+dz*o.c,cx=clamp(lx,-o.hw,o.hw),cz=clamp(lz,-o.hd,o.hd);let ex=lx-cx,ez=lz-cz,d=Math.hypot(ex,ez),pen;
      if(d===0){const px=o.hw-Math.abs(lx),pz=o.hd-Math.abs(lz);if(px<pz){ex=Math.sign(lx)||1;ez=0;pen=px+r}else{ex=0;ez=Math.sign(lz)||1;pen=pz+r}}else{if(d>=r)continue;ex/=d;ez/=d;pen=r-d}
      return[ex*o.c+ez*o.s,-ex*o.s+ez*o.c,pen]}}return null}

// Directional, height aware fog for every built-in material
const FOGF=`uniform vec3 sunD;uniform float sunK;vec3 fogTint(vec3 c,vec3 d){float s=pow(max(dot(d,sunD),0.),5.);return c+vec3(.2,.095,-.01)*s*sunK;}`;
THREE.ShaderChunk.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex='#ifdef USE_FOG\nvFogDepth=length(mvPosition.xyz);vFogV=mvPosition.xyz*mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment=`#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogV;uniform float fogDensity;${FOGF}\n#endif`;
THREE.ShaderChunk.fog_fragment=`#ifdef USE_FOG
 float fh=clamp(exp(-max(cameraPosition.y+vFogV.y*.5-8.,0.)*.011),.35,1.);
 float fogFactor=1.-exp(-pow(fogDensity*fh*vFogDepth,1.6));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogTint(fogColor,normalize(vFogV)),fogFactor);
#endif`;

function cv(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c}
function tex(c,srgb=true,rep=true){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
function normalTex(n,f,str){const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=f(x/n,y/n);
  return tex(cv(n,n,c=>{const d=c.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*str,b=(h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x])*str,l=Math.hypot(a,b,1),i=(y*n+x)*4;d.data[i]=(-a/l*.5+.5)*255;d.data[i+1]=(b/l*.5+.5)*255;d.data[i+2]=(1/l*.5+.5)*255;d.data[i+3]=255}c.putImageData(d,0,0)}),false)}
const tnoise=(x,y,f)=>{const a=noise(x*f,y*f),b=noise((x-1)*f,y*f),c=noise(x*f,(y-1)*f),d=noise((x-1)*f,(y-1)*f);return lerp(lerp(a,b,x),lerp(c,d,x),y)};

const W={sunD:{value:SUN.clone()},sunK:{value:1},moon:V3(0,1,0),light:V3(0,1,0),dark:0,wt:{value:0},gust:{value:.4},chunks:[],lamps:[],scene:null};
THREE.Material.prototype.onBeforeCompile=function(s){s.uniforms.sunD=W.sunD;s.uniforms.sunK=W.sunK;W.hook(s)};
function radial(){return tex(cv(64,64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.5)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}),true,false)}

function buildTerrain(sc){
  const nm=normalTex(256,(x,y)=>tnoise(x,y,8)+.5*tnoise(x,y,20)+.25*tnoise(x,y,52),4);nm.repeat.set(1,1);
  const mat=W.snowMat=PBR.triplanar(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,normalMap:nm,normalScale:new THREE.Vector2(.42,.42)}),PBR.rock,.085,1.5,'(1.-smoothstep(.25,.6,vColor.g))');
  const C=10,K=N/C,snow=new THREE.Color(0xeaf1fa),sh=new THREE.Color(0xcfdcec),rock=new THREE.Color(0x59616b),col=new THREE.Color();
  for(let cj=0;cj<C;cj++)for(let ci=0;ci<C;ci++){const p=[],n=[],c=[],u=[],ix=[];
    for(let j=0;j<=K;j++)for(let i=0;i<=K;i++){const a=ci*K+i,b=cj*K+j,x=a*CELL-HALF,z=b*CELL-HALF,h=HG[gi(a,b)];p.push(x,h,z);u.push(x/14,z/14);
      const dx=(HG[gi(Math.min(N,a+1),b)]-HG[gi(Math.max(0,a-1),b)])/(2*CELL),dz=(HG[gi(a,Math.min(N,b+1))]-HG[gi(a,Math.max(0,b-1))])/(2*CELL),l=Math.hypot(dx,1,dz);n.push(-dx/l,1/l,-dz/l);
      const s=1/l,q=noise(x/17,z/17);col.copy(snow).lerp(sh,clamp(.45+q*.6,0,1)).lerp(rock,sstep(.8,.62,s+q*.09)*.92);c.push(col.r,col.g,col.b)}
    for(let j=0;j<K;j++)for(let i=0;i<K;i++){const a=j*(K+1)+i,b=a+1,d=a+K+1,e=d+1;ix.push(a,d,b,b,d,e)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mat);m.receiveShadow=true;sc.add(m);W.chunks.push({o:m,x:(ci+.5)*K*CELL-HALF,z:(cj+.5)*K*CELL-HALF,far:900})}
  // lake
  const ice=tex(cv(512,512,(c,w)=>{c.fillStyle='#86a9bd';c.fillRect(0,0,w,w);for(let i=0;i<60;i++){const g=c.createRadialGradient(0,0,0,0,0,90);g.addColorStop(0,`rgba(${i%2?'225,238,246':'92,132,154'},.25)`);g.addColorStop(1,'rgba(200,220,232,0)');c.save();c.translate(rnd()*w,rnd()*w);c.scale(1,.4+rnd());c.fillStyle=g;c.fillRect(-90,-90,180,180);c.restore()}c.lineCap='round';for(let i=0;i<34;i++){let x=rnd()*w,y=rnd()*w,a=rnd()*6.3;c.strokeStyle=`rgba(240,250,255,${rr2(.25,.7)})`;c.lineWidth=rr2(.5,2);c.beginPath();c.moveTo(x,y);for(let k=0;k<9;k++){a+=rr2(-.5,.5);x+=Math.cos(a)*22;y+=Math.sin(a)*22;c.lineTo(x,y)}c.stroke()}}));
  const lg=new THREE.CircleGeometry(LAKE.r+12,64);lg.rotateX(-Math.PI/2);const u=lg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,u.getY(i)*7);
  const lm=new THREE.Mesh(lg,new THREE.MeshPhysicalMaterial({map:ice,...PBR.derive(ice.image,l=>[l,1,.08+Math.max(0,l-.62)*1.3,0],2.2),clearcoat:.7,clearcoatRoughness:.05,envMapIntensity:1.3}));lm.position.set(LAKE.x,LAKE.y,LAKE.z);lm.receiveShadow=true;sc.add(lm)}

function buildRoads(sc){
  const RP=l=>[l*.7,.75+Math.min(.25,l*.6),l>.5?.9:l>.3?.5+(l-.3)*2:.13+l*1.15,0];const T=tex(cv(512,1024,(c,w,h)=>{c.fillStyle='#565d65';c.fillRect(0,0,w,h);
    for(let i=0;i<9000;i++){const v=58+rnd()*62|0;c.fillStyle=`rgba(${v},${v+4},${v+9},.5)`;c.fillRect(rnd()*w,rnd()*h,2,2)}
    for(const x of[.27,.4,.6,.73]){const g=c.createLinearGradient((x-.05)*w,0,(x+.05)*w,0);g.addColorStop(0,'rgba(24,28,33,0)');g.addColorStop(.5,'rgba(34,39,46,.62)');g.addColorStop(1,'rgba(24,28,33,0)');c.fillStyle=g;c.fillRect((x-.05)*w,0,.1*w,h)}
    c.fillStyle='#dfe3e0';for(let i=0;i<4;i++)c.fillRect(w*.493,i*h/4,w*.014,h*.13);c.fillRect(w*.115,0,w*.01,h);c.fillRect(w*.875,0,w*.01,h);
    const blob=(x,y,r,a)=>{for(const o of[-h,0,h]){const g=c.createRadialGradient(x,y+o,0,x,y+o,r);g.addColorStop(0,`rgba(228,236,246,${a})`);g.addColorStop(1,'rgba(228,236,246,0)');c.fillStyle=g;c.fillRect(x-r,y+o-r,2*r,2*r)}};
    for(let i=0;i<150;i++){blob(rnd()*w*.13,rnd()*h,rr2(20,52),.6);blob(w-rnd()*w*.13,rnd()*h,rr2(20,52),.6)}for(let i=0;i<46;i++)blob(w*.5+rr2(-34,34),rnd()*h,rr2(10,36),.4);for(let i=0;i<30;i++)blob(rnd()*w,rnd()*h,rr2(20,70),.16);
    c.globalCompositeOperation='destination-out';for(let i=0;i<260;i++)for(const s of[0,1]){const x=s?w:0,y=rnd()*h,r=rr2(16,40);for(const o of[-h,0,h]){const g=c.createRadialGradient(x,y+o,0,x,y+o,r);g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-r,y+o-r,2*r,2*r)}}}));
  W.roads=[];const mat=PBR.wet(new THREE.MeshStandardMaterial({map:T,...PBR.derive(T.image,RP,2.6),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,envMapIntensity:1.1}));W.roadMat=mat;
  const ribbon=(pts,w,closed,flat,ord)=>{const n=pts.length;for(let s=0;s<(closed?n:n-1);s+=36){const p=[],nr=[],u=[],ix=[];let k=0;
      for(let q=s;q<=Math.min(s+36,closed?n:n-1);q++){const a=pts[(q-1+n)%n],b=pts[(q+1)%n],c=pts[q%n],A=closed||q>0?a:c,B=closed||q<n-1?b:c;let dx=B[0]-A[0],dz=B[1]-A[1];const l=Math.hypot(dx,dz);dx/=l;dz/=l;
        for(let e=0;e<=4;e++){const o=(e/4-.5)*w,x=c[0]+dz*o,z=c[1]-dx*o;p.push(x,flat?.02:baseH(x,z)+.02,z);nr.push(0,1,0);u.push(e/4,q*5/20)}
        if(k)for(let e=0;e<4;e++){const i=k*5+e;ix.push(i-5,i,i-4,i-4,i,i+1)}k++}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
      const nn=g.attributes.normal;if(nn.getY(0)<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}g.computeVertexNormals()}
      const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.renderOrder=ord;W.roads.push(m);sc.add(m)}};
  ROADS.forEach((r,i)=>ribbon(r.p,r.w+2.5,r.closed,false,1+(i===0?.5:0)));
  for(let i=-2;i<=2;i++)for(const v of[0,1]){const a=[];for(let s=-187;s<=187;s+=5.0541)a.push(v?[i*90,s]:[s,i*90]);ribbon(a,15.5,false,true,1.2+v*.1)}
  const cr=tex(cv(256,256,(c,w)=>{c.fillStyle='#4d545c';c.fillRect(0,0,w,w);for(let i=0;i<4000;i++){const v=56+rnd()*54|0;c.fillStyle=`rgba(${v},${v+4},${v+9},.5)`;c.fillRect(rnd()*w,rnd()*w,2,2)}for(let i=0;i<26;i++){const x=rnd()*w,y=rnd()*w,r=rr2(20,60),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(228,236,246,.3)');g.addColorStop(1,'rgba(228,236,246,0)');c.fillStyle=g;c.fillRect(0,0,w,w)}
    c.fillStyle='rgba(226,230,228,.85)';for(let i=0;i<9;i++){const q=14+i*27;c.fillRect(q,3,14,24);c.fillRect(q,w-27,14,24);c.fillRect(3,q,24,14);c.fillRect(w-27,q,24,14)}}),true,false);
  const cm=PBR.wet(mat.clone());cm.map=cr;Object.assign(cm,PBR.derive(cr.image,RP,2.6));const im=new THREE.InstancedMesh(new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2),cm,25);let k=0;const M=new THREE.Matrix4();for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)im.setMatrixAt(k++,M.makeTranslation(i*90,.03,j*90));im.renderOrder=2;im.receiveShadow=true;W.roads.push(im);sc.add(im)}

function treeGeo(v){const b=new Builder(),n=TOUCH?7:11,L=v?6:5,H=v?9.5:7;b.add('t',new THREE.CylinderGeometry(.12,.24,H*.3,7),0x3d3029,0,H*.13,0);
  for(let l=0;l<L;l++){const t=l/L,y=H*(.14+t*.72),r=(v?1.75:2.1)*(1-t*.8),h=H*.3*(1-t*.35),a0=l*1.3;
    for(let i=0;i<n*2;i++){const a=a0+i*Math.PI/n,c=a0+(i+1)*Math.PI/n,ra=r*(i%2?1.06:.72),rc=r*(i%2?.72:1.06),ya=y-(i%2?.2:0)*r,yc=y-(i%2?0:.2)*r;
      const A=[Math.cos(a)*ra,ya,Math.sin(a)*ra],C=[Math.cos(c)*rc,yc,Math.sin(c)*rc],T=[0,y+h,0],m=(p,q,k)=>p.map((e,j)=>lerp(e,q[j],k)),A1=m(A,T,.34),C1=m(C,T,.34),w=(i*7+l*5)%5;
      const s1=w<3?0xe9f0f8:0x3f5a50,s2=w<4?0xf4f8fd:0x56736a;b.quad('t',A,A1,C1,C,s1);b.tri('t',A1,T,C1,s2);b.tri('t',A,C,[0,y+h*.18,0],0x1f322d)}}
  return b.geo('t',25)}
function buildForest(sc){
  const mat=PBR.sway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,side:THREE.DoubleSide})),stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),gs=[treeGeo(0),treeGeo(1)];
  const rb=new Builder(),rg=new THREE.IcosahedronGeometry(1,1),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),q=1+noise(x*1.7+4,z*1.7+y)*.45;rp.setXYZ(i,x*q,y*q*.75,z*q)}
  for(let i=0;i<rp.count;i+=3){const P=k=>[rp.getX(i+k),rp.getY(i+k),rp.getZ(i+k)],y=(P(0)[1]+P(1)[1]+P(2)[1])/3;rb.tri('r',P(0),P(1),P(2),y>.25?0xf0f5fb:0x5d646d)}
  gs.push(rb.geo('r',20));const C=10,cs=SIZE/C,L={},want=TOUCH?4600:8500;
  const put=(k,x,z,s)=>{const c=Math.floor((x+HALF)/cs)+Math.floor((z+HALF)/cs)*C;((L[c]||(L[c]=[[],[],[]]))[k]).push([x,z,s])};
  for(let i=0,n=0;i<60000&&n<want;i++){const x=rr2(-HALF+20,HALF-20),z=rr2(-HALF+20,HALF-20),d=sample(DG,x,z);if(d<12||(Math.abs(x)<232&&Math.abs(z)<232))continue;const l=Math.hypot(x-LAKE.x,z-LAKE.z);if(l<LAKE.r+9)continue;
    const f=noise(x/130+2,z/130)+.32-(d>330?.6:0)+(d<60?.12:0);if(rnd()>f*1.5)continue;const h=sample(HG,x,z);if(Math.abs(sample(HG,x+4,z)-h)+Math.abs(sample(HG,x,z+4)-h)>4.6)continue;
    if(W.clear.some(c=>Math.hypot(c[0]-x,c[1]-z)<c[2]))continue;
    const r=rnd()<.06,s=r?rr2(.5,1.9):rr2(.75,1.5);put(r?2:rnd()<.55?1:0,x,z,s);addCirc(x,z,r?s*.9:.35);n++}
  for(let i=0;i<26;i++){const x=45+90-90*0+rr2(-32,32),z=-45+rr2(-32,32);if(Math.abs(x-135)>7||Math.abs(z+45)>7){put(i%2,x,z,rr2(.6,1));addCirc(x,z,.35)}}
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=V3(0,1,0);
  for(const c in L)L[c].forEach((a,k)=>{if(!a.length)return;const im=new THREE.InstancedMesh(gs[k],k<2?mat:stone,a.length);a.forEach(([x,z,s],i)=>{im.setMatrixAt(i,M.compose(V3(x,ground(x,z)-.15,z),Q.setFromAxisAngle(U,rnd()*6.3),V3(s,s*(k<2?rr2(.85,1.25):1),s)))});im.castShadow=k<2;im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);W.chunks.push({o:im,x:(+c%C+.5)*cs-HALF,z:(Math.floor(c/C)+.5)*cs-HALF,far:TOUCH?430:680})})}

const along=(P,i,off)=>{const n=P.length,a=P[(i-1+n)%n],c=P[(i+1)%n],p=P[(i+n)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l;return[p[0]+dz*off,p[1]-dx*off,Math.atan2(-dz*off,dx*off),Math.atan2(dx,dz)]};
const CITY2=Math.round(LOOP.length*7.9/12);
const SIGNS=['Tea & Snacks','Mechanic','Woollens','Book House','Sweets','Shoe Store','Dhaba','Pharmacy'];
function buildTown(sc){
  const F=[],E=[];
  const face=(n,style)=>{const S=512,q=S/4;const a=cv(S,S,c=>{c.fillStyle='#e9e6e2';c.fillRect(0,0,S,S);if(style===1){c.fillStyle='#b8b0a6';c.fillRect(0,0,S,S);for(let r=0;r<64;r++)for(let k=-1;k<22;k++){const v=.78+rnd()*.26;c.fillStyle=`rgb(${214*v|0},${150*v|0},${128*v|0})`;c.fillRect(k*24.4+(r%2)*12.2+1,r*8+1,22.4,6.2)}}for(let i=0;i<900;i++){c.fillStyle=`rgba(70,75,85,${rnd()*.06})`;c.fillRect(rnd()*S,rnd()*S,rr2(4,40),rr2(2,30))}
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*q,y=j*q,wx=style===2?10:26,ww=q-2*wx;c.fillStyle='#b9b6b2';c.fillRect(x+wx-6,y+22,ww+12,78);c.fillStyle='#1d2932';c.fillRect(x+wx,y+28,ww,66);c.fillStyle='rgba(150,180,205,.35)';c.beginPath();c.moveTo(x+wx,y+94);c.lineTo(x+wx+ww*.6,y+28);c.lineTo(x+wx+ww*.85,y+28);c.lineTo(x+wx+ww*.25,y+94);c.fill();c.fillStyle='#c9c6c1';c.fillRect(x+q/2-2,y+28,4,66);c.fillStyle='#f3f7fc';c.fillRect(x+wx-8,y+96,ww+16,8)}});
    const e=cv(S,S,c=>{c.fillStyle='#000';c.fillRect(0,0,S,S);for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(rnd()<.42){const x=i*q,y=j*q,wx=style===2?10:26,ww=q-2*wx,g=c.createLinearGradient(0,y+28,0,y+94);g.addColorStop(0,'#ffcf86');g.addColorStop(1,'#a8622a');c.fillStyle=g;c.fillRect(x+wx,y+28,ww,66);c.fillStyle='#000';c.fillRect(x+q/2-2,y+28,4,66)}});
    const m=new THREE.MeshStandardMaterial({map:tex(a),...PBR.derive(a,l=>l<.35?[.1,.8,.08,.55]:[.3+l*.7,.7+l*.3,.93-(l>.93?.1:0),0],3),emissiveMap:tex(e),emissive:0xffffff,emissiveIntensity:.9,vertexColors:true});F.push(m);E.push({p:[],n:[],u:[],c:[],i:[]})};
  face(0,0);face(1,1);face(2,2);
  { // shop fronts
    const S=512,a=cv(S,128,c=>{c.fillStyle='#39434c';c.fillRect(0,0,S,128);for(let i=0;i<4;i++){c.fillStyle='#212c35';c.fillRect(i*128+8,26,112,92);c.fillStyle='#59646d';c.fillRect(i*128+80,26,4,92)}}),e=cv(S,128,c=>{c.fillStyle='#000';c.fillRect(0,0,S,128);for(let i=0;i<4;i++){if(i===2)continue;const g=c.createLinearGradient(0,26,0,118);g.addColorStop(0,'#ffd79a');g.addColorStop(1,'#8a4a1c');c.fillStyle=g;c.fillRect(i*128+8,26,112,92);c.fillStyle='rgba(30,14,6,.65)';for(let k=0;k<6;k++)c.fillRect(i*128+14+k*17,rr2(70,92),10,40);c.fillStyle='#000';c.fillRect(i*128+80,26,4,92)}});
    F.push(new THREE.MeshStandardMaterial({map:tex(a),...PBR.derive(a,l=>l<.2?[.1,.9,.06,.5]:[.6,1,.35,.8],2),emissiveMap:tex(e),emissive:0xffffff,emissiveIntensity:1,vertexColors:true}));E.push({p:[],n:[],u:[],c:[],i:[]})}
  const col=new THREE.Color();
  const wall=(k,x,z,w,d,y0,y1,c,us,vs,ry=0)=>{const RC=Math.cos(ry),RS=Math.sin(ry),o=E[k],P=[[x+w/2,z-d/2,x-w/2,z-d/2,0,-1,w],[x-w/2,z+d/2,x+w/2,z+d/2,0,1,w],[x-w/2,z-d/2,x-w/2,z+d/2,-1,0,d],[x+w/2,z+d/2,x+w/2,z-d/2,1,0,d]],u0=(rnd()*4|0)/4;col.set(c);
    for(const[ax0,az0,bx0,bz0,nx0,nz0,l]of P){const T=(a,b)=>[x+(a-x)*RC+(b-z)*RS,z-(a-x)*RS+(b-z)*RC],[ax,az]=T(ax0,az0),[bx,bz]=T(bx0,bz0),nx=nx0*RC+nz0*RS,nz=nz0*RC-nx0*RS;const b=o.p.length/3,U=Math.max(1,Math.round(l/us*4))/4,V=(y1-y0)/vs;o.p.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y1,az);for(let i=0;i<4;i++){o.n.push(nx,0,nz);o.c.push(col.r,col.g,col.b)}o.u.push(u0,1,u0+U,1,u0+U,1+V,u0,1+V);o.i.push(b,b+1,b+2,b,b+2,b+3)}};
  // places on the walls for instanced sills, air conditioners and balconies
  W.sl=[];W.signs=[];const slots=(x,z,w,d,y0,h,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),fl=Math.round((h-y0)/3.2);for(const[ox,oz,a,l]of[[0,d/2,0,w],[0,-d/2,Math.PI,w],[w/2,0,Math.PI/2,d],[-w/2,0,-Math.PI/2,d]]){const n=Math.max(1,Math.round(l/3)),st=l/n;for(let i=0;i<n;i++)for(let f=0;f<fl;f++){const t=(i-(n-1)/2)*st,px=ox+Math.cos(a)*t,pz=oz-Math.sin(a)*t;W.sl.push([x+px*c+pz*s,y0+f*3.2,z-px*s+pz*c,a+ry])}}};
  const b=new Builder(),WC=[0xc98b6a,0xd9c4a0,0x8fa6b2,0xb56a58,0xe2ddd2,0x9aa38a,0xc7a2a0,0x7d8b99],SN=0xf1f6fc,sg=[];
  for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){const cx=i*90+45,cz=j*90+45;b.box('g',0xb9c3cd,cx,.02,cz,76,.2,76);b.box('g',0xe6edf5,cx,.05,cz,71,.18,71);
    if(i===0&&j===0){W.show=[cx,cz];continue}if(i===1&&j===-1)continue;
    for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){if(!p&&!q)continue;const w=rr2(17,21.5),d=rr2(17,21.5),x=cx+p*(35-w/2),z=cz+q*(35-d/2),fl=2+(rnd()*rnd()*7|0),h=3.6+fl*3.2,k=rnd()*3|0;
      wall(3,x,z,w-.5,d-.5,.1,3.6,0xffffff,12,3.5);wall(k,x,z,w,d,3.6,h,k===1?0xf0e4dc:WC[rnd()*8|0],12,12.8);slots(x,z,w,d,3.6,h,0);
      b.box('g',0xaab2ba,x,3.62,z,w+1.1,.16,d+1.1);b.box('g',SN,x,3.78,z,w+1,.18,d+1);b.box('g',0x8a929a,x,h+.1,z,w+.5,.5,d+.5);b.box('g',SN,x,h+.48,z,w+.3,.42,d+.3);
      if(rnd()<.6){const tx=x+rr2(-5,5),tz=z+rr2(-5,5);b.add('g',new THREE.CylinderGeometry(1,1.05,1.7,14),0x22272c,tx,h+1.5,tz);b.add('g',new THREE.CylinderGeometry(1,1.02,.25,14),SN,tx,h+2.45,tz)}
      if(rnd()<.5)b.box('g',0x7c858d,x+rr2(-4,4),h+1.2,z+rr2(-4,4),2.2,1.6,1.8);
      addBox(x,z,w/2,d/2);const s=rnd()*8|0;if(q)sg.push([x,z+q*(d/2+.58),q>0?0:Math.PI,s,Math.min(w*.5,9)]);else sg.push([x+p*(w/2+.58),z,p*Math.PI/2,s,Math.min(d*.5,9)])}}
  // second city: tall blocks lining the highway
  for(let i=-9;i<=9;i++)for(const s of[1,-1]){if(Math.abs(i)===4)continue;const w=rr2(19,23),d=rr2(15,18),q=along(LOOP,CITY2+i*5,s*(13.5+d/2)),[x,z,ry]=q,y=Math.min(ground(x,z),ground(...along(LOOP,CITY2+i*5,s*8)))-.1,fl=2+(rnd()*7|0),h=y+3.6+fl*3.2,T=new THREE.Matrix4().compose(V3(x,0,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(1,1,1));
    const B=(col,px,py,pz,sx,sy,sz)=>b.addM('g',Builder.unit,col,new THREE.Matrix4().compose(V3(px,py,pz),new THREE.Quaternion(),V3(sx,sy,sz)).premultiply(T));
    B(0x8a929a,0,y-1.5,0,w+.4,3.4,d+.4);B(0xb9c3cd,0,y+.02,0,w+2.2,.24,d+5);wall(3,x,z,w-.5,d-.5,y,y+3.6,0xffffff,12,3.5,ry);{const k=rnd()*3|0;wall(k,x,z,w,d,y+3.6,h,k===1?0xf0e4dc:WC[rnd()*8|0],12,12.8,ry);slots(x,z,w,d,y+3.6,h,ry)};
    B(0xaab2ba,0,y+3.62,0,w+1.1,.16,d+1.1);B(SN,0,y+3.78,0,w+1,.18,d+1);B(0x8a929a,0,h+.1,0,w+.5,.5,d+.5);B(SN,0,h+.48,0,w+.3,.42,d+.3);if(rnd()<.6)B(0x22272c,rr2(-4,4),h+1.4,rr2(-3,3),2,1.7,2);
    addBox(x,z,w/2,d/2,ry);sg.push([x+Math.sin(ry)*(d/2+.58),z+Math.cos(ry)*(d/2+.58),ry,rnd()*8|0,9,y+4.5])}
  E.forEach((o,k)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setIndex(o.i);const m=new THREE.Mesh(g,F[k]);m.castShadow=m.receiveShadow=true;sc.add(m)});W.face=F;
  // signs
  const SC=['#9c2b1f','#1d4d72','#7a3a63','#1f5c46','#b1541a','#38424c','#8d1f33','#e8edf1'];
  const st=tex(cv(1024,1024,c=>{c.textAlign='center';c.textBaseline='middle';SIGNS.forEach((s,i)=>{c.fillStyle=SC[i];c.fillRect(0,i*128,1024,128);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=5;c.strokeRect(9,i*128+9,1006,110);c.fillStyle=i===7?'#b01c22':'#fff4dc';c.font='700 78px Mukta,"Noto Sans Devanagari",sans-serif';c.fillText(s,512,i*128+70)})}),true,false);
  const sp=[],su=[],sn=[],si=[];const sign=(x,y,z,ry,s,w,h=1.1)=>{W.signs.push([x,y,z,ry,w,h,s]);const c=Math.cos(ry),q=Math.sin(ry),k=sp.length/3;for(const[a,e]of[[-1,-1],[1,-1],[1,1],[-1,1]]){sp.push(x+c*a*w/2,y+e*h/2,z-q*a*w/2);sn.push(q,0,c);su.push((a+1)/2,1-(s+(1-e)/2)/8)}si.push(k,k+1,k+2,k,k+2,k+3)};
  sg.forEach(q=>sign(q[0],q[5]||4.5,q[1],q[2],q[3],q[4]));W.sign=sign;
  W.finishSigns=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(sn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(su,2));g.setIndex(si);sc.add(new THREE.Mesh(g,W.signMat=new THREE.MeshStandardMaterial({map:st,emissiveMap:st,emissive:0xffffff,emissiveIntensity:.35,roughness:.6,side:THREE.DoubleSide})))};
  W.b=b;
  // lamps
  for(let i=-2;i<=2;i++)for(let s=-165;s<=165;s+=30)if(Math.abs(s%90)>9){const sd=(Math.round((s+165)/30)%2)*2-1;W.lamps.push([i*90+sd*7.6,s,sd>0?Math.PI:0],[s,i*90+sd*7.6,sd>0?Math.PI/2:-Math.PI/2])}
}
function house(b,x,z,ry,o={}){const y=ground(x,z)-.4,w=o.w||8,d=o.d||9.5,h=o.h||3.4,c=Math.cos(ry),s=Math.sin(ry),T=new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(1,1,1));
  const B=(k,col,px,py,pz,sx,sy,sz,rz=0)=>{const m=new THREE.Matrix4().compose(V3(px,py,pz),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,rz)),V3(sx,sy,sz));b.addM(k,Builder.unit,col,m.premultiply(T))};
  const col=o.c||[0x7a4a32,0x8a3a2c,0x5b6b73,0x8c6d47][rnd()*4|0];B('g',0x6b7178,0,.35,0,w+.3,.9,d+.3);B('g',col,0,h/2+.6,0,w,h,d);for(let i=1;i<6;i++)for(const e of[1,-1])B('g',0x3f2a20,0,.7+i*h/6,e*(d/2+.01),w,.05,.03);
  const rh=w*.42,a=Math.atan2(rh,w/2),L=Math.hypot(rh,w/2)+.7,ty=h+.6;const P=(px,py,pz)=>V3(px,py,pz).applyMatrix4(T).toArray();
  for(const e of[1,-1]){const q=e*d/2;e>0?b.tri('g',P(-w/2,ty,q),P(w/2,ty,q),P(0,ty+rh,q),col):b.tri('g',P(w/2,ty,q),P(-w/2,ty,q),P(0,ty+rh,q),col);
    B('g',0x3a2a22,e*(w/4+.18),ty+rh/2-.16,0,L,.16,d+1.4,-e*a);B('g',0xf3f7fd,e*(w/4+.18),ty+rh/2+.1,0,L+.05,.38,d+1.5,-e*a);
    for(const k of[-.27,.27]){B('g',0xe9e4da,k*w,h*.55+.6,q+e*.03,1.5,1.4,.08);B('win',0xffffff,k*w,h*.55+.6,q+e*.06,1.25,1.15,.08);B('win',0xffffff,e*(w/2+.02),h*.55+.6,k*d,.08,1.15,1.25)}}
  B('g',0x2f211a,0,1.55,d/2+.04,1.15,2.1,.1);B('g',0x6d5a50,w*.22,ty+rh*.9,-d*.2,.8,1.9,.8);B('g',0xf3f7fd,w*.22,ty+rh*.9+1,-d*.2,.95,.2,.95);addBox(x,z,w/2,d/2,ry)}
function buildOutside(sc){const b=W.b;
  // village by the loop, dhaba, cabins on the pass, hill temple
  W.along=along;
  const vi=Math.round(LOOP.length*4.4/12);W.village=LOOP[vi];for(let k=-6;k<=6;k++)for(const s of[1,-1]){if(rnd()<.12)continue;const q=along(LOOP,vi+k*4,s*rr2(17,21));house(b,q[0],q[1],q[2],{w:rr2(7,9.5),d:rr2(8,11)})}
  const di=Math.round(LOOP.length*10.5/12),q=along(LOOP,di,-20);W.dhaba=LOOP[di];house(b,q[0],q[1],q[2],{w:15,d:10,h:3.8,c:0xb1541a});W.sign(q[0]+Math.sin(q[2])*5.4,ground(q[0],q[1])+4.1,q[1]+Math.cos(q[2])*5.4,q[2],6,9,1.3);
  for(const f of[.12,.2,.34,.5,.68,.8,.9]){const e=along(PASS,Math.round(PASS.length*f),(rnd()<.5?1:-1)*18);house(b,e[0],e[1],e[2])}
  const tp=along(PASS,Math.round(PASS.length*.47),-26);W.temple=PASS[Math.round(PASS.length*.47)];{const[x,z]=tp,y=ground(x,z)-.5;b.box('g',0x9d8f86,x,y+.7,z,13,1.6,13);b.box('g',0xe3cfb4,x,y+3.4,z,7,4.2,7);for(let i=0;i<9;i++){const w=7.2-i*i*.075-i*.12;b.box('g',i%2?0xd98d4c:0xe6b67c,x,y+5.8+i*.85,z,w,.86,w)}b.ball('g',0xe0a53c,x,y+13.6,z,.8,.9,.8);b.tube('g',0x6c4a2c,[x,y+13,z],[x,y+17.4,z],.06);b.tri('g',[x,y+17.3,z],[x+2.2,y+16.7,z],[x,y+16.1,z],0xf07a1c);b.tri('g',[x,y+17.3,z],[x,y+16.1,z],[x+2.2,y+16.7,z],0xf07a1c);b.box('g',0xf3f7fd,x,y+5.6,z,7.7,.22,7.7);b.box('win',0xffffff,x+Math.sin(tp[2])*3.52,y+2.9,z+Math.cos(tp[2])*3.52,1.9,2.7,1.9);addBox(x,z,6.5,6.5);W.templePos=[x,y,z]}
  const gM=new THREE.Mesh(b.geo('g',20),PBR.triplanar(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),PBR.plank,.32,.75,'(1.-smoothstep(.3,.42,vColor.g))'));gM.castShadow=gM.receiveShadow=true;sc.add(gM);
  sc.add(new THREE.Mesh(b.geo('win',20),W.winMat=new THREE.MeshStandardMaterial({color:0x40464c,emissive:0xffb45e,emissiveIntensity:1.1,roughness:.3})));W.finishSigns();
  for(const[P,n,o]of[[LOOP,vi,6.5],[LOOP,CITY2,6.5]])for(let k=-44;k<=44;k+=8){const e=along(P,n+k,o+1);W.lamps.push([e[0],e[1],e[2]-Math.PI/2])}{const e=along(LOOP,di-4,-8);W.lamps.push([e[0],e[1],e[2]-Math.PI/2])}
  // lamp posts
  const lb=new Builder();lb.tube('l',0x2c343b,[0,0,0],[0,6.6,0],.11,.07);lb.tube('l',0x2c343b,[0,6.5,0],[1.7,6.9,0],.05);lb.box('l',0x2c343b,1.9,6.92,0,.75,.12,.3);lb.box('l',0xf3f7fd,1.9,7.01,0,.75,.07,.32);lb.box('h',0xffffff,1.9,6.85,0,.6,.04,.22);
  const n=W.lamps.length,im=new THREE.InstancedMesh(lb.geo('l'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),n),ih=new THREE.InstancedMesh(lb.geo('h'),W.lampMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffc27a,emissiveIntensity:2}),n);
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2),W.poolMat=new THREE.MeshBasicMaterial({map:radial(),color:0xffb469,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}),n);pool.renderOrder=4;
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=V3(0,1,0);W.glowPos=[];W.lamps.forEach(([x,z,a],i)=>{const y=ground(x,z);M.compose(V3(x,y-.1,z),Q.setFromAxisAngle(U,a),V3(1,1,1));im.setMatrixAt(i,M);ih.setMatrixAt(i,M);const lx=x+Math.cos(a)*1.9,lz=z-Math.sin(a)*1.9;W.glowPos.push(lx,y+6.75,lz);{const e=inTown(lx,lz)?0:4,nx=e?(ground(lx-e,lz)-ground(lx+e,lz))/8:0,nz=e?(ground(lx,lz-e)-ground(lx,lz+e))/8:0;pool.setMatrixAt(i,M.compose(V3(lx,ground(lx,lz)+(e?.2:.12),lz),new THREE.Quaternion().setFromUnitVectors(U,V3(nx,1,nz).normalize()),V3(1,1,1)))};addCirc(x,z,.14)});im.castShadow=true;[im,ih,pool].forEach(o=>{o.frustumCulled=false;sc.add(o)});
  // reflector posts
  const pb=new Builder();pb.box('p',0xe9eef2,0,.5,0,.12,1.1,.1);pb.box('p',0xd23b22,0,.86,0,.13,.16,.11);pb.box('p',0xf6faff,0,1.08,0,.15,.08,.13);const ps=[];for(const P of[LOOP,PASS])for(let i=3;i<P.length-3;i+=6)for(const s of[1,-1]){const e=along(P,i,s*7.2);if(sample(DG,e[0],e[1])>5.6)ps.push(e)}
  const pi=new THREE.InstancedMesh(pb.geo('p'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),ps.length);ps.forEach((e,i)=>pi.setMatrixAt(i,M.compose(V3(e[0],ground(e[0],e[1]),e[1]),Q.setFromAxisAngle(U,e[3]),V3(1,1,1))));pi.frustumCulled=false;sc.add(pi);
  // thousands of small copies, each kind drawn in one call
  {const D=new THREE.Object3D(),inst=(g,mt,all,sh,big)=>{const cells=new Map();all.forEach(q=>{const k=Math.floor(q[0]/190)+'/'+Math.floor(q[2]/190);cells.has(k)?cells.get(k).push(q):cells.set(k,[q])});W.copies=(W.copies||0)+all.length;for(const list of cells.values()){const im=new THREE.InstancedMesh(g,mt,list.length);list.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,q[3]||0,0);D.scale.set(q[4]||1,q[5]||1,q[6]||1);D.updateMatrix();im.setMatrixAt(i,D.matrix);if(q[7])im.setColorAt(i,Builder.col(q[7]))});im.castShadow=!!sh;im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);W.chunks.push({o:im,x:im.boundingSphere.center.x,z:im.boundingSphere.center.z,far:big?520:TOUCH?200:380});if(!big)W.small.push(im)}return mt};W.small=[];
   const vm=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75}),pick=(p)=>W.sl.filter(()=>rnd()<p),off=(q,o,dy)=>[q[0]+Math.sin(q[3])*o,q[1]+dy,q[2]+Math.cos(q[3])*o,q[3]];
   const sb=new Builder();sb.box('i',0xd9d6d0,0,0,0,2.1,.12,.34);sb.box('i',0xf4f8fd,0,.09,.02,2.05,.08,.3);inst(sb.geo('i'),vm(),pick(TOUCH?.55:1).map(q=>off(q,.12,.62)));
   const ab=new Builder();ab.box('i',0xc9cdcb,0,0,0,.95,.62,.4);ab.add('i',new THREE.CylinderGeometry(.22,.22,.03,14),0x2b3034,-.12,0,.21,Math.PI/2);ab.box('i',0x8a4a24,.38,-.12,.203,.1,.3,.01);ab.box('i',0xf4f8fd,0,.34,0,.96,.08,.42);for(const e of[-.35,.35])ab.box('i',0x7a3d1c,e,-.36,-.02,.05,.1,.4);inst(ab.geo('i'),vm(),pick(.16).map(q=>off(q,.26,.28)));
   const bb=new Builder();bb.box('i',0xb3b0aa,0,0,0,2.7,.14,1.1);bb.box('i',0xf4f8fd,0,.09,0,2.6,.06,1);for(let i=0;i<=9;i++)bb.box('i',0x2c3238,-1.3+i*.289,.5,.5,.035,.95,.035);for(const e of[-1.3,1.3])for(let i=0;i<3;i++)bb.box('i',0x2c3238,e,.5,-.3+i*.35,.035,.95,.035);bb.box('i',0x2c3238,0,.98,.5,2.65,.05,.06);inst(bb.geo('i'),vm(),pick(.1).map(q=>off(q,.55,.1)),!TOUCH);
   const bo=new Builder();bo.add('i',new THREE.CylinderGeometry(.09,.11,.9,10),0x2a3036,0,.45,0);bo.add('i',new THREE.CylinderGeometry(.1,.1,.1,10),0xe8b23a,0,.72,0);bo.add('i',new THREE.CylinderGeometry(.05,.11,.07,10),0xf4f8fd,0,.93,0);const bl=[];for(let i=-2;i<=2;i++)for(let s=-172;s<=172;s+=5.4)if(Math.abs(((s%90)+90)%90-45)<34)for(const e of[1,-1]){bl.push([i*90+e*7.35,.1,s],[s,.1,i*90+e*7.35])}inst(bo.geo('i'),vm(),bl.filter(q=>Math.abs(q[0])<181&&Math.abs(q[2])<181));
   // overhead gantries with signal heads
   const gb=new Builder();for(const e of[-8.2,8.2]){gb.box('i',0x3a4248,e,3.4,0,.3,6.8,.3);gb.box('i',0x7a3d1c,e,.35,0,.34,.5,.34)}gb.box('i',0x3a4248,0,6.6,.3,16.7,.12,.12);gb.box('i',0x3a4248,0,7.2,.3,16.7,.12,.12);for(let i=0;i<14;i++)gb.box('i',0x4b545b,-7.8+i*1.2,6.9,.3,.07,.75,.07,0,0,i%2?.7:-.7);gb.box('i',0xf4f8fd,0,7.3,.3,16.7,.08,.2);for(const e of[-5,-2,2,5])gb.box('i',0x14181b,e,6,.3,.42,1.15,.3);
   const gl=[];for(const a of[-90,0,90])for(const e of[-1,1]){gl.push([a,0,e*138,e>0?0:Math.PI]);gl.push([e*138,0,a,e>0?Math.PI/2:-Math.PI/2])}inst(gb.geo('i'),vm(),gl,1,1);
   const lb2=new Builder();for(const e of[-5,-2,2,5])for(const s of[1,-1])lb2.add('i',new THREE.CylinderGeometry(.13,.13,.04,16),0xffffff,e,5.68,.3+s*.16,Math.PI/2);inst(lb2.geo('i'),new THREE.MeshBasicMaterial({color:new THREE.Color(.35,3.4,1.1)}),gl,0,1);
   // neon tubes round every shop sign
   const nb=new Builder();for(const e of[1,-1]){nb.box('i',0xffffff,0,e*.5,.03,1,.055,.05);nb.box('i',0xffffff,e*.5,0,.03,.0075,1,.05)}const NC=[0xffb02e,0x34d6ff,0xff4fa0,0x57ffb0,0xffb02e,0xb06bff,0xff5a36,0x34d6ff];
   W.neon=inst(nb.geo('i'),new THREE.MeshBasicMaterial({color:0xffffff}),W.signs.map(q=>[q[0],q[1],q[2],q[3],q[4],q[5],1,NC[q[6]]]),0,1)}
  // light shafts under the street lamps after dark
  {const g=new THREE.CylinderGeometry(.25,3.6,6.6,18,1,true);g.translate(0,-3.3,0);const n=W.glowPos.length/3,im=W.cones=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:.2}},vertexShader:'varying float h;varying vec3 n,e;void main(){h=-position.y/6.6;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k;varying float h;varying vec3 n,e;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),1.8)*pow(max(1.-h,0.),1.5)*smoothstep(1.,4.,length(e));gl_FragColor=vec4(vec3(1.,.72,.42)*a*k,1.);}'}),n);const Mx=new THREE.Matrix4();for(let i=0;i<n;i++)im.setMatrixAt(i,Mx.makeTranslation(W.glowPos[i*3],W.glowPos[i*3+1],W.glowPos[i*3+2]));im.frustumCulled=false;im.renderOrder=16;sc.add(im)}
  // snowman in the park
  const s=new Builder();[[.9,.75],[.62,2],[.42,2.85]].forEach(([r,y])=>s.ball('s',0xf6f9fe,0,y,0,r,r*.95,r));s.add('s',new THREE.ConeGeometry(.07,.5,8),0xe8772a,0,2.88,.6,Math.PI/2);for(const e of[1,-1]){s.ball('s',0x14171a,e*.15,3,.37,.05,.05,.04);s.tube('s',0x3d2b20,[e*.5,2.1,0],[e*1.35,2.7,.1],.035)}s.add('s',new THREE.TorusGeometry(.42,.11,8,20),0xb3141c,0,2.46,0,Math.PI/2);s.add('s',new THREE.CylinderGeometry(.3,.3,.45,16),0x1b1e22,0,3.4,0);s.add('s',new THREE.CylinderGeometry(.48,.48,.06,16),0x1b1e22,0,3.2,0);
  const sm=new THREE.Mesh(s.geo('s'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}));sm.position.set(135,.1,-45);sm.castShadow=true;sc.add(sm);addCirc(135,-45,1)}

// Sky keyframes by sun height; everything in between is blended.
const KEY=[
 {e:-.24,top:[.02,.04,.09],hor:[.1,.14,.21],sun:0x9fbdf0,si:0,hs:0x4b6595,hg:0x3a4560,hi:.62,ex:1.1,den:.0032,lit:1.5,env:.4,k:0,dk:1},
 {e:-.06,top:[.09,.12,.27],hor:[.42,.35,.47],sun:0xff7a48,si:0,hs:0x7584bb,hg:0x6d6884,hi:.8,ex:1,den:.0031,lit:1.4,env:.5,k:1.1,dk:.7},
 {e:.1,top:[.2,.28,.45],hor:[.6,.6,.69],sun:0xffa05e,si:2.2,hs:0xa3b3d2,hg:0xa3a7b8,hi:1.1,ex:.92,den:.003,lit:.95,env:.8,k:1.15,dk:.35},
 {e:.42,top:[.23,.46,.76],hor:[.76,.85,.94],sun:0xffe2b8,si:3.1,hs:0xb9d2f0,hg:0xc6cfda,hi:1.2,ex:.82,den:.0017,lit:.12,env:1,k:.4,dk:0}];
function buildSky(sc){
  const m=W.sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},night:{value:0},up:{value:1},moonD:{value:V3(0,1,0)},sunD:W.sunD,sunK:W.sunK},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:`varying vec3 d;uniform vec3 top,hor;uniform float night,up;uniform vec3 moonD;${FOGF}
    float h1(float n){return fract(sin(n*127.1)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float ridge(float a,float f,float s){float r=0.,w=.5;for(int i=0;i<5;i++){r+=w*abs(n1(a*f+s)*2.-1.);f*=2.1;w*=.5;}return 1.-r;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 hz=fogTint(hor,normalize(vec3(v.x,max(v.y,.02),v.z)));vec3 c=mix(hz,top,pow(smoothstep(0.,.75,y),.62));
      vec2 q=v.xz/(y+.16);float cl=n2(q*1.1)*.55+n2(q*2.6+4.)*.28+n2(q*6.)*.17;c=mix(c,mix(hz,vec3(1.)*dot(hz,vec3(.36)),.35),smoothstep(.55,.85,cl)*smoothstep(.02,.25,y)*.5);
      float s=max(dot(v,sunD),0.),mo=max(dot(v,moonD),0.);c+=(vec3(.42,.25,.11)*pow(s,24.)*(.4+sunK*.6)+vec3(.9,.7,.48)*smoothstep(.9988,.9995,s)*.8)*up;c+=(vec3(.1,.13,.2)*pow(mo,24.)+vec3(.75,.82,.95)*smoothstep(.9990,.9994,mo)*.85)*night;
      c+=night*step(.9975,h2(floor(v.xy/(abs(v.z)+.4)*170.)))*smoothstep(.15,.5,y)*.6;
      float a=atan(v.z,v.x)+3.15,wr=min(a,6.3-a);float r1=ridge(wr,2.3,3.)*.24-.035,r2=ridge(wr,4.1,19.)*.16-.045;
      vec3 mt=mix(hz,top*.75+hor*.2,.36);if(v.y<r1){float sn=smoothstep(r1-.07,r1,v.y)*n1(wr*90.+v.y*140.);c=mix(hz,mt+sn*.12,smoothstep(.0,.11,v.y));}
      if(v.y<r2)c=mix(hz,mix(hz,top*.6+hor*.15,.5),smoothstep(.0,.1,v.y));
      gl_FragColor=vec4(c,(smoothstep(.9975,.9995,s)*.9+pow(s,220.)*.25)*up+smoothstep(.9988,.9994,mo)*.4*night);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=-10;sc.add(o)}
const _a=new THREE.Color(),_b=new THREE.Color();
// ph runs 0..1 through one day; 0 is just after sunrise, .5 sunset.
function setSky(ph,sc,ren,L){const a=ph*Math.PI*2,e=Math.sin(a)*.72+.1,d=W.sunD.value.set(Math.cos(a)*.75,e,.62).normalize(),y=d.y;W.moon.set(-Math.cos(a)*.6,.62,.5).normalize();
  let i=0;while(i<2&&e>KEY[i+1].e)i++;const A=KEY[i],B=KEY[i+1],t=sstep(A.e,B.e,e),n=k=>lerp(A[k],B[k],t),c3=k=>A[k].map((v,j)=>lerp(v,B[k][j],t)),hx=(o,k)=>o.set(A[k]).lerp(_b.set(B[k]),t),top=c3('top'),hor=c3('hor'),U=W.sky.uniforms;
  W.dark=n('dk');W.lit=n('lit');W.sunK.value=n('k');U.top.value.setRGB(...top);U.hor.value.setRGB(...hor);U.night.value=sstep(-.05,-.22,e);U.moonD.value.copy(W.moon);U.up.value=sstep(-.13,.03,e);
  sc.fog.color.setRGB(...hor);sc.fog.density=n('den');
  if(e>-.06){L.sun.intensity=n('si');hx(L.sun.color,'sun');W.light.copy(d);W.light.y=Math.max(.13,y);W.light.normalize()}else{L.sun.intensity=.55*sstep(-.06,-.2,e);L.sun.color.set(0x9fbdf0);W.light.copy(W.moon)}
  hx(L.hemi.color,'hs');hx(L.hemi.groundColor,'hg');L.hemi.intensity=n('hi');ren.toneMappingExposure=n('ex');
  W.face.forEach(m=>m.emissiveIntensity=W.lit*.8);W.winMat.emissiveIntensity=W.lit*1.1;W.lampMat.emissiveIntensity=W.lit*2.2;W.poolMat.opacity=.42*Math.min(1,W.lit);W.poolMat.visible=W.lit>.3;W.signMat.emissiveIntensity=.75+W.lit*.9;if(W.neon)W.neon.color.setScalar(2.6+W.lit*1.6);if(W.cones){W.cones.visible=W.dark>.2;W.cones.material.uniforms.k.value=W.dark*.2}W.tc=[top,hor,n('env')]}
// Small reflected world: sky, bright cloud gaps, dark treeline and snowy ground. This is what paint and chrome mirror.
function setEnv(sc,ren){const[top,hor,k]=W.tc,C=a=>_a.setRGB(...a).convertSRGBToLinear();
  if(!W.es){W.es=new THREE.Scene();W.em=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},k:{value:1},sd:W.sunD,up:W.sky.uniforms.up},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,sd;uniform float k,up;void main(){vec3 v=normalize(d);float an=atan(v.z,v.x);vec3 c=mix(b*1.7,a*.8,smoothstep(0.,.7,v.y));c+=b*1.5*smoothstep(.35,.9,sin(an*2.+v.y*5.)*.5+sin(an*3.+1.)*.3+.35)*smoothstep(.12,.4,v.y)*smoothstep(1.,.6,v.y);
      float sk=.1+.07*sin(an*7.)+.05*sin(an*17.+2.);c=mix(b*.16,c,smoothstep(sk-.015,sk+.015,v.y));c=mix(vec3(.42,.46,.52)*k*.42,c,smoothstep(-.03,.0,v.y));c=mix(vec3(.1,.11,.13)*k,c,smoothstep(-.75,-.3,v.y));
      c+=vec3(1.,.66,.36)*(pow(max(dot(v,sd),0.),60.)*9.+pow(max(dot(v,sd),0.),8.)*.7)*up*k;gl_FragColor=vec4(c,1.);}`});W.es.add(new THREE.Mesh(new THREE.SphereGeometry(5,48,32),W.em));W.pm=new THREE.PMREMGenerator(ren)}
  const u=W.em.uniforms;u.a.value.copy(C(top));u.b.value.copy(C(hor));u.k.value=k;const rt=W.pm.fromScene(W.es,0,.1,20),o=W.env;W.env=rt;sc.environment=rt.texture;if(o)o.dispose()}
