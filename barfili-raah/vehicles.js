// Vehicle models: every body is lofted from a handful of numbers. Forward is +z, left is +x.
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>v<a?a:v>b?b:v, sstep=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

// Collects triangles by material name, then makes geometry with creased normals.
class Builder{
  constructor(){this.m={};this.pre=''}
  buf(k){k=this.pre+k;return this.m[k]||(this.m[k]={p:[],c:[]})}
  tri(k,a,b,c,col=0xffffff){const o=this.buf(k),q=Builder.col(col);o.p.push(...a,...b,...c);for(let i=0;i<3;i++)o.c.push(q.r,q.g,q.b)}
  quad(k,a,b,c,d,col){this.tri(k,a,b,c,col);this.tri(k,a,c,d,col)}
  static col(h){return Builder.cc[h]||(Builder.cc[h]=new THREE.Color(h))}
  add(k,g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
    const m=new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V3(sx,sy,sz));return this.addM(k,g,col,m)}
  addM(k,g,col,m){const n=g.index?g.toNonIndexed():g,p=n.attributes.position,o=this.buf(k),q=Builder.col(col),v=V3();
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);o.p.push(v.x,v.y,v.z);o.c.push(q.r,q.g,q.b)}}
  box(k,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){this.add(k,Builder.unit,col,x,y,z,rx,ry,rz,w,h,d)}
  ball(k,col,x,y,z,w,h,d,rx=0){this.add(k,Builder.sph,col,x,y,z,rx,0,0,w,h,d)}
  tube(k,col,a,b,r,r2=r){const A=V3(...a),B2=V3(...b),d=B2.clone().sub(A),l=d.length();
    const g=new THREE.CylinderGeometry(r2,r,l,8,1);
    this.addM(k,g,col,new THREE.Matrix4().compose(A.add(B2).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),d.normalize()),V3(1,1,1)))}
  geo(k,deg=38){const o=this.m[k];if(!o)return null;const p=o.p,n=p.length/3,nr=new Float32Array(p.length),fn=[],map=new Map(),cs=Math.cos(deg*Math.PI/180),K=q=>{const x=Math.round(p[q]*500),y=Math.round(p[q+1]*500),z=Math.round(p[q+2]*500);return Math.abs(x)<9e3&&Math.abs(y)<9e3&&Math.abs(z)<9e3?((x+1e4)*2e4+y+1e4)*2e4+z+1e4:x+','+y+','+z};
    for(let i=0;i<n;i+=3){const a=i*3,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1;fn.push([x,y,z,x/l,y/l,z/l]);
      for(let j=0;j<3;j++){const q=(i+j)*3,key=K(q);let e=map.get(key);if(!e)map.set(key,e=[]);e.push(i/3)}}
    for(let i=0;i<n;i++){const q=i*3,f=fn[i/3|0];let x=0,y=0,z=0;
      for(const t of map.get(K(q))){const g=fn[t];if(g[3]*f[3]+g[4]*f[4]+g[5]*f[5]>cs){x+=g[0];y+=g[1];z+=g[2]}}
      const l=Math.hypot(x,y,z)||1;nr[q]=x/l;nr[q+1]=y/l;nr[q+2]=z/l}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nr,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));return g}
}
Builder.cc={};Builder.unit=new THREE.BoxGeometry(1,1,1);Builder.sph=new THREE.SphereGeometry(1,22,16);

// Skins a list of rings (front to rear). tag(i,j) picks [material,colour] for each cell.
function loft(b,rings,tag,capF,capR){
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<rings[i].length-1;j++){const t=tag(i,j);if(t)b.quad(t[0],rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1],t[1])}
  const cap=(r,flip,t)=>{const n=r.length,c=[0,0,0];r.forEach(p=>{c[0]+=p[0]/n;c[1]+=p[1]/n;c[2]+=p[2]/n});for(let j=0;j<n;j++){const a=r[j],d=r[(j+1)%n];flip?b.tri(t[0],c,d,a,t[1]):b.tri(t[0],c,a,d,t[1])}};
  if(capF)cap(rings[0],false,capF);if(capR)cap(rings[rings.length-1],true,capR)}

