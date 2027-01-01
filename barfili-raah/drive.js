// Vehicle dynamics: engine torque, gearbox, tyre grip by surface and weather, suspension, weight transfer, damage.
const SURF=['Asphalt','Snow','Ice','Gravel','Mud','Grass','Water'],G_STEER=[1,.74,.24,.76,.66,.84,.5],G_ROLL=[.012,.1,.018,.06,.17,.05,.7],G_BUMP=[.004,.02,.004,.034,.045,.018,.02];
const GEARS=[.16,.28,.42,.58,.77,1.03];
function specs(m){if(m.k)return m.k;const ev=!!m.ev,g=ev?[1.02]:GEARS,k={ev,g,mass:Math.round(m.bike?185+m.top*.16:m.tri?420:m.L*m.W*m.H*118),red:m.bike?(m.type==='sport'?12500:7200):m.type==='super'?8800:ev?14000:m.type==='bus'||m.type==='truck'||m.type==='pickup'?4600:6600};
  k.share=m.bike?.92:['suv','cuv','off','pickup'].includes(m.type)||ev?1:.76;k.force=(i,r)=>m.a*1.2*tq(r,ev)*(ev?1.15:Math.pow(.42/g[i],.62));const top=m.top/3.6;k.aero=Math.max(.0002,(k.force(g.length-1,1/g[g.length-1]*.98)-G_ROLL[0]*top-.3)/(top*top));return m.k=k}
// torque against engine speed (0 idle .. 1 redline)
const tq=(r,ev)=>ev?(r<.34?1:Math.max(.2,.34/r)):r>1.01?0:Math.max(.34,1-1.55*(r-.64)*(r-.64)-(r<.2?(.2-r)*1.4:0));
function mu(v){const m=v.m,s=v.su,wet=W.wet.value,cov=W.cover.value;let g=G_STEER[s]*(s?clamp(m.gr*m.gr,.8,1.5):m.gr);if(s===0)g*=lerp(1-.2*sstep(.35,1,wet),.55*clamp(m.gr,.9,1.25),sstep(.25,.9,cov));else if(s===1)g*=1-.12*cov;else if(s>2)g*=1-.18*sstep(.4,1,wet);return g*(1-.16*(v.wear||0))}

