// The valleys: one height function, roads draped on it, forest, towns, villages and lakes.
const TOUCH=matchMedia('(pointer:coarse)').matches;
const SIZE=7200,N=1200,CELL=SIZE/N,HALF=SIZE/2,TOWN=187,BLK=38,SUN=new THREE.Vector3(-.62,.3,.72).normalize();
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646},rr2=(a,b)=>a+(b-a)*rnd();
const PERM=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=rnd()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)PERM[i]=p[i&255]}
const NGX=new Float64Array(256),NGY=new Float64Array(256);for(let i=0;i<256;i++){NGX[i]=Math.cos(i*.0245437);NGY[i]=Math.sin(i*.0245437)}
function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10),a=PERM[X&255]+Y,b=PERM[(X+1)&255]+Y,p=PERM[a&255],q=PERM[b&255],r=PERM[(a+1)&255],s=PERM[(b+1)&255],gx=fx-1,gy=fy-1,n0=NGX[p]*fx+NGY[p]*fy,n1=NGX[q]*gx+NGY[q]*fy,n2=NGX[r]*fx+NGY[r]*gy,n3=NGX[s]*gx+NGY[s]*gy,c=n0+(n1-n0)*u;return(c+(n2+(n3-n2)*u-c)*v)*1.5}
const LAKE={x:340,z:350,r:125,y:-1.5};
const LAKES=[LAKE,{x:-820,z:760,r:78,y:3},{x:-1180,z:1420,r:92,y:6},{x:-260,z:1330,r:64,y:2},{x:60,z:2230,r:185,y:6},{x:2330,z:180,r:112,y:4},{x:-2890,z:650,r:96,y:12}];LAKES.forEach((l,i)=>l.w=i>0);
// Flat street grids: the first town and Metro. half: edge of the paved square, step: street spacing.
const TOWNS=[{x:0,z:0,half:187,step:90,y:0,lim:180,n:2},{x:1500,z:-1400,half:337,step:110,y:4,lim:330,n:3}];
const townAt=(x,z,pad=0)=>{for(const T of TOWNS)if(Math.abs(x-T.x)<T.half+pad&&Math.abs(z-T.z)<T.half+pad)return T;return null};
const green=(x,z)=>(1-sstep(2080,2420,x))*(1-sstep(1620,1950,z))*sstep(700,1010,x+z*.12)*sstep(-420,60,z-Math.max(0,1200-x)*.35)+sstep(1000,1200,x)*sstep(-820,-560,z)*sstep(60,-300,z)*(1-sstep(2080,2420,x));
const forest=(x,z)=>sstep(-60,-420,x)*sstep(380,700,z);
const metroD=(x,z)=>Math.max(Math.abs(x-1500),Math.abs(z+1400));
// Gentle base used by every road, so roads always meet at the same height.
function baseH(x,z){const r=Math.hypot(x,z);let h=(noise(x/620+9,z/620)*30+noise(x/300,z/300+5)*7);
  h+=68*Math.exp(-((x+640)**2+(z+640)**2)/(2*270*270));h*=sstep(235,520,Math.max(Math.abs(x),Math.abs(z))*.6+r*.4);
  h+=74*Math.exp(-((x+300)**2+(z+1500)**2)/(2*280*280))+82*Math.exp(-((x+1860)**2+(z+120)**2)/(2*300*300))+26*Math.exp(-((x-1880)**2+(z-900)**2)/(2*330*330))+22*Math.exp(-((x+1250)**2+(z-900)**2)/(2*360*360));
  h+=112*Math.exp(-((x+300)**2+(z+2650)**2)/(2*520*520))+66*Math.exp(-((x+2760)**2+(z+700)**2)/(2*400*400))+60*Math.exp(-((x-2860)**2+(z+300)**2)/(2*420*420))+56*Math.exp(-((x+1300)**2+(z-2620)**2)/(2*430*430));
  h*=1-.45*clamp(green(x,z),0,1);h=lerp(TOWNS[1].y,h,sstep(365,640,metroD(x,z)));
  for(const L of LAKES)h=lerp(L.y+1.2,h,sstep(L.r*.95,L.r+(L===LAKE?150:110),Math.hypot(x-L.x,z-L.z)));return h}