const SHAPE={
 micro:{L:3.25,W:1.6,H:1.6,wb:2.2,r:.3,g:.19,belt:.98,nose:.88,deck:.98,fb:1.15,fr:.55,rr:-1.3,rb:-1.55},
 hatch:{L:3.95,W:1.74,H:1.5,wb:2.52,r:.32,g:.18,belt:.94,nose:.79,deck:.98,fb:1,fr:.3,rr:-1.35,rb:-1.86},
 sedan:{L:4.75,W:1.85,H:1.45,wb:2.85,r:.345,g:.16,belt:.93,nose:.77,deck:.99,fb:1.05,fr:.25,rr:-.95,rb:-1.75},
 wagon:{L:4.8,W:1.86,H:1.5,wb:2.85,r:.35,g:.18,belt:.95,nose:.79,deck:.98,fb:1.05,fr:.28,rr:-1.85,rb:-2.28},
 coupe:{L:4.5,W:1.89,H:1.32,wb:2.65,r:.35,g:.13,belt:.88,nose:.68,deck:.95,fb:.8,fr:.02,rr:-.7,rb:-1.9,flare:.05},
 super:{L:4.5,W:1.99,H:1.15,wb:2.65,r:.35,g:.1,belt:.77,nose:.55,deck:.86,fb:1.2,fr:.15,rr:-.35,rb:-1.8,flare:.06},
 suv:{L:4.75,W:1.94,H:1.74,wb:2.85,r:.4,g:.25,belt:1.1,nose:1,deck:1.12,fb:1.1,fr:.45,rr:-1.85,rb:-2.25,clad:1,rails:1,flare:.03},
 cuv:{L:3.99,W:1.79,H:1.67,wb:2.5,r:.365,g:.21,belt:1.05,nose:.97,deck:1.07,fb:1.02,fr:.4,rr:-1.52,rb:-1.89,clad:1,rails:1,flare:.025},
 off:{L:4.3,W:1.9,H:1.94,wb:2.62,r:.44,g:.32,belt:1.22,nose:1.16,deck:1.22,fb:.72,fr:.5,rr:-1.98,rb:-2.08,clad:1,box:1,flare:.07,spare:1},
 pickup:{L:5.6,W:2.02,H:1.9,wb:3.55,r:.45,g:.33,belt:1.2,nose:1.14,deck:1.2,fb:1.25,fr:.7,rr:-.55,rb:-.72,clad:1,box:1,flare:.05,bed:1},
 vint:{L:4.3,W:1.72,H:1.5,wb:2.6,r:.34,g:.2,belt:.98,nose:.9,deck:.93,fb:.72,fr:.22,rr:-.95,rb:-1.55,flare:.07},
 van:{L:5,W:1.95,H:2.05,wb:3.05,r:.36,g:.2,belt:1.16,nose:.98,deck:1.16,fb:1.95,fr:1.15,rr:-2.32,rb:-2.44},
 bus:{L:7.2,W:2.2,H:2.8,wb:4.2,r:.45,g:.3,belt:1.4,nose:1.3,deck:1.4,fb:3.42,fr:3.12,rr:-3.42,rb:-3.54,box:1}
};
// Invented companies and models. a: acceleration, top: km/h, gr: grip, lamp/grille: face, sp: spokes.
const CARS=[
 ['Vayuga','Pavan','hatch',{a:6,top:165,gr:.92,lamp:'slim',gril:'smile',sp:5}],
 ['Vayuga','Marut','sedan',{a:7,top:205,gr:.96,lamp:'slim',gril:'smile',sp:10}],
 ['Vayuga','Tez','coupe',{a:9,top:235,gr:1.02,lamp:'slim',gril:'smile',sp:5,wing:1}],
 ['Kestrion','K7 GT','super',{a:13,top:325,gr:1.16,lamp:'blade',gril:'none',sp:10,wing:2}],
 ['Kestrion','Talon','coupe',{a:10.5,top:270,gr:1.08,lamp:'blade',gril:'low',sp:5,H:1.28}],
 ['Nordhal','Fjell 90','suv',{a:7,top:200,gr:1.1,lamp:'tee',gril:'slats',sp:6}],
 ['Nordhal','Skog','wagon',{a:7,top:210,gr:1.05,lamp:'tee',gril:'slats',sp:8,rails:1}],
 ['Brontek','Grizz','off',{a:6.5,top:165,gr:1.22,lamp:'round',gril:'posts',sp:6,rack:1}],
 ['Brontek','Mammoth','pickup',{a:7,top:175,gr:1.15,lamp:'box',gril:'big',sp:6}],
 ['Zenkiro','Mika','micro',{a:5,top:140,gr:.9,lamp:'round',gril:'low',sp:4}],
 ['Zenkiro','Raizu','coupe',{a:10,top:255,gr:1.06,lamp:'round2',gril:'mouth',sp:5,wing:3}],
 ['Zenkiro','Sora EV','sedan',{a:9.5,top:220,gr:1,lamp:'line',gril:'none',sp:8,ev:1,H:1.42}],
 ['Auraq','Regent','sedan',{a:8,top:250,gr:1,lamp:'box',gril:'big',sp:12,L:5.15,wb:3.1,rr:-1.05,rb:-1.9}],
 ['Auraq','Monarch','suv',{a:8,top:225,gr:1.08,lamp:'box',gril:'big',sp:12,L:5,wb:3}],
 ['Solvane','Luma EV','hatch',{a:8,top:185,gr:.98,lamp:'line',gril:'none',sp:6,ev:1,H:1.54}],
 ['Solvane','Voyage','van',{a:5,top:160,gr:.92,lamp:'slim',gril:'slats',sp:7}],
 ['Rudhira','Agni R','super',{a:12.5,top:315,gr:1.18,lamp:'line',gril:'none',sp:5,wing:3,nose:.6}],
 ['Rudhira','Bijli','coupe',{a:9.5,top:245,gr:1.03,lamp:'blade',gril:'mouth',sp:10,H:1.36}],
 ['Falkenor','Sturm 6','sedan',{a:9,top:260,gr:1.05,lamp:'round2',gril:'posts',sp:5,wing:1}],
 ['Falkenor','Reise','wagon',{a:8,top:240,gr:1.05,lamp:'round2',gril:'posts',sp:10,rails:1}],
 ['Dharav','Himal 4x4','off',{a:6,top:150,gr:1.25,lamp:'round',gril:'slats',sp:5,H:2}],
 ['Dharav','Yatri','bus',{a:3.6,top:120,gr:.9,lamp:'box',gril:'slats',sp:8}],
 ['Vayuga','Toofan','cuv',{a:7,top:180,gr:1.06,lamp:'tee',gril:'slats',sp:5}],
 ['Vayuga','Vistaar','suv',{a:7.5,top:190,gr:1.08,lamp:'slim',gril:'big',sp:10,L:4.36,W:1.82,H:1.66,wb:2.62,r:.375,fb:1.06,rr:-1.68,rb:-2.06}]
];
const BIKES=[
 ['Garudon','Astra','sport',{a:12.5,top:290,gr:1.02}],['Garudon','Dhruv','adv',{a:8,top:190,gr:1.15}],
 ['Vajrino','Dhamak 350','classic',{a:6,top:130,gr:.95}],['Vajrino','Samrat','cruiser',{a:7,top:170,gr:.95}],
 ['Stryden','RX-9','sport',{a:13.5,top:305,gr:1.04}],['Stryden','Nomad','adv',{a:8.5,top:200,gr:1.18}],
 ['Moppi','Chic','scooter',{a:4.5,top:95,gr:.92}],['Moppi','Zip EV','scooter',{a:5.5,top:105,gr:.95,ev:1}],
 ['Ironveda','Meghnad','cruiser',{a:8,top:185,gr:.95}],['Ironveda','Cafe 500','classic',{a:7.5,top:165,gr:1}],['Vajrino','Shikari 350','roadster',{a:7,top:140,gr:1.02}]
];
const TYPE={micro:'Small car',hatch:'Hatchback',sedan:'Sedan',wagon:'Wagon',coupe:'Sports car',super:'Supercar',suv:'SUV',cuv:'Compact SUV',off:'4x4',pickup:'Pickup',van:'Van',vint:'Classic car',bus:'Minibus',auto:'Auto-rickshaw',truck:'Goods truck',sport:'Sport bike',adv:'Adventure bike',classic:'Classic bike',cruiser:'Cruiser',roadster:'Roadster bike',scooter:'Scooter',tourer:'Touring bike',moped:'Moped'};
const BD={sport:{wb:1.42,r:.31},adv:{wb:1.55,r:.34},classic:{wb:1.4,r:.32},cruiser:{wb:1.68,r:.33},scooter:{wb:1.28,r:.24},tourer:{wb:1.53,r:.31},moped:{wb:1.13,r:.285},roadster:{wb:1.36,r:.305}};
const MODELS=[...CARS.map(c=>({brand:c[0],name:c[1],type:c[2],...SHAPE[c[2]],...c[3]})),...BIKES.map(c=>({brand:c[0],name:c[1],type:c[2],bike:1,L:2.1,W:.75,...BD[c[2]],...c[3]}))];
for(const c of[['Vayuga','Rani 64','vint',{a:5.6,top:155,gr:.95,lamp:'round',gril:'posts',sp:12,lv:3}],['Kestrion','Veloce 61','vint',{a:8.5,top:225,gr:1.02,lamp:'round',gril:'mouth',sp:12,lv:6,L:4.35,W:1.7,H:1.26,g:.14,belt:.86,nose:.72,deck:.88,fb:.45,fr:-.12,rr:-.75,rb:-1.8}],['Rudhira','Vajra R1','super',{a:15,top:365,gr:1.26,lamp:'blade',gril:'none',sp:7,wing:2,lv:10,nose:.52,H:1.1}]])MODELS.push({brand:c[0],name:c[1],type:c[2],...SHAPE[c[2]],...c[3]});
for(const c of[['Calder','Brute V8','coupe',{a:10.8,top:265,gr:1.03,lamp:'round',gril:'mouth',sp:5}],['Garudon','Voyager GT','tourer',{a:8.5,top:210,gr:1}],['Ironveda','Rakshak','cruiser',{a:8.5,top:195,gr:1.02}],['Moppi','Chutki 50','moped',{a:2.6,top:55,gr:.9}],['Vayuga','City Cab','hatch',{a:6,top:150,gr:.94,cab:1,lamp:'slim',gril:'smile',sp:5}],['Moppi','Savari','auto',{a:2.7,top:65,gr:.86,tri:1}],['Dharav','Bhaar 1T','truck',{a:3.2,top:95,gr:.88}]])MODELS.push({brand:c[0],name:c[1],type:c[2],...(SHAPE[c[2]]||(c[2]==='auto'||c[2]==='truck'?SHAPE.bus:0)||{bike:1,L:2.1,W:.75,...BD[c[2]]}),...c[3]});
MODELS.forEach((m,i)=>m.id=i);const INDIAN={Moppi:1,Vayuga:1,Dharav:1,Rudhira:1,Garudon:1,Vajrino:1,Ironveda:1};
const PAINT=[0xb3141c,0xf2f4f6,0x14171b,0x1c4f9c,0xe07b12,0x8c969e,0x155c43,0xe3b81c,0x5a1f3d,0x5fa9c9,0xb9aa8c,0x8fd3bf,0x0d5560,0x6b1a22],FLAT={1:1,7:1,10:1,11:1};

