/* Optional read-only Classic assist timing guide. Original contact/controls
   remain sole authority; a cue is not auto-hit and never guarantees contact. */
const ClassicTiming=(()=>{
 const MAX_WORK=1400,MAX_CONTACT_WORK=900,HOLD_TICKS=15,PREP_TICKS=12,CONTACT_TICKS=25,GUARD=.025,EXHAUSTED={};
 const finite=(o,fields)=>!!o&&fields.every(key=>Number.isFinite(o[key]));
 function preview(s,F,pose){let work=0,contactWork=0;const raw=[];
  const result=(state,reason,validForTicks=0)=>({state,reason,work,contactWork,validForTicks,rawStarts:raw.filter(Boolean)});
  const rawPrep=()=>{let duration=0;for(let d=0;d<HOLD_TICKS;d++){if(!raw.some(q=>q&&q.start>=d&&q.start<=d+PREP_TICKS))break;duration++;}return duration;};
  if(!s||!s.assist||!s.running||s.phase!=='rally'||s.last!==1||!finite(s.p,['x','z','phase','motion','cool'])||s.p.cool>0||s.p.swing||!finite(s.b,['x','y','z','vx','vy','vz'])||!finite(s,['count','rx','rz'])||Math.hypot(s.rx,s.rz)>.13||!Number.isInteger(s.count)||s.count<0||s.targ&&!finite(s.targ,['x','z']))return result('idle','not receiving/eligible or manual steering');
  const dt=F.DT,clamp=F.clamp,stepBall=(b,h)=>{if(work>=MAX_WORK)throw EXHAUSTED;work++;F.integrate(b,h)},touch=(c,a,b)=>{if(contactWork>=MAX_CONTACT_WORK)throw EXHAUSTED;contactWork++;return F.racketTouch(c,a,b)},copy=()=>({p:{...s.p,swing:null},b:{...s.b},target:s.targ?{...s.targ}:null,count:s.count}),horizon=HOLD_TICKS-1+PREP_TICKS+CONTACT_TICKS;
  // Exact original Classic receiving player's sampled target predictor, including its 3-tick sampling.
  function target(b,p){let q={...b};for(let t=0;t<2.25;t+=dt*3){const old={...q};stepBall(q,dt*3);if(F.contact(old,q))break;if(q.z<.35||q.y>2.28||q.y<.63||q.vy>1.4)continue;const dx=q.x-.36-p.x,dz=q.z+.35-p.z;if(Math.hypot(dx,dz)<=4.3*t+.22)return {x:clamp(q.x-.36,-2.85,2.85),z:clamp(q.z+.35,-.1,7),y:q.y,eta:t}}return null;}
  // Ghost receiving path independent of future swing; last===1 prevents other actor striking.
  // Exactly original target refresh, assisted movement, velocity, normalization, bounds and 120Hz integration. No user state writes.
  function step(g){let p=g.p;if(g.count++%5===0||!g.target)g.target=target(g.b,p);let dx=0,dz=0;if(g.target){dx=(g.target.x-p.x)*5;dz=(g.target.z-p.z)*5}
   let n=Math.max(1,Math.hypot(dx,dz));dx/=n;dz/=n;p.x=clamp(p.x+dx*4.35*dt,-2.88,2.88);p.z=clamp(p.z+dz*4.35*dt,.22,7);p.motion+=(Math.min(1,Math.hypot(dx,dz))-p.motion)*.16;p.moveX=dx;p.phase+=dt*(5+9*p.motion);p.cool=Math.max(0,p.cool-dt);
   const old={...g.b};stepBall(g.b,dt);return !!F.contact(old,g.b);
  }
  function maybeNear(){let q={...s.b};const reach=1.02+.40+4.35*horizon*dt+.20;for(let k=0;k<horizon;k++){const old={...q};stepBall(q,dt);if(F.contact(old,q))return false;if(q.z>=.08&&Math.hypot(q.x-(s.p.x+.20),q.y-1.43,q.z-s.p.z)<=reach)return true}return false}
  function buildPath(){const g=copy(),path=[{p:{...g.p},b:{...g.b}}];for(let k=0;k<horizon;k++){if(step(g))break;path.push({p:{...g.p},b:{...g.b}})}return path}
  // Using shared actual predicted incoming states, reproduce original 9-tick target and pose for each possible action tick.
  // Pre-contact ball/player motion has no dependence on swing orientation/type; racketTouch sees actual original pose centre.
  function robustAt(path,start){if(!path[start+9])return false;const p=path[start].p,q=path[start+9].b,a=[p.x+.20,1.43,p.z],x=q.x-a[0],y=q.y-a[1],z=q.z-a[2],v=Math.hypot(x,y,z)||1,k=Math.min(1,1.02/v),sw={c:[a[0]+k*x,clamp(a[1]+k*y,.42,2.40),a[2]+k*z],t:0,type:'clear',hit:false,aim:0};
   for(let j=1;j<=CONTACT_TICKS;j++){if(!path[start+j])return false;sw.t+=dt;if(sw.t<.035||sw.t>.21)continue;const old=path[start+j-1].b,b=path[start+j].b,c=pose({...path[start+j].p,swing:sw},0).c,cen={x:c[0],y:c[1],z:c[2]};if(!touch(cen,old,b))continue;
    // Record the same actual original first-contact prediction before conservative Ready-only gates.
    // This is strictly a non-guarantee possible-reception PREPARATION cue, never a Ready promotion.
    raw[start]={start,contactTick:start+j,contactDx:b.x-(path[start+j].p.x+.20)};
    // First real contact plus 25mm centre margin and low/opponent-side caution for the guide only. Never alters actual collision.
    if(b.y<.35||b.z<.08)return false;for(const axis of ['x','y','z'])for(const sign of [-1,1])if(!touch({...cen,[axis]:cen[axis]+sign*GUARD},old,b))return false;return true;
   }return false;
  }
  try{if(!maybeNear())return result('idle','too far or ending');const path=buildPath(),cells=[];let consecutive=0;for(let i=0;i<HOLD_TICKS+PREP_TICKS;i++){const ok=robustAt(path,i);cells.push(ok);consecutive=ok?consecutive+1:0;if(consecutive>=HOLD_TICKS){const first=i-HOLD_TICKS+1;return result(first===0?'ready':'prepare',first===0?'conservative contact across entire UI freshness interval':'conservative full window starts shortly',first===0?HOLD_TICKS:rawPrep())}}const duration=rawPrep();return duration>0?result('prepare','original-contact opportunity forecast; not a guaranteed shot',duration):result('idle','no complete conservative display interval or near-term original contact');}catch(e){if(e===EXHAUSTED)return result('idle','bounded forecast exhausted');throw e}
 }
 return {preview,MAX_WORK,MAX_CONTACT_WORK,HOLD_TICKS,PREP_TICKS,CONTACT_TICKS,GUARD};
})();if(typeof module!=='undefined')module.exports=ClassicTiming;