// Roads
const ROADS=[],PATHS=[];
function curve(pts,closed){const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],0,p[1])),closed,'centripetal');c.arcLengthDivisions=1200;const n=Math.round(c.getLength()/5);const a=c.getSpacedPoints(n).map(p=>[p.x,p.z]);if(closed)a.pop();return a}
const ringR=[640,690,735,640,600,640,600,640,660,620,590,610],ringP=ringR.map((r,i)=>[Math.cos(i*Math.PI/6)*r,Math.sin(i*Math.PI/6)*r]);
const LOOP=curve(ringP,true);
ROADS.push({p:LOOP,closed:true,w:11});
ROADS.push({p:curve([[180,0],[300,-24],[430,30],[540,12],ringP[0]]),w:10},{p:curve([[0,180],[-30,290],[26,410],[10,520],ringP[3]]),w:10},{p:curve([[-180,0],[-290,34],[-420,-26],[-540,6],ringP[6]]),w:10},{p:curve([[0,-180],[34,-290],[-28,-400],[10,-500],ringP[9]]),w:10});
const PASS=curve([ringP[6],[-760,-90],[-900,-260],[-800,-420],[-960,-600],[-820,-800],[-640,-700],[-520,-860],[-330,-960],[-160,-840],ringP[9]]);ROADS.push({p:PASS,w:10});
ROADS.push({p:curve([ringP[1],[520,360],[480,330]]),w:8});
// The wider network. kind 1: cleared asphalt in the lowlands, 2: dirt track.
const R={};const road=(n,p,o={})=>{R[n]=ROADS.length;ROADS.push({p:curve(p),w:10,...o})};
road('high',[[-330,-960],[-380,-1200],[-620,-1420],[-460,-1650],[-150,-1560],[60,-1760],[380,-1700],[560,-1480],[820,-1560],[1010,-1400],[1165,-1400]]);
road('urban',[ringP[0],[860,-120],[1120,-260],[1340,-620],[1500,-900],[1500,-1065]],{kind:1,w:12});
road('country',[ringP[0],[900,160],[1250,120],[1600,300],[1850,700],[1700,1150],[1300,1350],[900,1500],[500,1350],[300,1000],ringP[2]],{kind:1});
road('lane',[[1250,120],[1200,500],[1300,900],[1300,1350]],{kind:1,w:8});
road('east',[[1835,-1400],[2010,-1220],[2050,-800],[1900,-350],[1850,50],[1600,300]],{kind:1});
road('forest',[ringP[3],[-120,900],[-420,1080],[-760,980],[-1100,1200],[-1450,1000],[-1650,600],[-1400,250],[-1000,120],ringP[6]]);
road('trail',[[-420,1080],[-560,1400],[-900,1600],[-1250,1650],[-1500,1400],[-1450,1000]],{kind:2,w:6.5});
road('trail2',[[-560,1400],[-200,1650],[200,1700],[500,1350]],{kind:2,w:6.5});
road('view',[[-1650,600],[-1950,200],[-1900,-300],[-1650,-700],[-1250,-800],[-960,-600]]);
// The outer valleys: a high pass in the north, a long valley in the west, the lake road in the south, a ridge road in the east
road('north',[[1500,-1735],[1480,-1950],[1250,-2200],[900,-2330],[600,-2600],[150,-2480],[-250,-2700],[-700,-2560],[-950,-2800],[-1400,-2700],[-1750,-2400],[-1600,-2050],[-1850,-1750],[-1700,-1350],[-1850,-1000],[-1650,-700]]);
road('west',[[-1950,200],[-2250,320],[-2600,120],[-2500,-250],[-2800,-500],[-2650,-900],[-2900,-1250],[-2600,-1600],[-2650,-2000],[-2250,-2250],[-1750,-2400]]);
road('south',[[1300,1350],[1450,1700],[1250,2050],[1400,2400],[1000,2700],[550,2550],[250,2800],[-150,2600],[-500,2750],[-900,2450],[-1300,2700],[-1700,2500],[-2100,2700],[-2500,2350],[-2350,1900],[-2650,1500],[-2400,1100],[-2600,700],[-2250,320]]);
road('slink',[[-900,1600],[-850,1900],[-1100,2150],[-900,2450]],{kind:2,w:6.5});
road('ridge',[[2010,-1220],[2300,-1350],[2650,-1150],[2800,-750],[2600,-400],[2900,0],[2750,400],[2900,850],[2650,1200],[2750,1650],[2350,1950],[1950,1800],[1450,1700]]);
road('elink',[[1850,700],[2150,820],[2450,700],[2750,400]],{kind:1});
road('gorge',[[-380,-1200],[-640,-1230],[-900,-1420],[-860,-1740],[-700,-2050],[-900,-2300],[-700,-2560]]);
// Bridges: the ground is carved away under a stretch of road
const BR=[[R.high,.225,55,30],[R.view,.12,45,26],[R.trail2,.42,30,12],[R.north,.29,55,34],[R.west,.53,45,28],[R.south,.41,45,24],[R.gorge,.45,40,26],[R.ridge,.36,45,28]].map(([i,f,len,dep])=>{const P=ROADS[i].p,m=Math.round((P.length-1)*f),k=Math.round(len/5),a=P[m-2],b=P[m+2],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return{P,i0:m-k,i1:m+k,x:P[m][0],z:P[m][1],dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l,len,dep}});
// Height grid: mountains grow with distance from the nearest road
const HG=new Float32Array((N+1)*(N+1)),DG=new Float32Array((N+1)*(N+1)).fill(9999),KG=new Uint8Array((N+1)*(N+1)),gi=(i,j)=>j*(N+1)+i;
function buildHeights(){
  for(const r of ROADS)for(const[x,z]of r.p){const ci=(x+HALF)/CELL,cj=(z+HALF)/CELL;for(let j=Math.max(0,cj-5|0);j<=Math.min(N,cj+6);j++)for(let i=Math.max(0,ci-5|0);i<=Math.min(N,ci+6);i++){const d=Math.hypot(i*CELL-HALF-x,j*CELL-HALF-z),k=gi(i,j);if(d<DG[k]){DG[k]=d;KG[k]=r.kind||0}}}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=gi(i,j);for(const T of TOWNS){const x=Math.abs(i*CELL-HALF-T.x),z=Math.abs(j*CELL-HALF-T.z),d=Math.hypot(Math.max(0,x-T.half-10),Math.max(0,z-T.half-10));if(d<DG[k])DG[k]=d}}
  const c=CELL,q=CELL*1.414;
  for(let j=1;j<=N;j++)for(let i=1;i<N;i++){const k=gi(i,j);DG[k]=Math.min(DG[k],DG[k-1]+c,DG[k-N-1]+c,DG[k-N-2]+q,DG[k-N]+q)}
  for(let j=N-1;j>=0;j--)for(let i=N-1;i>0;i--){const k=gi(i,j);DG[k]=Math.min(DG[k],DG[k+1]+c,DG[k+N+1]+c,DG[k+N+2]+q,DG[k+N]+q)}
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i*CELL-HALF,z=j*CELL-HALF,k=gi(i,j),d=DG[k];let h=baseH(x,z)-.12;
    let lk=1,L0=null;for(const L of LAKES){if(Math.abs(x-L.x)>L.r+130||Math.abs(z-L.z)>L.r+130)continue;const l=Math.hypot(x-L.x,z-L.z);if(l<L.r+130){lk=Math.min(lk,sstep(L.r+20,L.r+130,l));if(l<L.r+44)L0=[L,l]}}const gr=clamp(green(x,z),0,1),MX=Math.max(Math.abs(x),Math.abs(z)),amp=(1-.86*gr)*(1-.5*forest(x,z))*(1+sstep(3080,3500,MX)*1.9);
    const rg=1-Math.abs(noise(x/230+3,z/230)),r2=1-Math.abs(noise(x/90,z/90+8));
    h+=(rg*rg*92+r2*r2*13*rg)*sstep(28,250,d)*lk*amp*1.12;
    // the big ranges between the outer valleys
    if(MX>1750){const r3=1-Math.abs(noise(x/560+7,z/560+2));h+=Math.pow(r3,2.3)*215*sstep(60,430,d)*sstep(1750,2350,MX)*lk*(1-gr)}
    h+=(noise(x/38,z/38)*2.4+.8)*sstep(9,36,d)*Math.max(lk,.12)*(1-.6*gr);
    for(const B of BR){const ox=x-B.x,oz=z-B.z,s=ox*B.dx+oz*B.dz,p=Math.abs(ox*B.dz-oz*B.dx);if(p<190&&Math.abs(s)<B.len*1.6)h-=B.dep*Math.exp(-((s/(B.len*.52))**4))*(1-sstep(95,190,p))}
    if(L0){const[L,l]=L0;h=l<L.r?Math.min(h,L.y-2.4*(1-(l/L.r)**2)):lerp(L.y+(l-L.r)*.055,h,sstep(L.r+6,L.r+44,l))}HG[k]=h}}
function sample(A,x,z){const fx=clamp((x+HALF)/CELL,0,N-.001),fz=clamp((z+HALF)/CELL,0,N-.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=gi(i,j),a=A[k],b=A[k+1],c=A[k+N+1],d=A[k+N+2];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const inTown=(x,z)=>townAt(x,z);
const inBlk=(x,z)=>{const T=townAt(x,z);if(!T)return false;const f=v=>{const q=((v%T.step)+T.step)%T.step;return q>7&&q<T.step-7&&Math.abs(v)<T.lim};return f(x-T.x)&&f(z-T.z)};
const kindAt=(x,z)=>KG[gi(clamp(Math.round((x+HALF)/CELL),0,N),clamp(Math.round((z+HALF)/CELL),0,N))];
const onBridge=(x,z)=>{for(const B of BR){const ox=x-B.x,oz=z-B.z;if(Math.abs(ox*B.dx+oz*B.dz)<B.len*1.5&&Math.abs(ox*B.dz-oz*B.dx)<60&&sample(DG,x,z)<9){let m=99;for(let i=B.i0-3;i<=B.i1+3;i++){const d=Math.hypot(B.P[i][0]-x,B.P[i][1]-z);if(d<m)m=d}if(m<7.6)return true}}return false};
// Paved yards (stations, viewpoints): x, z, yaw, half width, half depth, height
const flatAt=(x,z)=>{if(W.flat)for(const f of W.flat){const dx=x-f[0],dz=z-f[1];if(Math.abs(dx)<20&&Math.abs(dz)<20){const c=Math.cos(f[2]),q=Math.sin(f[2]);if(Math.abs(dx*c-dz*q)<f[3]&&Math.abs(dx*q+dz*c)<f[4])return f}}return null};
function ground(x,z){const T=townAt(x,z);if(T)return T.y+(inBlk(x,z)?.12:.02);if(onBridge(x,z))return baseH(x,z)+.01;const F=flatAt(x,z);if(F)return F[5];const h=sample(HG,x,z),d=sample(DG,x,z);let g=h+.13*(1-sstep(5,8,d));for(const L of LAKES)if(!L.w&&Math.hypot(x-L.x,z-L.z)<L.r+14)g=Math.max(g,L.y);return g}
// 0 asphalt, 1 snow, 2 ice, 3 gravel or dirt, 4 field and mud, 5 grass, 6 water
function surface(x,z){if(townAt(x,z)||flatAt(x,z))return 0;const d=sample(DG,x,z),k=kindAt(x,z);if(d<(k===2?4.4:6.4))return k===2?3:0;for(const L of LAKES)if(Math.hypot(x-L.x,z-L.z)<L.r&&sample(HG,x,z)<L.y-(L.w?.12:0))return L.w?6:2;if(green(x,z)>.5)return 4;return W.cover.value>.4||snowHere(x,z)>.45?1:5}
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
  W.snowMat=LAND.mat();LAND.water(sc,nm);
  // lake
  const ice=tex(cv(512,512,(c,w)=>{c.fillStyle='#86a9bd';c.fillRect(0,0,w,w);for(let i=0;i<60;i++){const g=c.createRadialGradient(0,0,0,0,0,90);g.addColorStop(0,`rgba(${i%2?'225,238,246':'92,132,154'},.25)`);g.addColorStop(1,'rgba(200,220,232,0)');c.save();c.translate(rnd()*w,rnd()*w);c.scale(1,.4+rnd());c.fillStyle=g;c.fillRect(-90,-90,180,180);c.restore()}c.lineCap='round';for(let i=0;i<34;i++){let x=rnd()*w,y=rnd()*w,a=rnd()*6.3;c.strokeStyle=`rgba(240,250,255,${rr2(.25,.7)})`;c.lineWidth=rr2(.5,2);c.beginPath();c.moveTo(x,y);for(let k=0;k<9;k++){a+=rr2(-.5,.5);x+=Math.cos(a)*22;y+=Math.sin(a)*22;c.lineTo(x,y)}c.stroke()}}));
  const lmat=new THREE.MeshPhysicalMaterial({map:ice,...PBR.derive(ice.image,l=>[l,1,.08+Math.max(0,l-.62)*1.3,0],2.2),clearcoat:.7,clearcoatRoughness:.05,envMapIntensity:1.3});for(const LAKE of LAKES){if(LAKE.w)continue;const lg=new THREE.CircleGeometry(LAKE.r+12,64);lg.rotateX(-Math.PI/2);const u=lg.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*7,u.getY(i)*7);
  const lm=new THREE.Mesh(lg,lmat);lm.position.set(LAKE.x,LAKE.y,LAKE.z);lm.receiveShadow=true;sc.add(lm)}}