function wheelGeo(r,w,sp,bike){
  const b=new Builder(),ti=bike?r*.76:r*.66,pf=[[ti,-w*.42],[r*.9,-w*.5],[r*.985,-w*.4],[r,-w*.2],[r,w*.2],[r*.985,w*.4],[r*.9,w*.5],[ti,w*.42],[ti*.96,w*.3],[ti*.96,-w*.3],[ti,-w*.42]].map(p=>new THREE.Vector2(p[0],p[1]));
  b.add('w',new THREE.LatheGeometry(pf,28),0x15171a,0,0,0,0,0,Math.PI/2);
  const al=bike?0x9aa2a8:0xb9c0c6;
  const P2=(a,q,x)=>[x,Math.cos(a)*q,Math.sin(a)*q];
  for(let i=0;i<sp;i++){const a=i/sp*Math.PI*2;if(bike){if(sp>12)for(const s of[1,-1])b.tube('w',al,P2(a,ti*.2,s*w*.3),P2(a+s*.42,ti*.96,s*w*.08),.0035);else for(const s of[-.09,.09])b.tube('w',al,P2(a+s*2,ti*.2,0),P2(a+s,ti*.95,0),.017,.012)}
    else for(const s of[1,-1])for(const e of sp<8?[-.13,.13]:[0])b.tube('w',al,P2(a+e*.7,ti*.12,s*w*.2),P2(a+e,ti*.95,s*w*.36),sp<8?.028:.024,sp<8?.019:.014)}
  if(!bike)for(const s of[1,-1]){for(let i=0;i<5;i++){const q=P2(i*1.2566+.3,ti*.17,s*w*.4);b.ball('w',0x2a2e32,...q,.014,.012,.012)}b.add('w',new THREE.CylinderGeometry(ti*.1,ti*.1,.03,14),0x23272b,s*w*.4,0,0,0,0,Math.PI/2)}
  b.add('w',new THREE.TorusGeometry(ti*.97,bike?.014:.02,6,28),al,w*.32,0,0,0,Math.PI/2,0);b.add('w',new THREE.TorusGeometry(ti*.97,bike?.014:.02,6,28),al,-w*.32,0,0,0,Math.PI/2,0);
  b.add('w',new THREE.CylinderGeometry(ti*.24,ti*.24,w*.75,12),al,0,0,0,0,0,Math.PI/2);
  b.add('w',new THREE.CylinderGeometry(ti*.62,ti*.62,.02,20),0x54595e,0,0,0,0,0,Math.PI/2);
  if(!bike)b.add('w',new THREE.CylinderGeometry(ti*.96,ti*.96,.02,20),0x1b1e21,-0,0,0,0,0,Math.PI/2);
  return b.geo('w',30)}