// Spokes that pass more than half their spacing in one picture look as if they turn backwards. The shown turn stays under that; the blur disc shows the speed.
const WIRE=new Set([26,27,29,32,33,34,39,40,41]),roll=(w,dt,m)=>{const c=(WIRE.has(m.id)?.045:.1)/Math.max(.006,G.fd||.0167);return Math.max(-c,Math.min(c,w))*dt};
function drive(v,I,dt){const m=v.m,K=specs(m),S=save.set,s=Math.sin(v.yaw),c=Math.cos(v.yaw),top=m.top/3.6;v.su=surface(v.x,v.z);const su=v.su,gr=mu(v),w2=m.wb/2,hw=m.W/2;
  let vl=v.vx*s+v.vz*c,vs=v.vx*c-v.vz*s;const hf=ground(v.x+s*w2,v.z+c*w2),hr=ground(v.x-s*w2,v.z-c*w2),hl=ground(v.x+c*hw,v.z-s*hw),hh=ground(v.x-c*hw,v.z+s*hw),gy=(hf+hr)/2,slope=(hf-hr)/m.wb,on=v.y<=gy+.14,av=Math.abs(vl);
  /* --- gearbox --- */
  const n=K.g.length;v.gear=v.gear??1;v.sh=Math.max(0,(v.sh||0)-dt);const rOf=g=>av/(top*K.g[Math.max(0,Math.min(n,g)-1)]);
  if(I.brk>0&&vl<.5&&!(I.thr>0)&&!m.bike)v.gear=-1;else if(v.gear<1&&(I.thr>0||vl>.6)&&vl>-1.2)v.gear=1;
  const shift=d=>{const g=v.gear+d;if(g<1||g>n||v.sh>0)return;if(d<0&&rOf(g)>1.02)return;v.gear=g;v.sh=K.ev?0:m.bike?.11:.2;v.jolt=d*.5;if(v===P.veh)shiftSound(d)};
  if(v.gear>0){if(S.trans==='man'&&v===P.veh){if(I.up)shift(1);if(I.dn)shift(-1)}else{const r=rOf(v.gear);if(r>(I.thr>.6?.93:.56)&&vl>1)shift(1);else if(v.gear>1&&(r<.3||(I.thr>.85&&rOf(v.gear-1)<.82&&r<.5)))shift(-1)}}I.up=I.dn=0;
  const g=v.gear<1?1:v.gear,rr=rOf(g),want=clamp(Math.max(.12+rr*.88,I.thr*(av<5&&g<2?.42:0)),.12,1.02);v.rpm=(v.rpm??.12)+(want-(v.rpm??.12))*Math.min(1,dt*(v.sh>0?16:10));
  /* --- forces along the car --- */
  let spin=0,lock=0;if(on){let a=0;const hp=1-.35*sstep(.25,1,v.dmg||0),dry=(v.fuel??1)<=0;let power=I.thr;if(dry)power=Math.min(power,av<5.5?.35:0);
    if(power>0&&v.gear>0){if(vl<-1)a+=12*Math.min(1,gr)*power;else{let f=power*K.force(g-1,rr)*hp*(v.sh>0?.12:1);const lim=9.7*gr*K.share*(1+clamp((v.acc||0)*.012,-.1,.14));if(f>lim){if(S.tc||v!==P.veh)f=lim;else{spin=clamp((f-lim)/lim,0,1.5);f=lim*(1-.22*Math.min(1,spin))}}a+=f}}
    if(I.brk>0){if(vl>.5){const lim=13*Math.min(1.05,gr+.06);let b=I.brk*lim;if(!S.abs&&v===P.veh&&I.brk>.85&&av>5){lock=1;b*=.8}a-=b}else if(!m.bike)a-=I.brk*4.6*Math.min(1,gr+.2)*Math.max(0,1+vl/8.5)}
    if(I.hb&&av>.3)a-=Math.sign(vl)*6*gr;if(!I.thr&&!I.brk&&av>1)a-=Math.sign(vl)*(K.ev?1.5:.35+v.rpm*.9);
    // slipstream behind other traffic
    let slip=1;if(v===P.veh&&av>24){for(const o of traffic){const dx=o.x-v.x,dz=o.z-v.z,f=dx*s+dz*c;if(f>4&&f<22&&Math.abs(dx*c-dz*s)<1.6){slip=.72;break}}}v.tow=slip<1;
    a-=K.aero*vl*av*slip+vl*(G_ROLL[su]+(su===0?.05*W.cover.value:0))+Math.sign(vl)*Math.min(av*4,.3);a-=slope*9*(av>.6||I.thr||I.brk?1:0);const v0=vl;vl+=a*dt;if(!I.thr&&!I.brk&&av<.15)vl=0;if(v0>0&&vl<0&&I.brk&&!I.thr)vl=0;if(m.bike&&(vl<0||I.brk>0&&vl<.5&&!I.thr)){vl=0;if(v0<0)v.dx=v.dz=0}v.acc=(v.acc||0)+((vl-v0)/dt-(v.acc||0))*Math.min(1,dt*10);
    /* --- steering --- */
    let yr;if(m.bike){const was=v.ln||0,tg=I.steer*.57*clamp(gr,.4,1)*sstep(1,10,av);v.ln=was+clamp((tg-was)*Math.min(1,dt*8),-2.8*dt,2.8*dt);v.bar=(v.bar||0)+(I.steer*.46*(1-sstep(2,8,av))-(v.bar||0))*Math.min(1,dt*5);
      yr=(vl>0?16.5*Math.tan(v.ln)/Math.max(av,5.5):0)+vl/m.wb*Math.tan(v.bar);const vis=av<1?v.bar:clamp(Math.atan(yr*m.wb/vl),-.4,.4);v.steer+=(vis-v.steer)*Math.min(1,dt*8);v.yr=(v.yr||0)+(yr*(I.hb?1.15:1)-(v.yr||0))*Math.min(1,dt*(su===2?3:8))}
    else{const st=I.steer*.74/(1+Math.pow(av/19,1.5));v.steer+=(st-v.steer)*Math.min(1,dt*15);yr=vl/m.wb*Math.tan(v.steer);
      // load on the front axle: braking bites, power washes wide
      const load=1+clamp(-(v.acc||0)*.018,-.12,.16),lim=17*gr*load/Math.max(4,av)+.2;yr=clamp(yr,-lim,lim)*(I.hb?1.55:1)*(lock?.3:1)*(1+spin*.35);v.yr=(v.yr||0)+(yr-(v.yr||0))*Math.min(1,dt*(su===2?4:16))}
    if(m.bike&&av<.6&&I.brk>0&&!(I.thr>0))v.yr+=(I.steer*1.9-v.yr)*Math.min(1,dt*6);
    v.yaw+=v.yr*dt;vs*=Math.exp(-dt*(I.hb?1.5:7.5)*gr*(m.bike?1.4:1));const s2=Math.sin(v.yaw),c2=Math.cos(v.yaw);v.vx=s2*vl+c2*vs;v.vz=c2*vl-s2*vs;
    const k=Math.min(1,dt*(I.hb?2.2:lock?3:11/(1+spin*2.4))*gr);v.dx=(v.dx??v.vx)+(v.vx-(v.dx??v.vx))*k;v.dz=(v.dz??v.vz)+(v.vz-(v.dz??v.vz))*k;v.slip=v.dx*c2-v.dz*s2}
  else{v.dx=v.dx??v.vx;v.dz=v.dz??v.vz;v.airT=(v.airT||0)+dt}
  v.x=clamp(v.x+(v.dx??v.vx)*dt,-HALF+70,HALF-70);v.z=clamp(v.z+(v.dz??v.vz)*dt,-HALF+70,HALF-70);
  collide(v);
  /* --- height, suspension, body motion --- */
  const g2=(ground(v.x+s*w2,v.z+c*w2)+ground(v.x-s*w2,v.z-c*w2))/2;v.vy-=19*dt;v.y+=v.vy*dt;if(v.y<=g2){if(v.vy<-5){thud(-v.vy*.6);v.hv=(v.hv||0)+v.vy*.05;if(v===P.veh){shake=Math.min(1,shake-v.vy*.05);if(v.vy<-11)hurt(v,0,1,-v.vy-6)}if(v.airT>.45&&v===P.veh)award('air',v.airT)}v.airT=0;v.y=lerp(v.y,g2,g2-v.y<.3?Math.min(1,dt*22):1);v.vy=clamp(slope*vl,-14,14)}
  if(on){const k=Math.min(1,dt*11);v.pitch+=(Math.atan(slope)-v.pitch)*k;v.roll+=((m.bike?0:Math.atan((hl-hh)/m.W))-v.roll)*k}
  const bump=G_BUMP[su]*Math.min(1,av/14),lat=(v.yr||0)*vl,soft=['suv','off','pickup','van','bus','truck','auto','cuv','vint'].includes(m.type)?1.45:m.type==='super'?.6:1;
  // springs: pitch under power and brakes, roll in corners, heave over bumps
  const spr=(x,xv,tg,k,d)=>{const a=(tg-v[x])*k-(v[xv]||0)*d;v[xv]=(v[xv]||0)+a*dt;v[x]+=v[xv]*dt};v.bodyPitch=v.bodyPitch||0;v.heave=v.heave||0;v.jolt=(v.jolt||0)*Math.exp(-dt*9);
  if(m.bike)v.bodyRoll=-(v.ln||0);else{spr('bodyPitch','bpv',clamp(-(v.acc||0)*.0046*soft-v.jolt*.02,-.06,.075),95,11);spr('bodyRoll','brv',clamp(lat*.0068*soft,-.1,.1),85,10);v.hv=(v.hv||0)+((0-v.heave)*150-(v.hv||0)*13+noise(v.x*1.9,v.z*1.9)*bump*900)*dt;v.heave=clamp(v.heave+v.hv*dt,-.1,.1)}
  const tp=Math.tan(v.pitch),tr=Math.tan(v.roll);for(const w of v.wheels){const px=w.x??(w.x=w.p.position.x),pz=w.z??(w.z=w.front?m.zf:m.zr),t=m.bike?0:clamp(ground(v.x+s*pz+c*px,v.z+c*pz-s*px)-(v.y+pz*tp+px*tr)+noise(v.x*2.3+px*9,v.z*2.3+pz*9)*bump*1.6,-.1,.12);w.dy=(w.dy||0)+((on?t:-.09)-(w.dy||0))*Math.min(1,dt*26)}
  v.speed=vl;v.spin+=lock?0:roll(vl/m.r+(spin+(I.thr&&su?I.thr*.15:0))*32,dt,m);v.on=on;v.wspin=spin;v.lock=lock;poseVehicle(v);
  const sl=Math.abs(v.slip||0);v.skid=on?clamp(Math.max(sl/5-.35,spin*.9,lock*.8,I.hb&&av>4?.6:0),0,1)*(su===0?1:.4):0;
  if(on&&av>3){const wetS=su===0?W.wet.value*sstep(.3,1,W.wet.value):0,pr=su===5?clamp(av/60+sl/7,0,.6):su?clamp(av/16+sl/6,0,1):Math.max(wetS*clamp(av/18,0,1),v.skid*.8);if(pr>.05&&Math.random()<pr*dt*70){const o=m.bike?0:(Math.random()<.5?1:-1)*m.W*.42;puff(v.x+s*m.zr+c*o,v.y+.15,v.z+c*m.zr-s*o,v.dx*.35+rand(1),1+Math.random()*(su===4?2.6:1.5),v.dz*.35+rand(1),su===1||su===2?0:su===6?1:su===0?(v.skid>.3&&wetS<.4?3:1):2)}}
  // clouds from sliding or spinning tyres: rubber smoke on dry road, plumes of powder on snow
  if(on&&(av>3||spin>.4)&&(su?su!==4&&su!==3&&sl>2.2:v.skid>.22&&W.wet.value<.5))for(const e of m.bike?[0]:[1,-1])if(Math.random()<Math.min(1.2,su?sl*.14:v.skid*1.15)*dt*(TOUCH?34:64)){const o=e*(m.W/2-.18);puff(v.x+s*m.zr+c*o+rand(.12),v.y+.18,v.z+c*m.zr-s*o+rand(.12),v.dx*.32+rand(.7),.35+Math.random()*(su?1.3:.6),v.dz*.32+rand(.7),su>4?2:su?0:3)}
  if(v===P.veh){if(m.bike)noReverse(v,I,av,dt);marks(v,on&&(su===1||su===3||su===4||su===5&&sl>1.5)?1:on&&v.skid>.25?2:0);const d=av*dt;if(!m.k.ev||1)v.fuel=Math.max(0,(v.fuel??1)-d/52000*(1+I.thr*1.4));v.wear=Math.min(1,(v.wear||0)+(v.skid*dt*.004+d/900000));W.dirt.value=clamp(W.dirt.value+(su===4||su===3?d*.0005:su===1||su===5?d*.00016:d*.00002)-W.rain.value*dt*.006,.12,1);save.st.dist+=d;save.st.top=Math.max(save.st.top,av*3.6)}}

