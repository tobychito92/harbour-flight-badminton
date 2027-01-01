/* Visual foot placement only: actual game speed, collision and strike targets are not changed.
   Plant contacts are exact world-space anchors. One swing foot at a time, no sliding stance. */
const Footwork=(()=>{
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>t*t*t*(10+t*(-15+6*t)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),neutral=(p,i,team)=>({x:p.x+(i?1:-1)*(team?-1:1)*.165,z:p.z+(team?-1:1)*.016});
 function init(p,team){p.feet=[0,1].map(i=>({...neutral(p,i,team),y:0,pitch:0,mode:'plant',age:0}));p.gait={lastX:p.x,lastZ:p.z,vx:0,vz:0,active:-1,lastSwing:1,speed:0,reach:0};return p.feet}
 function advance(p,dt,team){if(!p.gait||!p.feet)init(p,team);const g=p.gait;let vx=(p.x-g.lastX)/dt,vz=(p.z-g.lastZ)/dt;g.lastX=p.x;g.lastZ=p.z;let speed=Math.hypot(vx,vz);if(speed>7){init(p,team);return}g.speed=speed;let t=1-Math.exp(-dt*35);g.vx+=(vx-g.vx)*t;g.vz+=(vz-g.vz)*t;
 const lead=clamp(speed*.0206896552,0,.09),dirX=speed>1e-5?vx/speed:0,dirZ=speed>1e-5?vz/speed:0,goal=(i,time)=>{let q=neutral(p,i,team);let anticipation=speed*time+lead;q.x+=dirX*anticipation;q.z+=dirZ*anticipation;const other=p.feet[1-i],sg=(i?1:-1)*(team?-1:1);if((q.x-other.x)*sg<.170)q.x=other.x+sg*.170;return q};
 if(g.active<0){const offsets=p.feet.map((q,i)=>dist(q,neutral(p,i,team))),threshold=speed>.32?.07+speed*.016:.073;let i=offsets[0]>offsets[1]+.024?0:offsets[1]>offsets[0]+.024?1:1-g.lastSwing;if(Math.abs(vx)>Math.abs(vz)*1.28&&speed>.32){let side=team?-1:1,leadIndex=vx*side>0?1:0,span=(p.feet[1].x-p.feet[0].x)*side;if(span<.42&&offsets[leadIndex]>threshold*.74)i=leadIndex;else if(span>.52&&offsets[1-leadIndex]>threshold*.68)i=1-leadIndex;}if(offsets[i]>threshold*.91){const q=p.feet[i],duration=clamp(.218-speed*.043,.09,.215),to=goal(i,duration);Object.assign(q,{mode:'swing',age:0,duration,fromX:q.x,fromZ:q.z,targetX:to.x,targetZ:to.z,lift:(.040+clamp(speed/4.35,0,1)*.060)*(Math.abs(vx)>Math.abs(vz)*1.28?.78:1)});g.active=i;g.lastSwing=i;}}
 if(g.active>=0){let i=g.active,q=p.feet[i];q.age=Math.min(q.duration,q.age+dt);let u=q.age/q.duration;
 // Adapt the touchdown location only early in the swing. Adaptation itself is bounded.
 if(u<.70){const to=goal(i,q.duration-q.age),dx=to.x-q.targetX,dz=to.z-q.targetZ,m=Math.hypot(dx,dz),a=Math.min(1,dt*12/(m||1));q.targetX+=dx*a;q.targetZ+=dz*a}
 const v=smooth(u);q.x=q.fromX+(q.targetX-q.fromX)*v;q.z=q.fromZ+(q.targetZ-q.fromZ)*v;q.y=q.lift*Math.pow(Math.sin(Math.PI*u),1.35);
 // heel rises first, toes pitch upward gently before contact; strict zero at ground.
 q.pitch=(Math.sin(2*Math.PI*u)*.21)*Math.min(1,speed*.65+.20);
 if(u>=1-1e-9){q.mode='plant';q.y=0;q.pitch=0;q.age=0;g.active=-1}}
 for(let q of p.feet)if(q.mode==='plant')q.age+=dt;
 g.reach=Math.max(...p.feet.map((q,i)=>dist(q,neutral(p,i,team))));
 }
 return {init,advance,neutral}
})();