// Rounds a cross-section: three spline steps between control points.
function fine(r){const o=[],n=r.length,g=i=>r[clamp(i,0,n-1)];for(let i=0;i<n-1;i++)for(let s=0;s<3;s++){const t=s/3,a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),h=k=>{const m0=(c[k]-a[k])*.32,m1=(d[k]-b[k])*.32,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*c[k]+(t3-t2)*m1};o.push([h(0),h(1),b[2]])}o.push(r[n-1]);return o}
function carGeo(m){
  const b=new Builder(),{L,W,H,wb,r,g,belt,nose,deck,fb,fr,rr,rb}=m,h=L/2,hw=W/2,R=r*1.17,zf=wb/2+(m.type==='bus'?.35:.06),zr=zf-wb,DK=0x14171a,CR=0xc9d0d6;
  m.zf=zf;m.zr=zr;
  const topY=z=>{ if(z>=fb){const t=clamp((h-z)/(h-fb),0,1);return lerp(nose,belt,t)+(m.box?.02:.05)*Math.sin(Math.PI*t)-(m.box?.05:.13)*clamp((z-h+.32)/.32,0,1)**2.4}
    if(z<=rb){const t=clamp((rb-z)/(h+rb||1),0,1);return lerp(belt,deck,Math.sqrt(t))-(z<-h+.12?.06*(-h+.12-z)/.12:0)}return belt};
  const win=(z,k)=>Math.max(0,1-Math.min(Math.abs(z-zf),Math.abs(z-zr))/(R*k));
  const wid=z=>{const f=clamp((z-h+.6)/.6,0,1),q=clamp((-z-h+.5)/.5,0,1),k=m.box?.05:.15;return hw*(1-k*f*f*f-(m.box?.03:.09)*q*q*q)+(m.flare||0)*sstep(0,.45,win(z,1.35))-(m.box?0:.02)};
  const bot=z=>{let y=g+.07*Math.max(clamp((z-h+.35)/.35,0,1),clamp((-z-h+.35)/.35,0,1));for(const w of[zf,zr]){const d=Math.abs(z-w);if(d<R)y=Math.max(y,r+Math.sqrt(R*R-d*d))}return y};
  const st=new Set();for(let i=0;i<=40;i++)st.add(+(h-i*L/40).toFixed(3));
  for(const w of[zf,zr])for(const k of[-1,-.999,-.96,-.86,-.7,-.45,-.2,0,.2,.45,.7,.86,.96,.999,1])st.add(+(w+k*R).toFixed(3));
  const two=!['coupe','super','off'].includes(m.type),doors=[Math.min(fb-.12,zf-R-.04),two?(fb+rr)/2-.1:rr+.2,...(two&&m.type!=='pickup'?[Math.max(zr+R+.05,rr-.05)]:[])].filter(z=>Math.abs(z-zf)>R+.02&&Math.abs(z-zr)>R+.02);
  const DR=doors.length>1?[doors[0],doors[1]]:null;m.door=null;doors.push(fb+.02);const gaps=[];doors.forEach(d=>{st.add(d);st.add(+(d-.014).toFixed(3));gaps.push(d)});
  [h-.14,h-.07,h-.03,-h+.12,-h+.05,fb,rb].forEach(z=>st.add(z));
  const zs=[...st].filter(z=>z<=h&&z>=-h).sort((a,c)=>c-a);
  const rings=zs.map(z=>{const w=wid(z),yt=topY(z),yb=bot(z),hu=Math.max(0,r+R+.075-yt)*sstep(0,.7,win(z,1.75)),ys0=yt-(yt-g)*.2+hu;
    const y1=yb+.05,y2=Math.max(y1+.01,g+(ys0-g)*.5),y3=Math.max(y2+.01,ys0),y4=Math.max(y3+.01,yt+hu-.03),y5=Math.max(yt+hu*.9,y4+.004),e=m.box?.965:.925;
    const l=[[w*.965,yb],[w*.99,y1],[w*.975,y2],[w,y3],[w*e,y4],[w*(m.box?.9:.8),y5],[w*.45,yt+.018]];
    return fine([...l.map(p=>[p[0],p[1],z]),[0,yt+.03,z],...l.reverse().map(p=>[-p[0],p[1],z])])});
  const nj=rings[0].length-1;
  loft(b,rings,(i,j)=>{const k=Math.min(j,nj-1-j)/3|0,z=zs[i];if(k>=1&&k<=4&&gaps.some(d=>Math.abs(d-z)<.002)&&(z!==fb+.02||k>2))return['trim',0x08090a];
    if(m.clad&&k<=0)return['trim',DK];if(DR&&j>=nj/2&&k>=1&&k<=4&&z<=DR[0]-.013&&zs[i+1]>=DR[1]-.001){const f=p=>[p[0]+.07,p[1],p[2]];b.quad('d_trim',f(rings[i][j+1]),f(rings[i+1][j+1]),f(rings[i+1][j]),f(rings[i][j]),0x2a2623);return['d_paint']}return['paint']},['paint'],['paint']);
  if(DR)m.door=[-wid(DR[0]),DR[0]];
  // underbody and arch filler
  {const ub=Math.min(.78,nose-.1);b.box('trim',0x0b0d0f,0,(g+ub)/2,0,W*.62,ub-g,L*.93)};
  if(m.clad)for(const s of[1,-1])b.box('trim',DK,s*(hw+.01),g+.02,(zf+zr)/2,.1,.07,wb-2*R);
  // greenhouse
  const RH=H-belt,ease=t=>m.box?Math.pow(t,.8):t*(1+.42*(1-t)),roof=z=>z>fr?RH*ease((fb-z)/(fb-fr)):z<rr?RH*ease((z-rb)/(rr-rb)):RH+.03*Math.sin(Math.PI*(fr-z)/(fr-rr));
  const cs=new Set([fb,rb,fr,rr]);for(let i=1;i<8;i++){cs.add(lerp(fb,fr,i/8));cs.add(lerp(rr,rb,i/8));cs.add(lerp(fr,rr,i/8))}
  const pil=[two?(fb+rr)/2-.06:rr+.25];if(two&&(rr<-1.2))pil.push(rr+.55-(m.type==='bus'?0:.1));if(m.type==='bus')for(let z=2;z>-2.5;z-=1.1)pil.push(z);if(m.type==='van')pil.push(-.9);
  pil.push(rr+.03,fr-.02);pil.forEach(p=>{cs.add(p);cs.add(p-.08)});
  const cz=[...cs].filter(z=>z<=fb&&z>=rb).sort((a,c)=>c-a),nar=m.box?.93:m.type==='super'?.7:.78;
  const cr=cz.map(z=>{const q=clamp(roof(z)/RH,0,1),w=wid(z)*(m.box?.94:.905),wt=lerp(w,wid(z)*nar,q),y0=belt-.02,y=belt+roof(z);
    const l=[[w,y0],[lerp(w,wt,.88),lerp(y0,y-.015,.86)],[wt,lerp(y0,y,.96)],[wt*.9,y-.002],[wt*.45,y+.02*q]];return[...l.map(p=>[p[0],p[1],z]),[0,y+.028*q,z],...l.reverse().map(p=>[-p[0],p[1],z])]});
  const cn=cr[0].length-1;
  loft(b,cr,(i,j)=>{const k=Math.min(j,cn-1-j),z=cz[i],isP=pil.some(p=>Math.abs(p-z)<.001);
    if(k===0){if(z<=rr+.001&&(m.type!=='hatch'))return[m.type==='super'||m.type==='coupe'?'glass':'paint'];if(m.type==='van'&&z<-.88)return['paint'];if(DR&&!isP&&j>=cn/2&&z<=DR[0]+.02&&cz[i+1]>=DR[1]-.05)return['d_glass'];return isP?['trim',DK]:['glass']}
    if(k<=2)return['paint'];const back=z<rr+.001;if(z>fr+.001)return['glass'];if(back)return z<lerp(rr,rb,.9)?['paint']:['glass'];
    return m.ev||m.type==='super'?['glass']:['paint']});
  // cabin seen through the glass
  {const y=belt,IN=m.type==='bus'?0x2b3a55:['super','coupe'].includes(m.type)?0x5a1a16:0x3b332c,xw=W*nar*.5;b.box('trim',0x0d0f11,0,y+.032,(fb+rb)/2,W*.8,.02,fb-rb-.06);b.box('trim',0x23262a,0,H-.03,(fr+rr)/2,xw*1.72,.03,fr-rr);
   b.box('trim',0x16191c,0,y+.06,fb-.36,W*.76,.11,.4);const lo=RH<.5?.09:0;m.sw=[-W*.2,y+.08-lo,fb-.68];b.add('sw',new THREE.TorusGeometry(.18,.0175,14,44),0x131517);for(const a of[-.42,Math.PI-.42])b.add('sw',new THREE.TorusGeometry(.18,.0205,12,12,.84),0x1b1e21,0,0,0,0,0,a);
   for(let i=0;i<40;i++){const a=i/40*6.283;b.box('sw',0xa8401f,Math.cos(a)*.164,Math.sin(a)*.164,-.006,.004,.011,.004,0,0,a)}
   b.ball('sw',0x191c1f,0,-.005,.012,.078,.062,.032);b.add('sw',new THREE.TorusGeometry(.021,.0028,8,24),0xc9d0d6,0,-.004,-.021);b.ball('sw',0xc9d0d6,0,-.004,-.02,.007,.011,.003);
   for(const e of[1,-1]){b.box('sw',0x191c1f,e*.115,.012,.008,.11,.042,.016);b.box('sw',0xb9c0c6,e*.12,-.012,-.002,.095,.006,.006);b.tube('sw',0xb9c0c6,[e*.026,-.05,.008],[e*.034,-.172,.002],.0075);for(const q of[0,1])for(const r2 of[0,1])b.box('sw',0x5d646a,e*(.088+q*.022),.008+r2*.015,-.002,.015,.01,.006)}
   b.box('sw',0xc6401c,0,.18,0,.024,.037,.037);
   b.tube('trim',0x16191c,[m.sw[0],y+.08,fb-.66],[m.sw[0],y+.02,fb-.4],.03);b.box('trim',0x101214,m.sw[0],y+.15-lo,fb-.4,.36,.1,.12,.15);for(const s of[1,-1]){b.add('trim',new THREE.TorusGeometry(.04,.004,6,20),0xc9d0d6,m.sw[0]+s*.075,y+.155-lo,fb-.465,.15);b.tube('trim',0x1b1e21,[s*wid(fb)*.86,y,fb-.03],[s*W*nar*.47,H-.05,fr],.03)}b.box('trim',0x07090b,0,y+.17-lo,fb-.44,.25,.14,.02,.1);
   const seat=(x,z,w)=>{const t=Math.min(H-.2,y+.5);b.ball('trim',IN,x,(y+t)/2-.1,z,w,(t-y)/2+.14,.09,-.16);b.ball('trim',IN,x,t-.03,z-.05,w*.52,.09,.055,-.1)};
   const z0=Math.max(fb-1.2,(fr+rr)/2-.1);for(const s of[1,-1])seat(s*W*.2,z0,W*.125);if(two&&m.type!=='pickup')for(let z=z0-.95;z>rr+.15;z-=.85)for(const s of[1,-1])seat(s*W*.21,z,W*.15);
   const dy=Math.min(H-.2,y+.42);b.ball('rider',0x2b3440,-W*.2,y+.06,z0+.13,.22,.24,.13);b.ball('rider',0xb98563,-W*.2,dy,z0+.17,.088,.115,.1);b.ball('rider',0x17120f,-W*.2,dy+.045,z0+.15,.096,.09,.105);
   for(const s of[1,-1]){b.box('trim',0x0c0e10,s*W*.17-.08,y+.045,fb-.1,W*.3,.014,.022,.25,0,s*.05);if(!m.box)b.box('trim',0x0c0e10,s*W*.36,y+.005,fb+.06,.05,.012,.06)}
   if(!['super','coupe','bus','van'].includes(m.type))b.ball('paint',0xffffff,0,H+.035,rr+.12,.028,.04,.1)}
  // bonnet shut lines, plate characters, bumper corners
  for(const s of[1,-1])for(let i=0;i<9;i++){const z=lerp(fb+.06,h-.36,i/9),z2=lerp(fb+.06,h-.36,(i+1)/9),x=wid(z)*.7,x2=wid(z2)*.7;b.tube('trim',0x08090a,[s*x,topY(z)+.012,z],[s*x2,topY(z2)+.012,z2],.005)}
  for(const[z,y]of[[h+.026,g+.23],[-h-.024,topY(-h+.12)-.35]])for(let i=0;i<8;i++)if(i!==2&&i!==5)b.box('trim',0x101214,-.175+i*.05,y,z,.026,.06-(i*7%3)*.004,.006);
  // face
  const w=wid(h),F=h+.012,ly=topY(h-.14)-.17,lamp=m.lamp;
  const head=(x,y,sx,sy,rz=0)=>{b.box('trim',0x0c0e10,x,y,F-.02,sx+.04,sy+.04,.06,0,0,rz);b.box('head',0xffffff,x,y,F,sx,sy,.05,0,0,rz)};
  for(const s of[1,-1]){const x=s*w*.68;
    if(lamp==='slim')head(x,ly,.38,.075,s*.12);if(lamp==='blade'){head(x,ly+.02,.42,.04,s*.24);head(x+s*.05,ly-.09,.22,.025,s*.1)}
    if(lamp==='tee'){head(x,ly,.34,.045);head(x,ly,.045,.16)}if(lamp==='box'){head(x,ly,.32,.17)}if(lamp==='line')head(x*.8,ly,w*.62,.03);
    if(lamp.startsWith('round'))for(const o of lamp==='round2'?[-.1,.1]:[0]){const q=lamp==='round2'?.07:.12;b.add('trim',new THREE.CylinderGeometry(q+.025,q+.025,.06,20),CR,x+o,ly,F-.02,Math.PI/2);b.add('head',new THREE.CylinderGeometry(q,q,.06,20),0xffffff,x+o,ly,F,Math.PI/2)}
    if(m.type!=='bus')b.box('trim',0x0c0e10,s*w*.7,g+.2,F-.02,.26,.1,.05);
  }
  if(lamp==='line')b.box('head',0xffffff,0,ly,F-.005,w*1.2,.018,.04);
  const gw=w*.92,gy=ly-.04;
  if(m.gril==='big'){b.box('trim',CR,0,gy-.02,F-.02,gw*.82,.36,.06);b.box('trim',DK,0,gy-.02,F,gw*.76,.31,.05);for(let i=-6;i<=6;i++)b.box('trim',CR,i*gw*.056,gy-.02,F+.015,.014,.3,.04)}
  if(m.gril==='slats')for(let i=0;i<4;i++){b.box('trim',DK,0,gy+.05-i*.055,F-.01,gw,.05,.05);b.box('trim',CR,0,gy+.07-i*.055,F,gw,.012,.05)}
  if(m.gril==='posts'){b.box('trim',DK,0,gy,F-.015,gw*.9,.2,.05);for(let i=-3;i<=3;i++)b.box('paint',0xffffff,i*gw*.125,gy,F,.05,.2,.05)}
  if(m.gril==='smile'){b.box('trim',DK,0,gy-.02,F-.01,gw*.7,.06,.05);b.box('trim',CR,0,gy+.02,F,gw*.7,.014,.05)}
  if(m.gril==='mouth'){b.box('trim',DK,0,g+.24,F-.01,w*1.05,.24,.05);b.box('trim',0x2a2f34,0,g+.24,F,w*1.05,.015,.05)}
  if(m.gril!=='none')b.ball('trim',CR,0,ly+.075,F,.055,.04,.02);
  b.box('trim',DK,0,g+.12,F-.015,w*1.15,.14,.05);b.box('trim',0xe8e4d0,0,g+.23,F+.012,.46,.11,.02);
  if(m.type==='super'||m.type==='coupe')b.box('trim',DK,0,g+.03,h-.02,w*1.7,.025,.22);
  // tail
  const ty=topY(-h+.12)-.18,wr=wid(-h),Z=-h-.012;
  for(const s of[1,-1]){const tall=['suv','cuv','off','pickup','van','bus','micro','hatch'].includes(m.type)&&!m.ev;b.box('tail',0xffffff,s*wr*(tall?.84:.7),ty-(tall?.06:0),Z,tall?.13:.42,tall?.3:.085,.05);b.box('trim',DK,s*wr*(tall?.84:.7),ty-(tall?.06:0),Z+.02,tall?.17:.46,tall?.34:.12,.05)}
  for(const s of[1,-1]){const k=s>0?'iL':'iR',tl=['suv','cuv','off','pickup','van','bus','micro','hatch'].includes(m.type)&&!m.ev;b.box(k,0xffffff,s*wid(h)*.76,g+.24,F-.035,.1,.045,.06);b.box(k,0xffffff,s*(wr-(tl?.1:.13)),ty-(tl?.25:.075),Z,tl?.12:.15,.055,.05);b.box('rev',0xffffff,s*wr*.42,ty-(tl?.2:.075),Z,.13,.05,.045)}
  if(m.type==='vint'){b.box('trim',CR,0,g+.16,h+.05,W*.84,.1,.07);b.box('trim',CR,0,g+.16,-h-.05,W*.84,.1,.07);for(const s of[1,-1])b.box('trim',CR,s*(wid(0)+.004),lerp(g,belt,.62),(zf+zr)/2,.012,.022,wb*.9)}
  if(m.ev||m.type==='super')b.box('tail',0xffffff,0,ty,Z,wr*1.3,.025,.05);
  b.box('trim',DK,0,g+.16,Z+.01,wr*1.6,.18,.05);b.box('trim',0xe8e4d0,0,ty-.17,Z,.46,.11,.02);
  if(!m.ev)for(const s of m.type==='super'||m.type==='coupe'?[-.55,.55,-.4,.4]:[.6])b.add('trim',new THREE.CylinderGeometry(.045,.045,.16,14),CR,s*wr,g+.1,Z+.02,Math.PI/2);
  // details
  m.mx=wid(fb-.25)*.97+.1;for(const s of[1,-1]){const x=wid(fb-.25)*.97,y=belt+.09;const dm=DR&&s<0?'d_':'';b.ball(dm+'paint',0xffffff,s*(x+.1),y,fb-.28,.11,.075,.06);b.box(dm+'trim',0xb9c4cc,s*(x+.1),y,fb-.335,.17,.1,.01);b.box(dm+'trim',DK,s*(x-.01),y-.05,fb-.27,.12,.03,.05);
    if(m.type!=='bus')for(const d of doors.slice(1,-1))b.box(DR&&s<0&&d===DR[1]?'d_trim':'trim',m.ev?DK:CR,s*(wid(d+.16)+.002),lerp(g,belt,.76),d+.18,.022,.026,.17);
    b.box('trim',CR,s*wid(0)*.925,belt-.012,(fb+rr)/2,.02,.016,(fb-rr)*.95);
    if(m.rails)b.tube('trim',CR,[s*wid(0)*nar*.86,H+.05,fr-.15],[s*wid(0)*nar*.86,H+.05,rr+.1],.02)}
  if(m.rack){b.box('trim',DK,0,H+.09,(fr+rr)/2,W*.7,.04,(fr-rr)*.8);for(let i=-2;i<=2;i++)b.box('trim',DK,0,H+.13,(fr+rr)/2+i*.42,W*.72,.03,.04);b.box('head',0xffffff,0,H+.12,fr-.02,W*.5,.07,.05)}
  if(m.spare){b.add('trim',new THREE.TorusGeometry(r*.72,r*.27,10,24),DK,0,.98,-h-.12);b.add('trim',new THREE.CylinderGeometry(r*.55,r*.55,.16,20),CR,0,.98,-h-.1,Math.PI/2)}
  if(m.bed){const z0=rb-.1,z1=-h+.12,c=(z0+z1)/2;b.box('trim',0x101214,0,deck+.035,c,W*.78,.02,z0-z1);for(const s of[1,-1])b.box('paint',0xffffff,s*W*.42,deck+.06,c,.09,.09,z0-z1);b.box('paint',0xffffff,0,deck+.06,z1,W*.9,.09,.08);b.tube('trim',DK,[-W*.38,H-.1,rb-.2],[W*.38,H-.1,rb-.2],.04);for(const s of[1,-1])b.tube('trim',DK,[s*W*.38,H-.1,rb-.2],[s*W*.38,deck,rb-.75],.04)}
  if(m.wing===1)b.box('paint',0xffffff,0,topY(-h+.15)+.05,-h+.14,W*.74,.03,.16,.2);
  if(m.wing>=2){const y=m.wing===3?1.12:.98;b.box('trim',DK,0,y,-h+.17,W*.86,.03,.3,.12);for(const s of[1,-1]){b.box('trim',DK,s*W*.3,(y+deck)/2,-h+.22,.03,y-deck+.08,.14);b.box('trim',DK,s*W*.43,y+.02,-h+.17,.02,.12,.32)}}
  if(m.type==='super')for(const s of[1,-1])b.box('trim',0x0a0b0c,s*(wid(-.35)-.005),.5,-.36,.05,.26,.3,0,0,s*-.1);
  b.box('snow',0xffffff,0,H+.05,(fr+rr)/2,W*nar*.8,.08,(fr-rr)*.96);b.box('snow',0xffffff,0,(nose+belt)/2+.07,(h+fb)/2-.05,W*.68,.05,(h-fb)*.72,Math.atan2(belt-nose,h-fb));
  return b}