// Motorcycles have no reverse gear. The rider is told once or twice how to get out of a tight spot.
let nrT=0,nrN=0,nrB=0,nrS=0;
function noReverse(v,I,av,dt){nrT=Math.max(0,nrT-dt);const b=I.brk>0&&!(I.thr>0)&&!exitReq&&!job;if(b&&!nrB)nrS=av<.3?1:0;nrB=b;if(!b||!nrS||av>.3||nrT>0||nrN>2)return;nrN++;nrT=25;toast('Motorcycles have no reverse. Hold the brake and steer to turn round',3.6)}

/* ---------- collisions ---------- */
function collide(v){v.px=v.dx;v.pz=v.dz;const m=v.m,n=m.bike?1:Math.max(2,Math.round(m.L/m.W)),R=m.bike?.45:m.W/2,s=Math.sin(v.yaw),c=Math.cos(v.yaw),K=specs(m);
  for(let i=0;i<n;i++){const o=n>1?lerp(-m.L/2+R,m.L/2-R,i/(n-1)):0,q=hit(v.x+s*o,v.z+c*o,R);if(!q)continue;v.x+=q[0]*q[2];v.z+=q[1]*q[2];const vn=v.dx*q[0]+v.dz*q[1];if(vn<0){const tx=-q[1],tz=q[0],vt=v.dx*tx+v.dz*tz,bounce=-vn*.22;v.dx=tx*vt*.93+q[0]*bounce;v.dz=tz*vt*.93+q[1]*bounce;v.vx=v.dx;v.vz=v.dz;v.yaw+=clamp((o>0?1:-1)*(q[0]*c-q[1]*s)*-vn*.012,-.09,.09);if(vn<-2.5)impact(v,-q[0],-q[1],-vn)}}
  for(const list of[traffic,parked])for(const o of list){if(o===v)continue;const d=Math.hypot(o.x-v.x,o.z-v.z);if(d>8.5||!o.root.visible)continue;const RR=m.bike?.55:m.W*.52,RO=o.m.bike?.5:o.m.W*.52;for(let i=0;i<n;i++)for(let e=-1;e<=1;e++){const a=n>1?lerp(-m.L/2+R,m.L/2-R,i/(n-1)):0,b=e*(o.m.L/2-RO),X=o.x+Math.sin(o.yaw)*b-(v.x+s*a),Z=o.z+Math.cos(o.yaw)*b-(v.z+c*a),D=Math.hypot(X,Z)||1,pen=RR+RO-D;if(pen<=0)continue;
    const nx=X/D,nz=Z/D,m1=K.mass,m2=specs(o.m).mass,k1=m2/(m1+m2),ov=o.pv||(o.pv=[0,0,0]),ox=ov[0]+(o.path?Math.sin(o.yaw)*o.cur:0),oz=ov[1]+(o.path?Math.cos(o.yaw)*o.cur:0);v.x-=nx*pen*k1;v.z-=nz*pen*k1;shove(o,nx*pen*(1-k1),nz*pen*(1-k1));const vn=(v.dx-ox)*nx+(v.dz-oz)*nz;
    if(vn>0){const j=1.25*vn/(1/m1+1/m2);v.dx-=nx*j/m1;v.dz-=nz*j/m1;v.vx=v.dx;v.vz=v.dz;ov[0]+=nx*j/m2;ov[1]+=nz*j/m2;ov[2]+=clamp((X*nz-Z*nx)*.02*vn*e,-1.2,1.2);if(o.path){o.wait=2.4;o.cur=0}if(vn>2.5){impact(v,nx,nz,vn*(.5+k1*.6));dent(o,-nx,-nz,vn*.7)}}}}}