// tiles a photo over a canvas
function buildRoads(sc){
  // road surfaces are baked: snowy asphalt, cleared asphalt with cracks and patches, rutted track, junction
  const RM=i=>{const n=AS.image('rd'+i+'n.webp',{srgb:false}),r=AS.image('rd'+i+'r.webp',{srgb:false});return{map:AS.image('rd'+i+'d.webp',{keep:1024}),normalMap:n,aoMap:r,roughnessMap:r,metalnessMap:r,roughness:1,metalness:1}},base={transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2};
  W.roads=[];const mats=[0,1,2].map(i=>PBR.wet(new THREE.MeshStandardMaterial({...RM(i),...base,envMapIntensity:i?1:1.1}))),mat=W.roadMat=mats[0];
  const ribbon=(pts,w,closed,flat,ord,kind=0)=>{const n=pts.length;for(let s=0;s<(closed?n:n-1);s+=36){const p=[],nr=[],u=[],ix=[];let k=0;
      for(let q=s;q<=Math.min(s+36,closed?n:n-1);q++){const a=pts[(q-1+n)%n],b=pts[(q+1)%n],c=pts[q%n],A=closed||q>0?a:c,B=closed||q<n-1?b:c;let dx=B[0]-A[0],dz=B[1]-A[1];const l=Math.hypot(dx,dz);dx/=l;dz/=l;
        for(let e=0;e<=4;e++){const o=(e/4-.5)*w,x=c[0]+dz*o,z=c[1]-dx*o;p.push(x,flat!==false?flat+.02:baseH(x,z)+.02,z);nr.push(0,1,0);u.push(e/4,q*5/20)}
        if(k)for(let e=0;e<4;e++){const i=k*5+e;ix.push(i-5,i,i-4,i-4,i,i+1)}k++}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nr,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
      const nn=g.attributes.normal;if(nn.getY(0)<0){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i];a[i]=a[i+1];a[i+1]=t}g.computeVertexNormals()}
      const m=new THREE.Mesh(g,mats[kind]);m.receiveShadow=true;m.renderOrder=ord;g.computeBoundingSphere();W.chunks.push({o:m,x:g.boundingSphere.center.x,z:g.boundingSphere.center.z,far:900});W.roads.push(m);sc.add(m)}};
  ROADS.forEach((r,i)=>ribbon(r.p,r.w+2.5,r.closed,false,1+(i===0?.5:0)-(r.kind===2?.2:0),r.kind||0));
  TOWNS.forEach((T,q)=>{const m=Math.round(T.half*2/5.054);for(let i=-T.n;i<=T.n;i++)for(const v of[0,1]){const a=[];for(let s=0;s<=m;s++){const e=-T.half+s*T.half*2/m;a.push(v?[T.x+i*T.step,T.z+e]:[T.x+e,T.z+i*T.step])}ribbon(a,15.5,false,T.y,1.2+v*.1,q)}});
  TOWNS.forEach((T,q)=>{const cm=PBR.wet(mats[q].clone());Object.assign(cm,RM(3));const c=2*T.n+1,im=new THREE.InstancedMesh(new THREE.PlaneGeometry(15,15).rotateX(-Math.PI/2),cm,c*c);let k=0;const M=new THREE.Matrix4();for(let i=-T.n;i<=T.n;i++)for(let j=-T.n;j<=T.n;j++)im.setMatrixAt(k++,M.makeTranslation(T.x+i*T.step,T.y+.03,T.z+j*T.step));im.renderOrder=2;im.receiveShadow=true;im.computeBoundingSphere();W.roads.push(im);sc.add(im)})}

function treeGeo(v){const b=new Builder(),n=TOUCH?7:11,L=v?6:5,H=v?9.5:7;b.add('t',new THREE.CylinderGeometry(.12,.24,H*.3,7),0x3d3029,0,H*.13,0);
  for(let l=0;l<L;l++){const t=l/L,y=H*(.14+t*.72),r=(v?1.75:2.1)*(1-t*.8),h=H*.3*(1-t*.35),a0=l*1.3;
    for(let i=0;i<n*2;i++){const a=a0+i*Math.PI/n,c=a0+(i+1)*Math.PI/n,ra=r*(i%2?1.06:.72),rc=r*(i%2?.72:1.06),ya=y-(i%2?.2:0)*r,yc=y-(i%2?0:.2)*r;
      const A=[Math.cos(a)*ra,ya,Math.sin(a)*ra],C=[Math.cos(c)*rc,yc,Math.sin(c)*rc],T=[0,y+h,0],m=(p,q,k)=>p.map((e,j)=>lerp(e,q[j],k)),A1=m(A,T,.34),C1=m(C,T,.34),w=(i*7+l*5)%5;
      const s1=w<3?0xe9f0f8:0x3f5a50,s2=w<4?0xf4f8fd:0x56736a;b.quad('t',A,A1,C1,C,s1);b.tri('t',A1,T,C1,s2);b.tri('t',A,C,[0,y+h*.18,0],0x1f322d)}}
  return b.geo('t',25)}