function person(b,k,hip,sh,hand,foot,o={}){ // seated rider: jacket, trousers, helmet
  const J=o.j||0xa33324,T=0x20262e,G=0x101214;
  b.tube(k,J,hip,sh,.16,.2);b.ball(k,J,sh[0],sh[1],sh[2],.23,.13,.15);b.ball(k,T,hip[0],hip[1],hip[2],.18,.13,.17);
  b.arm={sh,hand};b.tube('aU',J,[0,0,0],[0,1,0],.075,.062);b.ball('aU',J,0,1,0,.062,.03,.062);b.tube('aL',J,[0,0,0],[0,1,0],.06,.045);b.ball('aH',G,0,0,0,.05,.05,.06);const hd=[0,sh[1]+.27,sh[2]+.08];b.ball(k,o.h||0xe9edf0,...hd,.145,.16,.17);b.ball(k,0x0d1115,0,hd[1]+.005,hd[2]+.055,.12,.07,.13);b.tube(k,G,sh,[0,sh[1]+.15,sh[2]+.05],.07);
  for(const s of[1,-1]){const S=[s*.21,sh[1]-.02,sh[2]],HN=[s*hand[0],hand[1],hand[2]],E=[s*(hand[0]*.5+.19),(S[1]+HN[1])/2-.09,(S[2]+HN[2])/2-.05];
    
    const P=[s*.1,hip[1],hip[2]],FT=[s*foot[0],foot[1],foot[2]],K=[s*.21,(hip[1]+foot[1])/2+.13,Math.max(hip[2],foot[2])+(o.k??.3)];
    b.tube(k,T,P,K,.1,.075);b.tube(k,T,K,FT,.072,.055);b.ball(k,T,...K,.077,.077,.077);b.box(k,G,FT[0],FT[1]-.03,FT[2]+.06,.09,.09,.26)}}