const shove=(o,x,z)=>{if(o.path){o.kx+=x;o.kz+=z}else{o.x+=x;o.z+=z;o.y=ground(o.x,o.z);poseVehicle(o)}};
// knocked vehicles slide to rest
function slideOthers(dt){for(const list of[traffic,parked])for(const o of list){const p=o.pv;if(!p)continue;const sp=Math.hypot(p[0],p[1]);if(sp<.05){o.pv=null;continue}shove(o,p[0]*dt,p[1]*dt);if(!o.path){o.yaw+=p[2]*dt;const q=hit(o.x,o.z,o.m.bike?.4:o.m.W*.5);if(q){o.x+=q[0]*q[2];o.z+=q[1]*q[2];p[0]*=-.2;p[1]*=-.2}}const f=Math.max(0,1-dt*7/sp);p[0]*=f;p[1]*=f;p[2]*=Math.exp(-dt*3)}}
let shake=0;
function impact(v,nx,nz,sp){thud(sp);if(v!==P.veh)return;shake=Math.min(1,shake+sp*.05);save.st.crash++;hurt(v,nx,nz,sp);dent(v,nx,nz,sp);if(drift.pts>0)drift.pts=drift.t=0;if(v.m.bike&&sp>7.5&&v.live)FALL.start(v,nx,nz,sp)}
function hurt(v,nx,nz,sp){if(save.set.damage===0)return;v.dmg=Math.min(1,(v.dmg||0)+Math.max(0,sp-3)*.011);const s=Math.sin(v.yaw),c=Math.cos(v.yaw),f=nx*s+nz*c;v.zone=v.zone||[0,0];if(f>.4)v.zone[0]+=sp*.03;if(f<-.4)v.zone[1]+=sp*.03;
  if(v.zone[0]>.7&&v.parts.head&&!v.dead){v.dead=1;v.parts.head.material=v.M.dead;if(v.parts.f_head)v.parts.f_head.material=v.M.dead;if(v===P.veh)toast('Headlights broken. Visit a service centre',3)}}