function buildForest(sc){
  const mat=W.treeMat=PBR.sway(new THREE.MeshStandardMaterial({map:foliageAtlas(),alphaTest:.42,vertexColors:true,roughness:.95,side:THREE.DoubleSide,envMapIntensity:.6})),stone=W.stone=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),gs=[pineCards(0),pineCards(1)];
  const rb=new Builder(),rg=new THREE.IcosahedronGeometry(1,1),rp=rg.attributes.position;for(let i=0;i<rp.count;i++){const x=rp.getX(i),y=rp.getY(i),z=rp.getZ(i),q=1+noise(x*1.7+4,z*1.7+y)*.45;rp.setXYZ(i,x*q,y*q*.75,z*q)}
  for(let i=0;i<rp.count;i+=3){const P=k=>[rp.getX(i+k),rp.getY(i+k),rp.getZ(i+k)],y=(P(0)[1]+P(1)[1]+P(2)[1])/3;rb.tri('r',P(0),P(1),P(2),y>.25?0x6f7462:0x5d5f5c)}
  gs.push(rb.geo('r',20));gs.push(leafCards(1),leafCards(0));W.treeG=gs;
  // park trees inside the towns
  const L=[[],[],[],[],[]];for(let i=0;i<26;i++){const x=135+rr2(-32,32),z=-45+rr2(-32,32);if((Math.abs(x-135)>7||Math.abs(z+45)>7)&&Math.hypot(x-135,z+45)>19)L[i%2].push([x,z,rr2(.6,1)])}W.cityTrees.forEach(([x,z],i)=>L[i%4?3:4].push([x,z,rr2(.7,1.05)]));
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=V3(0,1,0);L.forEach((a,k)=>{if(!a.length)return;const im=new THREE.InstancedMesh(gs[k],mat,a.length);a.forEach(([x,z,s],i)=>{im.setMatrixAt(i,M.compose(V3(x,ground(x,z)-.1,z),Q.setFromAxisAngle(U,rnd()*6.3),V3(s,s,s)));if(k!==4)addCirc(x,z,.35)});im.castShadow=im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);W.chunks.push({o:im,x:im.boundingSphere.center.x,z:im.boundingSphere.center.z,far:700})})}
// Broadleaf tree (1) or bush (0): clumps of leaves over a branching trunk
function leafTree(big){const b=new Builder(),r=localRnd(big?5:9),R1=(a,c)=>a+(c-a)*r(),blob=(x,y,z,s,c)=>{const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),q=1+noise(X*2.3+x*3,Z*2.3+Y*2+y)*.55;p.setXYZ(i,X*q,Y*q*.82,Z*q)}b.add('t',g,c,x,y,z,0,0,0,s,s,s)};
  if(big){b.tube('t',0x4a3a2c,[0,-.3,0],[.1,2.6,.05],.26,.17);for(let i=0;i<4;i++){const a=i*1.6;b.tube('t',0x4a3a2c,[.1,2.3,.05],[Math.cos(a)*1.3,4.1,Math.sin(a)*1.3],.12,.05)}for(let i=0;i<(TOUCH?7:11);i++){const a=i*2.4,q=i<2?.2:R1(.9,1.75);blob(Math.cos(a)*q,R1(3.5,6),Math.sin(a)*q,R1(.95,1.5),[0x3d5a24,0x4c6b2b,0x5a7430,0x34501f][i%4])}}
  else for(let i=0;i<3;i++)blob(R1(-.6,.6),R1(.25,.6),R1(-.6,.6),R1(.45,.75),[0x45602a,0x55702f,0x3a5422][i]);return b.geo('t',35)}