function bikeGeo(m){
  const b=new Builder(),{wb,r,type:t}=m,zf=wb/2,zr=-wb/2,DK=0x15181b,CR=0xc4cbd1,E=0x5d646a;m.zf=zf;m.zr=zr;
  const rake=t==='cruiser'?.62:t==='sport'?.38:.44,hy=t==='sport'?.86:t==='adv'?1.12:t==='cruiser'?1.02:1,hz=zf-rake*(hy-r)*.92;
  const steer=(col)=>{for(const s of[1,-1]){b.tube('trim',col,[s*.09,r,zf],[s*.09,hy,hz],.027,.032)}b.box('trim',DK,0,hy-.02,hz,.26,.05,.09)};
  const fend=(z,R2,a0,a1,mat)=>{const n=10,w=.075;for(let i=0;i<n;i++){const A=lerp(a0,a1,i/n),B=lerp(a0,a1,(i+1)/n),p=(a,x)=>[x,r+Math.sin(a)*R2,z+Math.cos(a)*R2];b.quad(mat,p(A,w),p(A,-w),p(B,-w),p(B,w),mat==='trim'?DK:0xffffff);b.quad(mat,p(A,w),p(B,w),p(B,-w),p(A,-w),mat==='trim'?DK:0xffffff)}};
  if(t==='scooter'){
    b.pre='f_';steer(CR);fend(zf,r+.05,.3,2.9,'paint');b.ball('paint',0xffffff,0,.95,hz+.06,.17,.13,.12);b.pre='';
    b.box('paint',0xffffff,0,.62,hz-.03,.42,.62,.07,-.28);b.box('paint',0xffffff,0,.27,.08,.36,.07,.62);b.box('trim',DK,0,.31,.08,.3,.02,.5);
    b.ball('paint',0xffffff,0,.52,zr+.12,.23,.27,.44);b.box('trim',DK,0,.79,zr+.2,.3,.1,.74);b.ball('trim',DK,0,.8,zr+.42,.15,.07,.2);
    b.pre='f_';b.add('head',new THREE.CylinderGeometry(.075,.075,.05,18),0xffffff,0,.96,hz+.17,Math.PI/2);b.pre='';b.box('tail',0xffffff,0,.6,zr-.31,.2,.06,.04);
    b.pre='f_';b.tube('trim',DK,[-.34,1.08,hz-.12],[.34,1.08,hz-.12],.017);b.tube('trim',CR,[0,.95,hz],[0,1.08,hz-.1],.03);
    for(const s of[1,-1]){b.tube('trim',DK,[s*.22,1.05,hz-.05],[s*.28,1.26,hz-.03],.008);b.ball('trim',DK,s*.28,1.27,hz-.03,.06,.04,.015)}b.pre='';
    b.box('trim',DK,-.16,.34,zr+.1,.1,.16,.4);m.eye=1.45;m.hl=[.96,hz+.2];
    person(b,'rider',[0,.9,zr+.36],[0,1.4,zr+.42],[.28,1.09,hz-.13],[.13,.38,.17],{j:0x2f6f8f,k:.05});return b}
  const sp=t==='sport',cz=t==='cruiser',ad=t==='adv',cl=t==='classic',rd=t==='roadster',seat=cz?.68:ad?.88:.8,ty=cz?.82:ad?.98:.88;
  b.pre='f_';steer(sp||ad?0xb88a2a:rd?0x1b1e21:CR);b.pre='';
  // engine, frame
  b.box('trim',E,0,.42,.05,.3,.26,.4);b.box('trim',CR,0,.36,.05,.36,.12,.2);
  for(const s of[1,-1]){b.add('trim',new THREE.CylinderGeometry(.125,.135,.05,24),rd?0x1c1f22:CR,s*.17,.4,.03,0,0,Math.PI/2);b.add('trim',new THREE.CylinderGeometry(.075,.08,.05,20),rd?0x33383c:E,s*.16,.43,.2,0,0,Math.PI/2);b.add('trim',new THREE.CylinderGeometry(.04,.04,.02,14),E,s*.2,.4,.03,0,0,Math.PI/2);b.tube('trim',CR,[s*.15,.29,-.08],[s*.27,.29,-.08],.014);
    b.pre=s>0?'f_':'';b.add('trim',new THREE.CylinderGeometry(r*.46,r*.46,.006,26),0x8d9499,s*.075,r,s>0?zf:zr,0,0,Math.PI/2);b.pre='';if(!sp)for(let i=0;i<8;i++)b.add('trim',new THREE.TorusGeometry(.027,.006,6,12),rd?0xa3231a:CR,s*.13,lerp(r+.09,seat-.1,i/7),lerp(zr+.06,zr+.18,i/7),Math.PI/2-.25)}
  b.tube('trim',0x2b2f33,[.085,.4,-.02],[.085,r+.04,zr],.012);b.tube('trim',0x2b2f33,[.085,.34,-.02],[.085,r-.04,zr],.012);b.tube('trim',0x0f1113,[.05,hy,hz],[.13,.6,.1],.008);
  if(cl||cz||rd){for(let i=0;i<6;i++)b.box('trim',i%2?CR:E,0,.55+i*.03,cz?.05:.08,.2,.018,.22);if(cz){for(let i=0;i<5;i++){b.box('trim',i%2?E:CR,0,.52+i*.04,.2,.2,.024,.18,.5);b.box('trim',i%2?E:CR,0,.52+i*.04,-.06,.2,.024,.18,-.5)}}}else b.box('trim',DK,0,.6,.14,.26,.2,.24,.3);
  b.tube('trim',DK,[0,hy-.06,hz],[0,.55,zr+.5],.035);b.tube('trim',DK,[0,hy-.12,hz],[0,.28,.22],.03);
  for(const s of[1,-1]){b.tube('trim',DK,[s*.1,.4,-.12],[s*.1,r,zr],.032);b.tube('trim',DK,[s*.12,.45,-.15],[s*.12,seat-.05,zr+.12],.02);if(!sp)b.tube('trim',CR,[s*.13,r+.03,zr+.04],[s*.12,seat-.06,zr+.2],.028)}
  // tank and seat
  b.ball('paint',0xffffff,0,ty,.13,.17,.14,.31,.12);if(rd)for(const s of[1,-1]){b.ball('trim',0x17191c,s*.13,ty-.02,.05,.045,.09,.14);b.box('trim',CR,s*.165,ty+.03,.2,.012,.03,.13)}if(cl)for(const s of[1,-1])b.ball('trim',CR,s*.135,ty,.16,.05,.075,.16);b.add('trim',new THREE.CylinderGeometry(.03,.03,.02,14),CR,0,ty+.145,.17);
  b.box('trim',0x1d1512,0,seat,cz?-.36:-.38,cz?.32:.25,.08,.5);b.ball('trim',0x1d1512,0,seat+.03,-.52,cz?.17:.13,.07,.2);
  // exhaust
  b.tube('trim',CR,[-.14,.5,.24],[-.17,.27,.1],.026);b.tube('trim',CR,[-.17,.27,.1],[-.17,.27,-.3],.026);
  if(sp||ad)b.tube('trim',0x2a2e32,[-.17,.3,-.35],[-.2,.58,zr-.05],.05,.062);else{b.tube('trim',CR,[-.17,.27,-.3],[-.18,rd?.4:.3,rd?zr+.16:zr-.1],.045,.055);if(cz)b.tube('trim',CR,[-.17,.38,-.2],[-.18,.41,zr-.1],.045,.055)}
  let hh;
  if(sp){
    // fairing
    const rg=[[zf+.2,.05,.7,.78],[zf+.08,.15,.58,.95],[zf-.12,.2,.42,1.02],[.3,.21,.24,.98],[.02,.19,.2,.8],[-.2,.15,.26,.62]].map(([z,w,y0,y1])=>[[w*.5,y0,z],[w,lerp(y0,y1,.3),z],[w,lerp(y0,y1,.7),z],[w*.55,y1,z],[-w*.55,y1,z],[-w,lerp(y0,y1,.7),z],[-w,lerp(y0,y1,.3),z],[-w*.5,y0,z]]);
    loft(b,rg,(i,j)=>i>=2&&(j===3)?null:[(j===0||j===6)?'trim':'paint',j===0||j===6?DK:0xffffff],['paint'],null);
    b.quad('glass',[.1,.93,zf+.09],[-.1,.93,zf+.09],[-.09,1.16,zf-.12],[.09,1.16,zf-.12]);b.quad('glass',[.1,.93,zf+.09],[.09,1.16,zf-.12],[-.09,1.16,zf-.12],[-.1,.93,zf+.09]);
    for(const s of[1,-1]){b.box('head',0xffffff,s*.075,.8,zf+.155,.1,.035,.05,0,s*.5,s*.25);b.pre='f_';b.tube('trim',DK,[s*.09,hy+.02,hz],[s*.32,hy,hz-.09],.017);b.pre='';b.tube('trim',DK,[s*.15,1,zf-.08],[s*.3,1.08,zf-.04],.008);b.ball('trim',DK,s*.32,1.09,zf-.04,.055,.03,.015)}
    b.ball('paint',0xffffff,0,.92,-.62,.11,.07,.3,.25);b.box('trim',DK,0,.98,-.6,.16,.05,.26,.25);b.box('tail',0xffffff,0,.97,-.9,.13,.03,.05);b.pre='f_';fend(zf,r+.035,.7,2.4,'paint');b.pre='';fend(zr,r+.035,.8,2,'trim');
    hh=[hy,hz-.09,.32];m.hl=[.8,zf+.2];person(b,'rider',[0,.98,-.42],[0,1.28,.02],[.31,hy+.01,hz-.1],[.18,.42,-.3],{j:0x1c1f24,h:0xc9252c,k:.42})
  }else{
    const by=cz?1.14:ad?1.22:1.08,bw=cz?.42:ad?.42:.36,bz=hz-(cz?.28:.14);
    b.pre='f_';b.tube('trim',CR,[0,hy,hz],[0,by-.03,hz-.05],.03);for(const s of[1,-1]){b.tube('trim',CR,[0,by-.03,hz-.05],[s*bw*.6,by,hz-.07],.015);b.tube('trim',DK,[s*bw*.6,by,hz-.07],[s*bw,by-.01,bz],.018);b.tube('trim',CR,[s*bw*.75,by,bz+.06],[s*(bw-.03),by+.2,bz+.08],.007);b.ball('trim',DK,s*bw,by+.21,bz+.08,.06,.045,.015)}
    fend(zf,r+.045,ad?.7:.35,ad?2.2:2.7,ad||rd?'trim':'paint');b.pre='';fend(zr,r+.05,rd?1.2:.9,cz?3.2:rd?2.4:2.9,ad||rd?'trim':'paint');
    const ly=hy-(ad?.02:.08);b.pre='f_';b.add('trim',new THREE.CylinderGeometry(.1,.07,.13,20),CR,0,ly,hz+.12,Math.PI/2);b.add('head',new THREE.CylinderGeometry(.085,.085,.03,20),0xffffff,0,ly,hz+.19,Math.PI/2);b.ball('trim',DK,0,ly+.13,hz+.06,.06,.05,.03);b.pre='';
    b.pre='f_';b.add('trim',new THREE.CylinderGeometry(.062,.055,.05,26),0xc4cbd1,0,by+.03,hz-.02,-.75);b.add('trim',new THREE.CylinderGeometry(.054,.054,.053,26),0x0d0f11,0,by+.031,hz-.021,-.75);b.box('trim',0xc23a1a,.008,by+.055,hz-.044,.005,.003,.045,-.75,.5);for(const s of[1,-1]){b.tube('trim',DK,[s*(bw-.13),by,bz+.015],[s*(bw+.012),by-.01,bz-.002],.0235);b.tube('trim',CR,[s*(bw-.15),by+.005,bz+.06],[s*(bw-.01),by,bz+.07],.006)}b.pre='';
    b.box('tail',0xffffff,0,cz?.66:.78,zr-.18,.12,.06,.05);b.box('trim',DK,0,cz?.66:.78,zr-.1,.05,.04,.16);b.box('trim',0xe8e4d0,0,cz?.52:.64,zr-.26,.22,.12,.02,-.2);
    if(ad){b.pre='f_';b.box('paint',0xffffff,0,.96,zf-.05,.12,.05,.36,.12);b.quad('glass',[.14,1.08,hz+.2],[-.14,1.08,hz+.2],[-.13,1.42,hz+.03],[.13,1.42,hz+.03]);b.quad('glass',[.14,1.08,hz+.2],[.13,1.42,hz+.03],[-.13,1.42,hz+.03],[-.14,1.08,hz+.2]);b.pre='';for(const s of[1,-1]){b.box('trim',CR,s*.3,.72,zr+.02,.2,.34,.4);b.box('trim',DK,s*.3,.9,zr+.02,.21,.03,.41);b.ball('paint',0xffffff,s*.13,.9,.32,.08,.16,.2)}b.box('trim',CR,0,1.02,zr,.34,.24,.32)}
    m.hl=[ly,hz+.22];person(b,'rider',[0,seat+.13,cz?-.42:-.32],[0,seat+.65,cz?-.36:-.18],[bw-.04,by,bz],cz?[.24,.36,.5]:[.2,.36,-.02],{j:cz?0x2a221e:ad?0xb5862c:0x5b3b26,h:cz?0x15181b:0xe9edf0,k:cz?.0:.25})
  }
  return b}

