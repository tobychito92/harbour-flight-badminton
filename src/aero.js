/* Harbour Flight experimental feather shuttle dynamics and swept racket face.
   SI units, deterministic. Aligned aerodynamic length derived from Cohen et al.,
   New J. Phys. 17 063001 (2015), DOI 10.1088/1367-2630/17/6/063001.
   Anisotropy, restoring/damping estimates and strike coefficients are gameplay
   assumptions, NOT measured full rigid-body/CFD/racket stringbed calibration. */
const Aero=(()=>{
 const DT=1/120,SUB=1/240,G=9.81,K_AXIS=1/4.6,K_SIDE=K_AXIS*1.46,K_TAIL=K_AXIS*1.17,RETAIN=.10;
 const clamp=(q,a,b)=>Math.max(a,Math.min(b,q)),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),norm=a=>Math.hypot(...a),unit=(a,f=[0,1,0])=>{const m=norm(a);return m>1e-8?mul(a,1/m):[...f]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lerp=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k),velocity=s=>[s.vx,s.vy,s.vz],axis=s=>unit([s.ax||0,s.ay||0,s.az||0],[0,1,0]);
 function seed(v,prior=null,spinOffset=0){let tail=unit(mul(v,-1),[0,1,0]),a=prior?.aero===1?axis(prior):tail,w=[0,0,0];if(prior?.aero===1){let c=cross(a,tail),align=dot(a,tail);if(align<.90){if(norm(c)<.035)c=cross(a,Math.abs(a[1])<.85?[0,1,0]:[1,0,0]);w=mul(unit(c),clamp(norm(v)*2.75+spinOffset,8,104));}else w=mul([prior.wx||0,prior.wy||0,prior.wz||0],.19)}return {aero:1,vx:v[0],vy:v[1],vz:v[2],ax:a[0],ay:a[1],az:a[2],wx:w[0],wy:w[1],wz:w[2]}}
 function step(s,dt){if(!(dt>0)||!Number.isFinite(dt))return s;const n=Math.max(1,Math.ceil(dt/SUB-1e-8)),h=dt/n;for(let k=0;k<n;k++){
  if(h>SUB*.55&&Math.hypot(s.wx||0,s.wy||0,s.wz||0)>120){step(s,h*.5);step(s,h*.5);continue}
  const vx=s.vx,vy=s.vy,vz=s.vz,d=Math.hypot(vx,vy,vz);let ax=s.ax,ay=s.ay,az=s.az,wx=s.wx||0,wy=s.wy||0,wz=s.wz||0;
  if(!Number.isFinite(ax+ay+az)||Math.hypot(ax,ay,az)<.5){const z=unit([-vx,-vy,-vz]);[ax,ay,az]=z;}
  if(d>1e-5){const tx=-vx/d,ty=-vy/d,tz=-vz/d,cx=ay*tz-az*ty,cy=az*tx-ax*tz,cz=ax*ty-ay*tx,omega=clamp(5+d*1.35,8,64),stiff=omega*omega,damp=1/(1+(2+d*1.22)*h);
   wx=(wx+h*stiff*cx)*damp;wy=(wy+h*stiff*cy)*damp;wz=(wz+h*stiff*cz)*damp;
  }else{let damp=1/(1+3*h);wx*=damp;wy*=damp;wz*=damp}
  // Rotate the tail unit vector by an actual bounded angular rate; no per-frame snap.
  let rate=Math.hypot(wx,wy,wz);if(rate>240){let f=240/rate;wx*=f;wy*=f;wz*=f;rate=240;}if(rate>1e-8){let qx=wx/rate,qy=wy/rate,qz=wz/rate,angle=rate*h,c=Math.cos(angle),sn=Math.sin(angle),dp=qx*ax+qy*ay+qz*az;let x=ax*c+(qy*az-qz*ay)*sn+qx*dp*(1-c),y=ay*c+(qz*ax-qx*az)*sn+qy*dp*(1-c),z=az*c+(qx*ay-qy*ax)*sn+qz*dp*(1-c);let m=Math.hypot(x,y,z);ax=x/m;ay=y/m;az=z/m;}
  let wr=wx*ax+wy*ay+wz*az;wx-=wr*ax;wy-=wr*ay;wz-=wr*az; // no unmodelled axial spin.
  const vdot=vx*ax+vy*ay+vz*az,qa=1/(1+(vdot>0?K_TAIL:K_AXIS)*d*h),qp=1/(1+K_SIDE*d*h),change=(qa-qp)*vdot;
  s.vx=vx*qp+ax*change;s.vy=vy*qp+ay*change-G*h;s.vz=vz*qp+az*change;
  s.x+=(vx+s.vx)*h*.5;s.y+=(vy+s.vy)*h*.5;s.z+=(vz+s.vz)*h*.5;s.ax=ax;s.ay=ay;s.az=az;s.wx=wx;s.wy=wy;s.wz=wz;
 }return s;}
 function trace(b){let s={...b},netY=-1,netX=0,maxY=s.y,time=0,lx=s.x,lz=s.z,ly=s.y,steps=0;for(;steps<720&&s.y>0;steps++){lx=s.x;ly=s.y;lz=s.z;step(s,DT);maxY=Math.max(maxY,s.y);if((lz>0)!=(s.z>0)){let t=lz/(lz-s.z);if(netY<0){netY=ly+(s.y-ly)*t;netX=lx+(s.x-lx)*t;}}time+=DT}
 let f=s.y<=0&&ly>s.y?clamp(ly/(ly-s.y),0,1):1;return {x:lx+(s.x-lx)*f,z:lz+(s.z-lz)*f,time:time-(1-f)*DT,netY,netX,maxY,landed:s.y<=0}}
 // Controlled aiming in practice: solve the new physical flight, NOT the old isotropic curve.
 // Smash keeps its downward angle; the low-contact net fault is intentionally not corrected.
 function aim(x,y,z,tx,tz,type,prior=null){const dx=tx-x,dz=tz-z,range=Math.max(.001,Math.hypot(dx,dz)),dirX=dx/range,dirZ=dz/range,base=Math.atan2(dz,dx);
 let slope=type==='clear'?1.16:type==='serve'?.86:type==='drop'?.43:-.045,answer=null;
 const make=(h,angle,sl)=>seed([h*Math.cos(angle),h*sl,h*Math.sin(angle)],prior);
 const calc=(h,angle,sl)=>trace({x,y,z,...make(h,angle,sl)});
 for(let attempt=0;attempt<(type==='smash'?1:7);attempt++){
  let angle=base,h=0,r=null;
  for(let j=0;j<3;j++){
   let lo=.4,hi=118/Math.sqrt(1+slope*slope);
   for(let k=0;k<13;k++){h=(lo+hi)*.5;r=calc(h,angle,slope);if((r.x-x)*dirX+(r.z-z)*dirZ<range)lo=h;else hi=h}
   h=(lo+hi)*.5;r=calc(h,angle,slope);
   const side=(r.x-tx)*(-dirZ)+(r.z-tz)*dirX;
   if(Math.abs(side)<.018||j===2)break;angle-=clamp(side/(range+.01),-.21,.21);
  }
  answer=make(h,angle,slope);if(r.netY>=1.64||z*tz>=0||type==='smash')break;slope+=.14;
 }return answer;
 }
 function faceFrame(p,side=1){let y=unit(p.u),n=p.n?unit(sub(p.n,mul(y,dot(p.n,y)))):unit(cross([side,0,0],y),[0,0,-side]);if(Math.abs(dot(y,n))>.999)n=unit(cross([1,0,0],y),[0,0,-side]);let x=unit(cross(y,n),[1,0,0]);n=unit(cross(x,y),n);return {x,y,n}}
 // Moving elliptical string plane, rounded by shuttle radius; solve swept relative crossings.
 // The visible racket's head half axes are ~0.119×0.163m. Finite reach margin 0.029m.
 function contactRacket(a,b,old,s,side=1){if(!a?.c||!b?.c||!old||!s)return null;const A=faceFrame(a,side),B=faceFrame(b,side),r0=sub([old.x,old.y,old.z],a.c),r1=sub([s.x,s.y,s.z],b.c),relative=sub(r1,r0),half=.028,rx=.148,ry=.192;
 const sample=t=>{let n=unit(lerp(A.n,B.n,t),A.n),y=unit(sub(lerp(A.y,B.y,t),mul(n,dot(lerp(A.y,B.y,t),n))),A.y),x=unit(cross(y,n),A.x);return {t,r:lerp(r0,r1,t),x,y,n}};
 let best=null,prev=null;const qualify=q=>{let pd=dot(q.r,q.n),u=dot(q.r,q.x)/rx,v=dot(q.r,q.y)/ry,e=u*u+v*v,closing=-dot(relative,q.n)/DT;
  if(Math.abs(pd)>half+1e-6||e>1||closing<.20)return;let pos=lerp([old.x,old.y,old.z],[s.x,s.y,s.z],q.t),sweet=clamp(1-.70*e,0,1);let rank=Math.abs(pd)*5+e*.006+q.t*.0001;
  if(!best||rank<best.rank)best={alpha:q.t,normal:q.n,x:q.x,y:q.y,offsetX:u,offsetY:v,sweet,closing,pos,rank};};
 for(let i=0;i<=4;i++){let q=sample(i*.25),d=dot(q.r,q.n);qualify(q);if(prev){let d0=dot(prev.r,prev.n);if(d*d0<0||d===0){let t=prev.t+(q.t-prev.t)*clamp(d0/(d0-d||1),0,1);qualify(sample(t))}}prev=q;}
 return best;
 }
 function idealNormal(desired,incoming){return unit(sub(desired,mul(incoming,RETAIN)),unit(desired))}
 // Inverse-assisted stroke: intended impulse is limited by actual face orientation and
 // sweet spot; a glancing contact loses directional efficiency, not a forced target.
 function strike(incoming,desired,hit){const v=velocity(incoming),need=sub(desired,mul(v,RETAIN)),ideal=unit(need),n=unit(hit.normal),alignment=clamp(dot(ideal,n),0,1),sweet=clamp(hit.sweet,0,1),power=norm(need)*(.66+.34*sweet)*(.72+.28*alignment),offX=clamp(hit.offsetX,-1,1),offY=clamp(hit.offsetY,-1,1);
  let out=add(mul(v,RETAIN),mul(n,power));out=add(out,mul(hit.x||[1,0,0],power*offX*.056));out=add(out,mul(hit.y||[0,1,0],power*offY*.040));return seed(out,incoming,8*Math.hypot(offX,offY))
 }
 return {DT,seed,step,axis,trace,aim,faceFrame,contactRacket,idealNormal,strike,constants:{G,K_AXIS,K_SIDE,K_TAIL,RETAIN,substep:SUB}}
})();if(typeof module!=='undefined')module.exports=Aero;