const along=(P,i,off)=>{const n=P.length,a=P[(i-1+n)%n],c=P[(i+1)%n],p=P[(i+n)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/l,dz=(c[1]-a[1])/l;return[p[0]+dz*off,p[1]-dx*off,Math.atan2(-dz*off,dx*off),Math.atan2(dx,dz)]};
const CITY2=Math.round(LOOP.length*7.9/12);
const SIGNS=['Tea & Snacks','Mechanic','Woollens','Book House','Sweets','Shoe Store','Dhaba','Pharmacy','Tunnel','Fuel & Snacks','Service Centre','City Parking','Alpine Hotel'];
function buildTown(sc){
  const F=[],E=[];
  // Facades are baked from modelled walls (see assets/CREDITS.md): colour, normal, occlusion/roughness/metal and lit windows.
  // [file, metres across, metres up, bays across]
  const STY=[['f0',12,12.8,4],['f1',12,12.8,4],['f2',12,12.8,4],['fs',12,3.5,4],['f6',21,25.6,14],['f3',19.2,19.2,6],['f4',19.2,19.2,6],['f5',19.2,19.2,6]];
  STY.forEach(([f],k)=>{const r=AS.image(f+'r.webp',{srgb:false}),m=new THREE.MeshStandardMaterial({map:AS.image(f+'d.webp',{keep:1024}),normalMap:AS.image(f+'n.webp',{srgb:false}),aoMap:r,roughnessMap:r,metalnessMap:r,roughness:1,metalness:1,emissiveMap:AS.image(f+'e.webp'),emissive:0xffffff,emissiveIntensity:.9,vertexColors:true,envMapIntensity:1.35,normalScale:new THREE.Vector2(1.25,1.25)});if(k===3)PBR.rooms(m);F.push(m);E.push({p:[],n:[],u:[],c:[],i:[]})});
  const col=new THREE.Color();
  const wall=(k,x,z,w,d,y0,y1,c,us,vs,ry=0)=>{const RC=Math.cos(ry),RS=Math.sin(ry),o=E[k],P=[[x+w/2,z-d/2,x-w/2,z-d/2,0,-1,w],[x-w/2,z+d/2,x+w/2,z+d/2,0,1,w],[x-w/2,z-d/2,x-w/2,z+d/2,-1,0,d],[x+w/2,z+d/2,x+w/2,z-d/2,1,0,d]],[,US,VS,BAY]=STY[k],u0=(rnd()*BAY|0)/BAY;us=US;vs=VS;col.set(c);
    for(const[ax0,az0,bx0,bz0,nx0,nz0,l]of P){const T=(a,b)=>[x+(a-x)*RC+(b-z)*RS,z-(a-x)*RS+(b-z)*RC],[ax,az]=T(ax0,az0),[bx,bz]=T(bx0,bz0),nx=nx0*RC+nz0*RS,nz=nz0*RC-nx0*RS;const b=o.p.length/3,U=Math.max(1,Math.round(l/us*BAY))/BAY,V=(y1-y0)/vs;o.p.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y1,az);for(let i=0;i<4;i++){o.n.push(nx,0,nz);o.c.push(col.r,col.g,col.b)}o.u.push(u0,1,u0+U,1,u0+U,1+V,u0,1+V);o.i.push(b,b+1,b+2,b,b+2,b+3)}};
  // the room behind the glass matches the sign: whole texture repeats carry its number
  const ROOM=[7,4,6,3,1,6,7,0],shop=s=>{const u=E[3].u;for(let i=u.length-32;i<u.length;i+=2)u[i]+=4*(ROOM[s]+1);return s};
  // places on the walls for instanced sills, air conditioners and balconies
  W.sl=[];W.signs=[];const slots=(x,z,w,d,y0,h,ry)=>{const c=Math.cos(ry),s=Math.sin(ry),fl=Math.round((h-y0)/3.2);for(const[ox,oz,a,l]of[[0,d/2,0,w],[0,-d/2,Math.PI,w],[w/2,0,Math.PI/2,d],[-w/2,0,-Math.PI/2,d]]){const n=Math.max(1,Math.round(l/3)),st=l/n;for(let i=0;i<n;i++)for(let f=0;f<fl;f++){const t=(i-(n-1)/2)*st,px=ox+Math.cos(a)*t,pz=oz-Math.sin(a)*t;W.sl.push([x+px*c+pz*s,y0+f*3.2,z-px*s+pz*c,a+ry])}}};
  const b=new Builder(),WC=[0xffc9a4,0xfff0cc,0xc4e0f0,0xffa890,0xffffff,0xdcebc4,0xffd9d2,0xbfd0e6],SN=0xa4abae,sg=[];
  W.blocks=[];for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){const cx=i*90+45,cz=j*90+45;b.box('p',0xffffff,cx,.02,cz,76,.2,76);b.box('p',0xffffff,cx,.05,cz,71,.18,71);W.blocks.push([cx,.12,cz,38]);
    if(i===0&&j===0){W.show=[cx,cz];continue}if(i===1&&j===-1)continue;
    for(let p=-1;p<=1;p++)for(let q=-1;q<=1;q++){if(!p&&!q)continue;const w=rr2(17,21.5),d=rr2(17,21.5),x=cx+p*(35-w/2),z=cz+q*(35-d/2),fl=2+(rnd()*rnd()*7|0),h=3.6+fl*3.2,k=rnd()*3|0;
      wall(3,x,z,w-.5,d-.5,.1,3.6,0xffffff,12,3.5);wall(k,x,z,w,d,3.6,h,k===0?WC[rnd()*8|0]:0xffffff,12,12.8);slots(x,z,w,d,3.6,h,0);
      b.box('g',0xaab2ba,x,3.62,z,w+1.1,.16,d+1.1);b.box('g',SN,x,3.78,z,w+1,.18,d+1);b.box('g',0x8a929a,x,h+.1,z,w+.5,.5,d+.5);b.box('g',SN,x,h+.48,z,w+.3,.42,d+.3);
      if(rnd()<.6){const tx=x+rr2(-5,5),tz=z+rr2(-5,5);b.add('g',new THREE.CylinderGeometry(1,1.05,1.7,14),0x22272c,tx,h+1.5,tz);b.add('g',new THREE.CylinderGeometry(1,1.02,.25,14),SN,tx,h+2.45,tz)}
      if(rnd()<.5)b.box('g',0x7c858d,x+rr2(-4,4),h+1.2,z+rr2(-4,4),2.2,1.6,1.8);
      addBox(x,z,w/2,d/2);W.noT=1;const s=shop(rnd()*8|0);if(q)sg.push([x,z+q*(d/2+.58),q>0?0:Math.PI,s,Math.min(w*.5,9)]);else sg.push([x+p*(w/2+.58),z,p*Math.PI/2,s,Math.min(d*.5,9)])}}
  // second city: tall blocks lining the highway
  for(let i=-9;i<=9;i++)for(const s of[1,-1]){if(Math.abs(i)===4)continue;const w=rr2(19,23),d=rr2(15,18),q=along(LOOP,CITY2+i*5,s*(13.5+d/2)),[x,z,ry]=q,y=Math.min(ground(x,z),ground(...along(LOOP,CITY2+i*5,s*8)))-.1,fl=2+(rnd()*7|0),h=y+3.6+fl*3.2,T=new THREE.Matrix4().compose(V3(x,0,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(1,1,1));
    const B=(col,px,py,pz,sx,sy,sz)=>b.addM('g',Builder.unit,col,new THREE.Matrix4().compose(V3(px,py,pz),new THREE.Quaternion(),V3(sx,sy,sz)).premultiply(T));
    B(0x8a929a,0,y-1.5,0,w+.4,3.4,d+.4);B(0xb9c3cd,0,y+.02,0,w+2.2,.24,d+5);wall(3,x,z,w-.5,d-.5,y,y+3.6,0xffffff,12,3.5,ry);{const k=rnd()*3|0;wall(k,x,z,w,d,y+3.6,h,k===0?WC[rnd()*8|0]:0xffffff,12,12.8,ry);slots(x,z,w,d,y+3.6,h,ry)};
    B(0xaab2ba,0,y+3.62,0,w+1.1,.16,d+1.1);B(SN,0,y+3.78,0,w+1,.18,d+1);B(0x8a929a,0,h+.1,0,w+.5,.5,d+.5);B(SN,0,h+.48,0,w+.3,.42,d+.3);if(rnd()<.6)B(0x22272c,rr2(-4,4),h+1.4,rr2(-3,3),2,1.7,2);
    addBox(x,z,w/2,d/2,ry);sg.push([x+Math.sin(ry)*(d/2+.58),z+Math.cos(ry)*(d/2+.58),ry,shop(rnd()*8|0),9,y+4.5])}
  W.wall=wall;W.slots=slots;W.shop=shop;W.flush=far=>{E.forEach((o,k)=>{if(!o.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setIndex(o.i);g.computeBoundingSphere();const m=new THREE.Mesh(g,F[k]);m.castShadow=m.receiveShadow=true;sc.add(m);const c=g.boundingSphere;W.chunks.push({o:m,x:c.center.x,z:c.center.z,far:far});for(const q of['p','n','u','c','i'])o[q]=[]})};W.flush(1700);W.face=F;
  // signs
  const SC=['#9c2b1f','#1d4d72','#7a3a63','#1f5c46','#b1541a','#38424c','#8d1f33','#e8edf1','#2f3a42','#c8401f','#1f5f9c','#234a86','#6a3a22'];
  const st=tex(cv(1024,2048,c=>{c.textAlign='center';c.textBaseline='middle';SIGNS.forEach((s,i)=>{c.fillStyle=SC[i]||'#333';c.fillRect(0,i*128,1024,128);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=5;c.strokeRect(9,i*128+9,1006,110);c.fillStyle=i===7?'#b01c22':'#fff4dc';c.font='700 78px Mukta,"Noto Sans Devanagari",sans-serif';c.fillText(s,512,i*128+70)})}),true,false);
  const sp=[],su=[],sn=[],si=[];const sign=(x,y,z,ry,s,w,h=1.1)=>{W.signs.push([x,y,z,ry,w,h,s]);const c=Math.cos(ry),q=Math.sin(ry),k=sp.length/3;for(const[a,e]of[[-1,-1],[1,-1],[1,1],[-1,1]]){sp.push(x+c*a*w/2,y+e*h/2,z-q*a*w/2);sn.push(q,0,c);su.push((a+1)/2,1-(s+(1-e)/2)/16)}si.push(k,k+1,k+2,k,k+2,k+3)};
  sg.forEach(q=>sign(q[0],q[5]||4.5,q[1],q[2],q[3],q[4]));W.sign=sign;
  W.finishSigns=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(sn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(su,2));g.setIndex(si);sc.add(new THREE.Mesh(g,W.signMat=new THREE.MeshStandardMaterial({map:st,emissiveMap:st,emissive:0xffffff,emissiveIntensity:.35,roughness:.6,side:THREE.DoubleSide})))};
  W.b=b;
  // lamps
  for(let i=-2;i<=2;i++)for(let s=-165;s<=165;s+=30)if(Math.abs(s%90)>9){const sd=(Math.round((s+165)/30)%2)*2-1;W.lamps.push([i*90+sd*7.6,s,sd>0?Math.PI:0],[s,i*90+sd*7.6,sd>0?Math.PI/2:-Math.PI/2])}
}
// Kerb stones, painted in alternating bands, round every block
function kerbs(sc){for(const R of[38,48]){const L=W.blocks.filter(q=>q[3]===R);if(!L.length)continue;const b=new Builder();for(let s=0;s<4;s++){const a=s*Math.PI/2,c=Math.cos(a),q=Math.sin(a);for(let i=-R+1.2;i<R-1;i+=1.2){const x=i+.6,z=R+.02,T=(px,pz)=>[px*c+pz*q,-px*q+pz*c],p=T(x,z);b.box('k',Math.round(i/1.2)&1?0xe6e2d6:0x2b2d30,p[0],-.02,p[1],s%2?.24:1.16,.22,s%2?1.16:.24)}}const im=new THREE.InstancedMesh(b.geo('k'),PBR.world(new THREE.MeshStandardMaterial({vertexColors:true}),'ac',2,{snow:R===38?.5:0,gain:1.5}),L.length),M=new THREE.Matrix4();L.forEach((q,i)=>im.setMatrixAt(i,M.makeTranslation(q[0],q[1],q[2])));im.receiveShadow=true;im.userData.cut=[R*2+6,210];im.geometry=W.skin(im.geometry,R);sc.add(im)}}
function buildOutside(sc){const b=W.b;
  // village by the loop, dhaba, cabins on the pass, hill temple
  W.along=along;
  const vi=Math.round(LOOP.length*4.4/12);W.village=LOOP[vi];for(let k=-6;k<=6;k++)for(const s of[1,-1]){if(rnd()<.12)continue;const q=along(LOOP,vi+k*4,s*rr2(17,21));house(b,q[0],q[1],q[2],{w:rr2(7,9.5),d:rr2(8,11)})}
  const di=Math.round(LOOP.length*10.5/12),q=along(LOOP,di,-20);W.dhaba=LOOP[di];house(b,q[0],q[1],q[2],{w:15,d:10,h:3.8,c:0xb1541a});W.sign(q[0]+Math.sin(q[2])*5.4,ground(q[0],q[1])+4.1,q[1]+Math.cos(q[2])*5.4,q[2],6,9,1.3);
  for(const f of[.12,.2,.34,.5,.68,.8,.9]){const e=along(PASS,Math.round(PASS.length*f),(rnd()<.5?1:-1)*18);house(b,e[0],e[1],e[2])}
  const tp=along(PASS,Math.round(PASS.length*.47),-26);W.temple=PASS[Math.round(PASS.length*.47)];{const[x,z]=tp,y=ground(x,z)-.5;b.box('g',0x9d8f86,x,y+.7,z,13,1.6,13);b.box('g',0xe3cfb4,x,y+3.4,z,7,4.2,7);for(let i=0;i<9;i++){const w=7.2-i*i*.075-i*.12;b.box('g',i%2?0xd98d4c:0xe6b67c,x,y+5.8+i*.85,z,w,.86,w)}b.ball('g',0xe0a53c,x,y+13.6,z,.8,.9,.8);b.tube('g',0x6c4a2c,[x,y+13,z],[x,y+17.4,z],.06);b.tri('g',[x,y+17.3,z],[x+2.2,y+16.7,z],[x,y+16.1,z],0xf07a1c);b.tri('g',[x,y+17.3,z],[x,y+16.1,z],[x+2.2,y+16.7,z],0xf07a1c);b.box('g',0xd9c3a2,x,y+5.6,z,7.7,.22,7.7);b.box('win',0xffffff,x+Math.sin(tp[2])*3.52,y+2.9,z+Math.cos(tp[2])*3.52,1.9,2.7,1.9);addBox(x,z,6.5,6.5);W.templePos=[x,y,z]}
  const gM=new THREE.Mesh(b.geo('g',20),PBR.triplanar(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),PBR.plank,.32,.75,'(1.-smoothstep(.3,.42,vColor.g))'));gM.castShadow=gM.receiveShadow=true;sc.add(gM);
  {const m=new THREE.Mesh(b.geo('p',20),W.paveMat=PBR.world(new THREE.MeshStandardMaterial({vertexColors:true}),'pv',3.4,{}));m.receiveShadow=true;sc.add(m)}kerbs(sc);
  sc.add(new THREE.Mesh(b.geo('win',20),W.winMat));W.finishSigns();
  for(const[P,n,o]of[[LOOP,vi,6.5],[LOOP,CITY2,6.5]])for(let k=-44;k<=44;k+=8){const e=along(P,n+k,o+1);W.lamps.push([e[0],e[1],e[2]-Math.PI/2])}{const e=along(LOOP,di-4,-8);W.lamps.push([e[0],e[1],e[2]-Math.PI/2])}
  // lamp posts
  const lb=new Builder();lb.tube('l',0x2c343b,[0,0,0],[0,6.6,0],.11,.07);lb.tube('l',0x2c343b,[0,6.5,0],[1.7,6.9,0],.05);lb.box('l',0x2c343b,1.9,6.92,0,.75,.12,.3);lb.box('l',0x39424a,1.9,7.01,0,.75,.05,.32);lb.box('h',0xffffff,1.9,6.85,0,.6,.04,.22);
  const n=W.lamps.length,im=new THREE.InstancedMesh(lb.geo('l'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),n),ih=new THREE.InstancedMesh(lb.geo('h'),W.lampMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffc27a,emissiveIntensity:2}),n);
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(17,17).rotateX(-Math.PI/2),W.poolMat=new THREE.MeshBasicMaterial({map:radial(),color:0xffb469,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}),n);pool.renderOrder=4;
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),U=V3(0,1,0);W.glowPos=[];W.lamps.forEach(([x,z,a],i)=>{const y=ground(x,z);M.compose(V3(x,y-.1,z),Q.setFromAxisAngle(U,a),V3(1,1,1));im.setMatrixAt(i,M);ih.setMatrixAt(i,M);const lx=x+Math.cos(a)*1.9,lz=z-Math.sin(a)*1.9;W.glowPos.push(lx,y+6.75,lz);{const e=inTown(lx,lz)?0:4,nx=e?(ground(lx-e,lz)-ground(lx+e,lz))/8:0,nz=e?(ground(lx,lz-e)-ground(lx,lz+e))/8:0;pool.setMatrixAt(i,M.compose(V3(lx,ground(lx,lz)+(e?.2:.12),lz),new THREE.Quaternion().setFromUnitVectors(U,V3(nx,1,nz).normalize()),V3(1,1,1)))};addCirc(x,z,.14)});im.castShadow=true;[im,ih,pool].forEach((o,i)=>{o.userData.cut=[i===1?420:300,i===2?260:i?520:330];sc.add(o)});
  // reflector posts
  const pb=new Builder();pb.box('p',0xe9eef2,0,.5,0,.12,1.1,.1);pb.box('p',0xd23b22,0,.86,0,.13,.16,.11);pb.box('p',0xf6faff,0,1.08,0,.15,.08,.13);const ps=[];for(const P of[LOOP,PASS])for(let i=3;i<P.length-3;i+=6)for(const s of[1,-1]){const e=along(P,i,s*7.2);if(sample(DG,e[0],e[1])>5.6)ps.push(e)}
  const pi=new THREE.InstancedMesh(pb.geo('p'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),ps.length);ps.forEach((e,i)=>pi.setMatrixAt(i,M.compose(V3(e[0],ground(e[0],e[1]),e[1]),Q.setFromAxisAngle(U,e[3]),V3(1,1,1))));pi.userData.cut=[200,190,1];sc.add(pi);
  // thousands of small copies, each kind drawn in one call
  {const D=new THREE.Object3D(),inst=(g,mt,all,sh,big)=>{const cells=new Map();all.forEach(q=>{const k=Math.floor(q[0]/190)+'/'+Math.floor(q[2]/190);cells.has(k)?cells.get(k).push(q):cells.set(k,[q])});W.copies=(W.copies||0)+all.length;for(const list of cells.values()){const im=new THREE.InstancedMesh(g,mt,list.length);list.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,q[3]||0,0);D.scale.set(q[4]||1,q[5]||1,q[6]||1);D.updateMatrix();im.setMatrixAt(i,D.matrix);if(q[7])im.setColorAt(i,Builder.col(q[7]))});im.castShadow=!!sh;im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);W.chunks.push({o:im,x:im.boundingSphere.center.x,z:im.boundingSphere.center.z,far:big?520:TOUCH?200:380});if(!big)W.small.push(im)}return mt};W.small=[];
   const vm=()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.75}),pick=(p)=>W.sl.filter(()=>rnd()<p),off=(q,o,dy)=>[q[0]+Math.sin(q[3])*o,q[1]+dy,q[2]+Math.cos(q[3])*o,q[3]];
   const sb=new Builder();sb.box('i',0xd9d6d0,0,0,0,2.1,.12,.34);sb.box('i',0xf4f8fd,0,.09,.02,2.05,.08,.3);inst(sb.geo('i'),vm(),pick(TOUCH?.55:1).map(q=>off(q,.12,.62)));
   W.acs=pick(.2).map(q=>off(q,.27,.24));
   const bb=new Builder();bb.box('i',0xb3b0aa,0,0,0,2.7,.14,1.1);bb.box('i',0xf4f8fd,0,.09,0,2.6,.06,1);for(let i=0;i<=9;i++)bb.box('i',0x2c3238,-1.3+i*.289,.5,.5,.035,.95,.035);for(const e of[-1.3,1.3])for(let i=0;i<3;i++)bb.box('i',0x2c3238,e,.5,-.3+i*.35,.035,.95,.035);bb.box('i',0x2c3238,0,.98,.5,2.65,.05,.06);inst(bb.geo('i'),vm(),pick(.1).map(q=>off(q,.55,.1)),!TOUCH);
   const bo=new Builder();bo.add('i',new THREE.CylinderGeometry(.09,.11,.9,10),0x2a3036,0,.45,0);bo.add('i',new THREE.CylinderGeometry(.1,.1,.1,10),0xe8b23a,0,.72,0);bo.add('i',new THREE.CylinderGeometry(.05,.11,.07,10),0xf4f8fd,0,.93,0);const bl=[];for(const T of TOWNS)for(let i=-T.n;i<=T.n;i++)for(let s=-T.lim+8;s<=T.lim-8;s+=5.4)if(Math.abs(((s%T.step)+T.step)%T.step-T.step/2)<T.step/2-11)for(const e of[1,-1])if(Math.abs(i*T.step+e*7.35)<T.lim+1&&!(T.x===0&&Math.hypot(s-22,1)<9)){bl.push([T.x+i*T.step+e*7.35,T.y+.1,T.z+s],[T.x+s,T.y+.1,T.z+i*T.step+e*7.35])}inst(bo.geo('i'),vm(),bl);
   // overhead gantries with signal heads
   const gb=new Builder();for(const e of[-8.2,8.2]){gb.box('i',0x3a4248,e,3.4,0,.3,6.8,.3);gb.box('i',0x7a3d1c,e,.35,0,.34,.5,.34)}gb.box('i',0x3a4248,0,6.6,.3,16.7,.12,.12);gb.box('i',0x3a4248,0,7.2,.3,16.7,.12,.12);for(let i=0;i<14;i++)gb.box('i',0x4b545b,-7.8+i*1.2,6.9,.3,.07,.75,.07,0,0,i%2?.7:-.7);gb.box('i',0xf4f8fd,0,7.3,.3,16.7,.08,.2);for(const e of[-5,-2,2,5])gb.box('i',0x14181b,e,6,.3,.42,1.15,.3);
   const gl=[];for(const a of[-90,0,90])for(const e of[-1,1]){gl.push([a,0,e*138,e>0?0:Math.PI]);gl.push([e*138,0,a,e>0?Math.PI/2:-Math.PI/2])}inst(gb.geo('i'),vm(),gl,1,1);
   const lb2=new Builder();for(const e of[-5,-2,2,5])for(const s of[1,-1])lb2.add('i',new THREE.CylinderGeometry(.13,.13,.04,16),0xffffff,e,5.68,.3+s*.16,Math.PI/2);W.gsig=[0,1].map(ax=>{const m=new THREE.MeshBasicMaterial();inst(lb2.geo('i'),m,gl.filter((q,i)=>i%2===ax),0,1);return m});
   // neon tubes round every shop sign
   const nb=new Builder();for(const e of[1,-1]){nb.box('i',0xffffff,0,e*.5,.03,1,.055,.05);nb.box('i',0xffffff,e*.5,0,.03,.0075,1,.05)}const NC=[0xffb02e,0x34d6ff,0xff4fa0,0x57ffb0,0xffb02e,0xb06bff,0xff5a36,0x34d6ff];
   W.neon=inst(nb.geo('i'),new THREE.MeshBasicMaterial({color:0xffffff}),W.signs.map(q=>[q[0],q[1],q[2],q[3],q[4],q[5],1,NC[q[6]]]),0,1)}
  { // rails, field fences
    const D=new THREE.Object3D(),many=(g,mt,L,far)=>{const cells=new Map();L.forEach(q=>{const k=Math.floor(q[0]/240)+'/'+Math.floor(q[2]/240);cells.has(k)?cells.get(k).push(q):cells.set(k,[q])});W.copies+=L.length;for(const c of cells.values()){const im=new THREE.InstancedMesh(g,mt,c.length);c.forEach((q,i)=>{D.position.set(q[0],q[1],q[2]);D.rotation.set(0,q[3],0);D.scale.set(1,1,1);D.updateMatrix();im.setMatrixAt(i,D.matrix)});im.receiveShadow=true;im.computeBoundingSphere();sc.add(im);W.small.push(im);W.chunks.push({o:im,x:im.boundingSphere.center.x,z:im.boundingSphere.center.z,far})}},vm=()=>PBR.trim(new THREE.MeshStandardMaterial({vertexColors:true}));
    const g=new Builder();g.box('i',0xa9b1b7,0,.72,0,.07,.3,5.15);g.box('i',0x7e878d,0,.72,0,.12,.1,5.15);g.box('i',0x8d959b,0,.35,0,.12,.95,.12);g.box('i',0xd23b22,.02,.95,0,.1,.12,.1);many(g.geo('i'),vm(),W.rails,420);
    const f=new Builder();f.box('i',0x5d4a38,0,.6,0,.14,1.3,.14);f.box('i',0x6b5642,0,.95,0,.06,.13,5.1);f.box('i',0x6b5642,0,.5,0,.06,.13,5.1);many(f.geo('i'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),W.fences,300)}
  // light shafts under the street lamps after dark
  {const g=new THREE.CylinderGeometry(.25,3.6,6.6,18,1,true);g.translate(0,-3.3,0);const n=W.glowPos.length/3,im=W.cones=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{k:{value:.2}},vertexShader:'varying float h;varying vec3 n,e;void main(){h=-position.y/6.6;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float k;varying float h;varying vec3 n,e;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),1.8)*pow(max(1.-h,0.),1.5)*smoothstep(1.,4.,length(e));gl_FragColor=vec4(vec3(1.,.72,.42)*a*k,1.);}'}),n);const Mx=new THREE.Matrix4();for(let i=0;i<n;i++)im.setMatrixAt(i,Mx.makeTranslation(W.glowPos[i*3],W.glowPos[i*3+1],W.glowPos[i*3+2]));im.frustumCulled=false;im.renderOrder=16;sc.add(im)}
  // snowman in the park
  const s=new Builder();[[.9,.75],[.62,2],[.42,2.85]].forEach(([r,y])=>s.ball('s',0xf6f9fe,0,y,0,r,r*.95,r));s.add('s',new THREE.ConeGeometry(.07,.5,8),0xe8772a,0,2.88,.6,Math.PI/2);for(const e of[1,-1]){s.ball('s',0x14171a,e*.15,3,.37,.05,.05,.04);s.tube('s',0x3d2b20,[e*.5,2.1,0],[e*1.35,2.7,.1],.035)}s.add('s',new THREE.TorusGeometry(.42,.11,8,20),0xb3141c,0,2.46,0,Math.PI/2);s.add('s',new THREE.CylinderGeometry(.3,.3,.45,16),0x1b1e22,0,3.4,0);s.add('s',new THREE.CylinderGeometry(.48,.48,.06,16),0x1b1e22,0,3.2,0);
  const sm=new THREE.Mesh(s.geo('s'),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}));sm.position.set(129.4,.1,-37.6);sm.rotation.y=-.6;sm.castShadow=true;sc.add(sm);addCirc(129.4,-37.6,1)}