const LAMP={head:1,tail:1,iL:1,iR:1,rev:1},paintOf=(m,ci)=>m.ms?VM.paint(paintKey(m),ci):MAT.paint[ci];
let PAINTC=[];const GEO={},MAT={};
function initMats(){
  { // what turning spokes look like through an open shutter: soft rings between hub and rim
    const S=128,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),d=x.createImageData(S,S);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const r=Math.hypot(i-S/2+.5,j-S/2+.5)/(S/2),k=(j*S+i)*4,a=Math.atan2(j-S/2,i-S/2),l=(r<.2?150:r>.9?168:96+26*Math.sin(r*31)+14*Math.sin(r*73))*(.88+.12*Math.cos(a*2+.8));d.data[k]=l;d.data[k+1]=l*1.02;d.data[k+2]=l*1.05;d.data[k+3]=r>1?0:r<.2?120:r>.9?130:205}x.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;MAT.wblur=new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.42,metalness:.55})}const S=o=>new THREE.MeshStandardMaterial(o);
  MAT.trim=PBR.trim(S({vertexColors:true,envMapIntensity:1.25}));MAT.glass=S({color:0x0c1518,roughness:.03,metalness:.7,envMapIntensity:2,transparent:true,opacity:.6,depthWrite:false});
  MAT.head=PBR.lens(S({color:0xb9c4cc,emissive:0xfff1d8,emissiveIntensity:1.5,roughness:.08,metalness:.5}),24);MAT.tail=PBR.lens(S({color:0x7a0a0a,emissive:0xff1a10,emissiveIntensity:.8,roughness:.12}),38);MAT.brake=PBR.lens(S({color:0x7a0a0a,emissive:0xff0d06,emissiveIntensity:2.3,roughness:.12}),38);
  MAT.rider=PBR.triplanar(S({vertexColors:true,roughness:.8}),PBR.cloth,5,.5,'1.',true);MAT.snow=PBR.triplanar(S({color:0xf4f8ff,roughness:.9}),PBR.rock,.9,.5,'1.',true);MAT.wheel=PBR.trim(S({vertexColors:true,envMapIntensity:1.25}),1);
  MAT.paint=PAINT.map((c,i)=>PBR.paint(new THREE.MeshPhysicalMaterial({color:c,roughness:.36,metalness:i===1||i===7?.12:.55,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5}),1));MAT.ind=S({color:0x7a4312,roughness:.2});MAT.indOn=S({color:0xff9a30,emissive:0xff7a10,emissiveIntensity:2.6});MAT.rev=S({color:0x9aa4aa,roughness:.15,metalness:.3});MAT.revOn=S({color:0xffffff,emissive:0xf4f8ff,emissiveIntensity:2});MAT.dead=S({color:0x23272a,roughness:.5,metalness:.4});
  MAT.ipaint=[.55,.12].map(me=>PBR.paint(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.36,metalness:me,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5})));MAT.paint.forEach((m,i)=>m.userData.ci=i);PAINTC=PAINT.map(c=>new THREE.Color(c));
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(2,4,8,.85)');g.addColorStop(.6,'rgba(2,4,8,.5)');g.addColorStop(1,'rgba(2,4,8,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  MAT.blob=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})}

