/* Original Harbour Flight deterministic badminton flight and contact model. */
const Flight=(()=>{const DT=1/120,K=.178,G=9.81,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function integrate(s,dt){let d=Math.hypot(s.vx,s.vy,s.vz),q=1/(1+K*d*dt),ox=s.vx,oy=s.vy,oz=s.vz;s.vx*=q;s.vy=s.vy*q-G*dt;s.vz*=q;s.x+=(ox+s.vx)*dt*.5;s.y+=(oy+s.vy)*dt*.5;s.z+=(oz+s.vz)*dt*.5;}
function contact(a,b){let hit=null,time=Infinity;if(a.y>0&&b.y<=0){time=a.y/(a.y-b.y);hit='floor'}if((a.z>0)!=(b.z>0)){const u=a.z/(a.z-b.z),x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;if(u<=time&&Math.abs(x)<=3.07&&y>=.02&&y<=1.524+.026*Math.min(1,(x/3.05)**2)){hit='net'}}return hit;}
function landed(a,b){const u=clamp(a.y/(a.y-b.y),0,1);return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u}}
function inCourt(x,z){return Math.abs(x)<=2.590001&&Math.abs(z)<=6.700001}
function winner(type,last,x,z){if(type==='net'||!inCourt(x,z))return 1-last;return z<0?0:1}
function aim(x,y,z,tx,tz,type){const dx=tx-x,dz=tz-z,range=Math.hypot(dx,dz),ux=dx/range,uz=dz/range;
let slope=type==='clear'?1.25:type==='serve'?.88:type==='drop'?.47:.06;
function calc(h,sl){const b={x:0,y,z:0,vx:h,vy:h*sl,vz:0};let lastX=0,lastY=y,netY=0;const nd=range*Math.abs(z/(z-tz));for(let k=0;k<1000;k++){lastX=b.x;lastY=b.y;integrate(b,DT);if(lastX<nd&&b.x>=nd)netY=lastY+(b.y-lastY)*(nd-lastX)/(b.x-lastX);if(b.y<=0)break}return {dist:lastX+(b.x-lastX)*lastY/(lastY-b.y),netY}}
let h=12;for(let n=0;n<14;n++){let a=.25,b=110;for(let k=0;k<13;k++){h=(a+b)/2;if(calc(h,slope).dist<range)a=h;else b=h}if(calc(h,slope).netY>1.67)break;slope+=.13}return {vx:h*ux,vy:h*slope,vz:h*uz}}
function racketTouch(center,old,b){const dx=b.x-old.x,dy=b.y-old.y,dz=b.z-old.z,xx=old.x-center.x,yy=old.y-center.y,zz=old.z-center.z;const rx=.31,ry=.40,rz=.22,A=(dx/rx)**2+(dy/ry)**2+(dz/rz)**2;const u=A?clamp(-(xx*dx/rx**2+yy*dy/ry**2+zz*dz/rz**2)/A,0,1):0;return ((xx+u*dx)/rx)**2+((yy+u*dy)/ry)**2+((zz+u*dz)/rz)**2<=1}
return {DT,integrate,contact,landed,inCourt,winner,aim,racketTouch,clamp}})();
if(typeof module!=='undefined')module.exports=Flight;