// Sky keyframes by sun height; everything in between is blended.
const KEY=[
 {e:-.24,top:[.02,.04,.09],hor:[.1,.14,.21],sun:0x9fbdf0,si:0,hs:0x4b6595,hg:0x3a4560,hi:.62,ex:1.1,den:.0018,lit:1.5,env:.4,k:0,dk:1},
 {e:-.06,top:[.09,.12,.27],hor:[.42,.35,.47],sun:0xff7a48,si:0,hs:0x7584bb,hg:0x5a566a,hi:.8,ex:1,den:.0016,lit:1.4,env:.5,k:1.1,dk:.7},
 {e:.1,top:[.2,.28,.45],hor:[.6,.6,.69],sun:0xffa05e,si:2.6,hs:0xa3b3d2,hg:0x85806c,hi:1.1,ex:.98,den:.0012,lit:.95,env:.8,k:1.15,dk:.35},
 {e:.42,top:[.2,.44,.78],hor:[.74,.85,.95],sun:0xffe9c6,si:3.9,hs:0xb9d2f0,hg:0x8f9272,hi:1.2,ex:.84,den:.00062,lit:.12,env:1,k:.4,dk:0}];
function buildSky(sc){
  const m=W.sky=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},night:{value:0},fk:W.fk,cloud:W.cloud,up:{value:1},moonD:{value:V3(0,1,0)},sunD:W.sunD,sunK:W.sunK},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:`varying vec3 d;uniform vec3 top,hor;uniform float night,up,cloud,fk;uniform vec3 moonD;${FOGF}
    float h1(float n){return fract(sin(n*127.1)*43758.5);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float h2(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float ridge(float a,float f,float s){float r=0.,w=.5;for(int i=0;i<5;i++){r+=w*abs(n1(a*f+s)*2.-1.);f*=2.1;w*=.5;}return 1.-r;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 hz=fogTint(hor,normalize(vec3(v.x,max(v.y,.02),v.z)));vec3 c=mix(hz,top,pow(smoothstep(0.,.75,y),.62));
      vec2 q=v.xz/(y+.16);float cl=n2(q*1.1)*.55+n2(q*2.6+4.)*.28+n2(q*6.)*.17;c=mix(c,mix(hz,vec3(1.)*dot(hz,vec3(.36)),.35),smoothstep(mix(.62,.1,cloud),mix(.95,.6,cloud),cl)*smoothstep(.02,.25,y)*mix(.35,.97,cloud));float ov=smoothstep(.55,1.,cloud);{vec3 gy=vec3(dot(mix(hz,top,.3),vec3(.33)))*vec3(.93,.98,1.05);c=mix(c,gy*(.84+.3*cl),ov*.8*smoothstep(-.02,.22,y));}
      float s=max(dot(v,sunD),0.),mo=max(dot(v,moonD),0.);c+=(vec3(.42,.25,.11)*pow(s,24.)*(.4+sunK*.6)+vec3(.9,.7,.48)*smoothstep(.9988,.9995,s)*.8)*up*(1.-ov*.96);c+=(vec3(.1,.13,.2)*pow(mo,24.)+vec3(.75,.82,.95)*smoothstep(.9990,.9994,mo)*.85)*night*(1.-ov);
      c+=(1.-ov)*night*step(.9975,h2(floor(v.xy/(abs(v.z)+.4)*170.)))*smoothstep(.15,.5,y)*.6;
      float a=atan(v.z,v.x)+3.15,wr=min(a,6.3-a);float r2=ridge(wr,3.1,19.)*.12-.045;if(v.y<r2)c=mix(hz,mix(hz,top*.7+hor*.2,.3),smoothstep(.0,.08,v.y));
      c=mix(c,hz,fk*(1.-.55*smoothstep(.08,.8,y)));gl_FragColor=vec4(c,(1.-fk*.8)*(smoothstep(.9975,.9995,s)*.9+pow(s,220.)*.25)*up*(1.-ov)+smoothstep(.9988,.9994,mo)*.4*night);}`});
  const o=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),m);o.frustumCulled=false;o.renderOrder=-10;sc.add(o);buildClouds(sc);buildGrass(sc)}