function makeVehicle(id,ci,opt={}){
  const m=MODELS[id];let G=GEO[id];
  if(!G&&m.ms)G=GEO[id]=m.vin?VM.near(m):VM.car(m);if(!G){const b=m.bike?bikeGeo(m):carGeo(m);G=GEO[id]={arm:b.arm};for(const k in b.m)G[k]=b.geo(k);G.wheel=m.bike?wheelGeo(m.r,m.type==='cruiser'?.16:.13,m.type==='classic'||m.type==='cruiser'?18:m.type==='adv'?14:m.type==='roadster'?7:6,true):wheelGeo(m.r,m.r*.68,m.sp)}
  const root=new THREE.Group(),lean=new THREE.Group(),body=new THREE.Group();root.add(lean);lean.add(body);
  const v={id,m,ci,root,lean,body,wheels:[],x:0,y:0,z:0,yaw:0,vx:0,vz:0,vy:0,steer:0,pitch:0,roll:0,spin:0,bodyRoll:0,bodyPitch:0,speed:0,parts:{},M:m.vin?MAT.N:m.ms?MAT.T:MAT};
  if(m.vin)VM.assemble(v,G);else{
  for(const k of['paint','trim','glass','head','tail','snow','rider','sw','iL','iR','rev'])if(G[k]){const me=new THREE.Mesh(G[k],k==='paint'?paintOf(m,ci):(k in LAMP?v.M:MAT)[k==='sw'?'trim':k==='iL'||k==='iR'?'ind':k]);me.castShadow=!['head','tail','sw','iL','iR','rev'].includes(k);if(k==='sw')me.position.set(...m.sw);me.receiveShadow=k==='paint'||k==='trim';if(k==='glass'){me.castShadow=false;me.renderOrder=6}v.parts[k]=me;body.add(me)}
  if(m.door){v.door=new THREE.Group();v.door.position.set(m.door[0],0,m.door[1]);for(const k of['d_paint','d_trim','d_glass'])if(G[k]){const me=new THREE.Mesh(G[k],k==='d_paint'?paintOf(m,ci):MAT[k.slice(2)]);me.position.set(-m.door[0],0,-m.door[1]);me.castShadow=k!=='d_glass';if(k==='d_glass')me.renderOrder=6;v.parts[k]=me;v.door.add(me)}body.add(v.door)}
  if(m.bike){const hy=m.type==='sport'?.86:m.type==='adv'?1.12:m.type==='cruiser'?1.02:1,rake=m.type==='cruiser'?.62:m.type==='sport'?.38:.44,hz=m.zf-rake*(hy-m.r)*.92;
    v.pivot=V3(0,hy,hz);v.axis=V3(0,hy-m.r,hz-m.zf).normalize();v.fork=new THREE.Group();v.fork.position.copy(v.pivot);v.front=new THREE.Group();v.front.position.copy(v.pivot).negate();v.fork.add(v.front);lean.add(v.fork);
    for(const k of['paint','trim','glass','head'])if(G['f_'+k]){const me=new THREE.Mesh(G['f_'+k],k==='paint'?paintOf(m,ci):MAT[k]);me.castShadow=k==='paint'||k==='trim';if(k==='glass')me.renderOrder=6;v.parts['f_'+k]=me;v.front.add(me)}
    v.arms=[];for(const s of[1,-1]){const a=['aU','aL','aH'].map(k=>{const me=new THREE.Mesh(G[k],MAT.rider);me.castShadow=true;v.parts.rider.add(me);return me});v.arms.push([s,...a])}v.A=G.arm;v.ls=9}
  if(v.parts.snow)v.parts.snow.visible=!!opt.snow;if(v.parts.rider)v.parts.rider.visible=!!opt.rider;
  const wx=m.bike?[0]:m.ms?[m.wx,-m.wx]:[m.W/2-m.r*.34-.01+(m.flare||0),-(m.W/2-m.r*.34-.01+(m.flare||0))];
  for(const z of[m.zf,m.zr])for(const x of wx){const p=new THREE.Group(),w=new THREE.Mesh(m.ms&&x<0?G.wheelR:G.wheel,m.ms?VM.wheel(VM.C.cars[m.ms].wt):MAT.wheel);w.castShadow=true;p.position.set(x,m.r,z);p.add(w);const bl=[];for(const s of m.bike?[1,-1]:[Math.sign(x)||1]){if(!G.blur){G.blur=new THREE.CircleGeometry(m.r*(m.bike?.72:.63),30);G.blur.rotateY(Math.PI/2)}const d=new THREE.Mesh(G.blur,MAT.wblur);d.position.x=s*(m.bike?.035:m.r*.68*.44);d.rotation.y=s>0?0:Math.PI;d.visible=false;d.renderOrder=4;p.add(d);bl.push(d)}(m.bike?(z>0?v.front:lean):root).add(p);v.wheels.push({p,w,bl,front:z>0})}}
  if(v.parts.rider)v.parts.rider.visible=!!opt.rider;if(v.parts.stand)v.parts.stand.visible=!opt.rider;
  const bl=new THREE.Mesh(new THREE.PlaneGeometry(m.W*1.5,m.L*1.22),MAT.blob);bl.rotation.x=-Math.PI/2;bl.position.y=.04;bl.renderOrder=3;root.add(bl);
  return v}
const _q=new THREE.Quaternion(),_u=V3(0,1,0),_d=V3();
// Front end turns about the steering head; arms are re-aimed at the grips.
function steerBike(v){if(Math.abs(v.steer-v.ls)<.002)return;v.ls=v.steer;v.fork.quaternion.setFromAxisAngle(v.axis,v.steer);if(!v.arms.length)return;const{sh,hand}=v.A;
  const seg=(me,a,b)=>{_d.copy(b).sub(a);const l=_d.length();me.position.copy(a);me.quaternion.setFromUnitVectors(_u,_d.divideScalar(l));me.scale.set(1,l,1)};
  for(const[s,U,Lo,H]of v.arms){const S=V3(s*.21,sh[1]-.02,sh[2]),h=V3(s*hand[0],hand[1],hand[2]).sub(v.pivot).applyQuaternion(v.fork.quaternion).add(v.pivot),E=V3(s*(hand[0]*.5+.19),(S.y+h.y)/2-.09,(S.z+h.z)/2-.05);seg(U,S,E);seg(Lo,E,h);H.position.copy(h)}}
const setPaint=(v,ci)=>{v.ci=ci;const p=paintOf(v.m,ci);for(const k of['paint','d_paint','f_paint'])if(v.parts[k])v.parts[k].material=p;v.meshes=null};
function poseVehicle(v){v.moved=true;if(v.tw)for(const[a,b]of v.tw)a.material=b.material;v.root.position.set(v.x,v.y,v.z);v.root.rotation.set(-v.pitch,v.yaw,v.roll,'YXZ');
  if(v.m.bike){v.lean.rotation.z=v.bodyRoll;steerBike(v)}else{if(v.parts.sw)v.m.tri?v.parts.sw.rotation.set(0,v.steer,0):v.parts.sw.rotation.set(v.m.swr??.38,0,-(v.sw??v.steer*3));v.body.rotation.z=v.bodyRoll;v.body.rotation.x=v.bodyPitch;v.body.position.y=v.heave||0}
  const fast=Math.abs(v.speed)>(WIRE.has(v.id)?4:7)&&save.set.mb>0;for(const w of v.wheels){for(const d of w.bl)d.visible=fast;if(w.dy!==undefined)w.p.position.y=(w.r??v.m.r)+w.dy;w.w.rotation.x=v.spin;if(w.front&&!v.m.bike)w.p.rotation.y=v.steer}}