// Pushes body panels in around the point of impact. The first dent gives this car its own copy of the mesh.
function dent(v,nx,nz,sp){if(sp<4||save.set.damage===0)return;const s=Math.sin(v.yaw),c=Math.cos(v.yaw),dx=nx*c-nz*s,dz=nx*s+nz*c,m=v.m,k=1/Math.max(Math.abs(dx)/(m.W/2),Math.abs(dz)/(m.L/2),.01),px=dx*k,pz=dz*k,amt=clamp((sp-3)*.018,.02,.26),R=.55+amt*2.2;
  for(const n of['paint','trim','glass','head','tail','d_paint','d_trim','iL','iR','rev','f_paint','f_trim','f_head']){const p=v.parts[n];if(!p||!p.geometry||!p.geometry.attributes.position)continue;if(!p.own){p.geometry=p.geometry.clone();p.own=1;v.meshes=null}const P2=p.geometry.attributes.position,N2=p.geometry.attributes.normal;let ch=0;for(let i=0;i<P2.count;i++){const x=P2.getX(i),y=P2.getY(i),z=P2.getZ(i),d=Math.hypot(x-px,(y-.6)*.7,z-pz);if(d<R){const w=(1-d/R)**1.6,q=amt*w*(.7+.6*noise(x*5+v.id,z*5+y*4));P2.setXYZ(i,x-dx*q,y-q*.12,z-dz*q);N2.setXYZ(i,N2.getX(i)+noise(x*7,z*7+y*5)*w*.7,N2.getY(i)+noise(z*8,x*7)*w*.5,N2.getZ(i)+noise(y*7,x*6)*w*.7);ch=1}}if(ch)P2.needsUpdate=N2.needsUpdate=true}}
function repair(v){seatView(v,false);v.dmg=0;v.dead=0;v.zone=[0,0];v.wear=0;for(const n in v.parts){const p=v.parts[n];if(p.own){p.geometry.dispose();p.geometry=GEO[v.id][n];p.own=0}}if(v.parts.head)v.parts.head.material=v.M.head;if(v.parts.f_head)v.parts.f_head.material=v.M.head;v.meshes=null;W.dirt.value=.12;v.moved=true}