const _a=new THREE.Color(),_b=new THREE.Color();
// ph runs 0..1 through one day; 0 is just after sunrise, .5 sunset.
function setSky(ph,sc,ren,L){const a=ph*Math.PI*2,e=Math.sin(a)*.72+.1,d=W.sunD.value.set(Math.cos(a)*.75,e,.62).normalize(),y=d.y;W.moon.set(-Math.cos(a)*.6,.62,.5).normalize();
  let i=0;while(i<2&&e>KEY[i+1].e)i++;const A=KEY[i],B=KEY[i+1],t=sstep(A.e,B.e,e),n=k=>lerp(A[k],B[k],t),c3=k=>A[k].map((v,j)=>lerp(v,B[k][j],t)),hx=(o,k)=>o.set(A[k]).lerp(_b.set(B[k]),t),top=c3('top'),hor=c3('hor'),U=W.sky.uniforms;
  W.dark=n('dk');W.lit=n('lit');W.sunK.value=n('k');U.top.value.setRGB(...top);U.hor.value.setRGB(...hor);U.night.value=sstep(-.05,-.22,e);U.moonD.value.copy(W.moon);U.up.value=sstep(-.13,.03,e);
  sc.fog.color.setRGB(...hor);sc.fog.density=n('den');
  if(e>-.06){L.sun.intensity=n('si');hx(L.sun.color,'sun');W.light.copy(d);W.light.y=Math.max(.13,y);W.light.normalize()}else{L.sun.intensity=.55*sstep(-.06,-.2,e);L.sun.color.set(0x9fbdf0);W.light.copy(W.moon)}
  const ov=sstep(.35,1,W.cloud.value);L.sun.intensity*=1-ov*.86;W.sunK.value*=1-ov*.8;if(W.dark<.6){const g=sc.fog.color,l=(g.r+g.g+g.b)/3*.94;g.lerp(_a.setRGB(l*.97,l,l*1.03),ov*.75)}sc.fog.density=lerp(sc.fog.density,W.fogD||sc.fog.density,W.fogK||0);W.gSun.value.copy(L.sun.color).multiplyScalar(L.sun.intensity*.3*clamp(W.light.y*1.6,.25,1));
  hx(L.hemi.color,'hs');hx(L.hemi.groundColor,'hg');L.hemi.intensity=n('hi')*(1+ov*.12);W.gAmb.value.copy(L.hemi.color).multiplyScalar(L.hemi.intensity*.5);W.gGnd.value.copy(L.hemi.groundColor).multiplyScalar(L.hemi.intensity*.36);ren.toneMappingExposure=n('ex');
  W.face.forEach(m=>m.emissiveIntensity=W.lit*.8);W.winMat.emissiveIntensity=W.lit*1.1;W.lampMat.emissiveIntensity=W.lit*2.2;W.poolMat.opacity=.42*Math.min(1,W.lit);W.poolMat.visible=W.lit>.3;W.signMat.emissiveIntensity=.16+W.lit*1.45;if(W.bladeMat)W.bladeMat.color.setScalar(1.1+W.lit*1.5);if(W.neon)W.neon.color.setScalar(2.6+W.lit*1.6);if(W.cones){W.cones.visible=W.dark>.2;W.cones.material.uniforms.k.value=W.dark*.2}W.tc=[top,hor,n('env')]}
// Small reflected world: sky, bright cloud gaps, dark treeline and snowy ground. This is what paint and chrome mirror.
function setEnv(sc,ren){const C=a=>_a.setRGB(...a).convertSRGBToLinear();
  if(!W.es){W.es=new THREE.Scene();W.em=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},k:{value:1},sd:W.sunD,up:W.sky.uniforms.up},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 a,b,sd;uniform float k,up;void main(){vec3 v=normalize(d);float an=atan(v.z,v.x);vec3 c=mix(b*1.7,a*.8,smoothstep(0.,.7,v.y));c+=b*1.5*smoothstep(.35,.9,sin(an*2.+v.y*5.)*.5+sin(an*3.+1.)*.3+.35)*smoothstep(.12,.4,v.y)*smoothstep(1.,.6,v.y);
      float sk=.1+.07*sin(an*7.)+.05*sin(an*17.+2.);c=mix(b*.16,c,smoothstep(sk-.015,sk+.015,v.y));c=mix(vec3(.2,.21,.13)*k*.42,c,smoothstep(-.03,.0,v.y));c=mix(vec3(.1,.11,.13)*k,c,smoothstep(-.75,-.3,v.y));
      c+=vec3(1.,.66,.36)*(pow(max(dot(v,sd),0.),60.)*9.+pow(max(dot(v,sd),0.),8.)*.7)*up*k;gl_FragColor=vec4(c,1.);}`});W.es.add(new THREE.Mesh(new THREE.SphereGeometry(5,48,32),W.em));W.pm=new THREE.PMREMGenerator(ren)}
  W.envU=()=>{const[t,h,q]=W.tc,u=W.em.uniforms;u.a.value.copy(C(t));u.b.value.copy(C(h));u.k.value=q};W.envU();const rt=W.pm.fromScene(W.es,0,.1,20),o=W.env;W.env=rt;sc.environment=rt.texture;if(o)o.dispose()}
