/* Harbour Flight 0.7 original static venue authored mesh; metres, Y up.
   Structural profiles, deep reveals and molded shells; no external assets.
   Returns one interleaved vertex stream for existing static stadium draw. */
const VenueArt07=(()=>{
const clamp=x=>Math.max(0,Math.min(1,x)),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.hypot(...a)||1)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),shade=(a,k)=>a.map(v=>clamp(v*k)),tau=Math.PI*2;
const P={stone:rgb('777e78'),gasket:rgb('243f40'),oak:rgb('987753'),oakDark:rgb('6c573e'),oakLight:rgb('b79a71'),plaster:rgb('b3b7aa'),steel:rgb('3f5556'),steelEdge:rgb('738581'),glass:rgb('91b8c0'),glassBright:rgb('b2c9ca'),glassDark:rgb('527b83'),floor:rgb('67716c'),step:rgb('8c9688'),seat:rgb('346b70'),seatAlt:rgb('406a71'),seatBack:rgb('31585c'),rail:rgb('89938b'),gold:rgb('d1b677'),ceiling:rgb('808e88'),light:rgb('eee8c7')};
function build(){let vertices=[],groups=[],start=0,seats=[],trusses=[],families={endGlazing:0,sideGlazing:0};
 function tri(a,b,c,ca,cb=ca,cc=ca){let n=unit(cross(sub(b,a),sub(c,a)));if(Math.hypot(...n)<.5)return;vertices.push(...a,...n,...ca,...b,...n,...cb,...c,...n,...cc)}
 function quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca){tri(a,b,c,ca,cb,cc);tri(a,c,d,ca,cc,cd)}
 function group(name,fn){start=vertices.length/9;fn();groups.push({name,start,count:vertices.length/9-start})}
 // Local wall chart: u horizontal, v height, w inward. Each chart right-handed.
 const end=e=>(u,v,w)=>[-e*u,v,e*(12.52-w)],side=e=>(u,v,w)=>[e*(9.24-w),v,e*u];
 function rect(W,u0,v0,u1,v1,w,c,cTop=c){quad(W(u0,v0,w),W(u1,v0,w),W(u1,v1,w),W(u0,v1,w),c,c,cTop,cTop)}
 function ring(u,v,w,h,r,d,W){return [[-w/2+r,-h/2],[w/2-r,-h/2],[w/2,-h/2+r],[w/2,h/2-r],[w/2-r,h/2],[-w/2+r,h/2],[-w/2,h/2-r],[-w/2,-h/2+r]].map(([x,y])=>W(u+x,v+y,d))}
 // Purpose-built rounded-edge stone/timber/acoustic panel with front, bevel and depth returns.
 function panel(W,u,v,w,h,base,depth,c,bevel=.028,r=.048){bevel=Math.min(bevel,w*.18,h*.18);r=Math.min(r,w*.24,h*.24);let outer=ring(u,v,w,h,r,base,W),shoulder=ring(u,v,w,h,r,base+depth-bevel*.65,W),front=ring(u,v,w-bevel*2,h-bevel*2,Math.max(r-bevel,.008),base+depth,W),center=W(u,v,base+depth);
  for(let i=0;i<8;i++){let j=(i+1)%8,k=.93+.06*Math.sin(i*1.15);quad(outer[i],outer[j],shoulder[j],shoulder[i],shade(c,k*.69));quad(shoulder[i],shoulder[j],front[j],front[i],shade(c,k*.78),shade(c,k*.78),shade(c,k*1.04),shade(c,k*1.04));tri(front[i],front[j],center,shade(c,.97+.035*Math.cos(i)),shade(c,.97+.035*Math.cos(j)),c)}
 }
 // Narrow metal/timber trims use a true chamfered rectangular extrusion (six levels of shading).
 function trim(W,u,v,w,h,base,depth,c){let b=Math.min(.012,w*.18,h*.18,depth*.42);
 let loop=(ww,hh,d)=>[W(u-ww/2,v-hh/2,d),W(u+ww/2,v-hh/2,d),W(u+ww/2,v+hh/2,d),W(u-ww/2,v+hh/2,d)];
 let a=loop(w,h,base),m=loop(w,h,base+depth-b),f=loop(w-2*b,h-2*b,base+depth);
 for(let i=0;i<4;i++){let j=(i+1)%4;quad(a[i],a[j],m[j],m[i],shade(c,.71));quad(m[i],m[j],f[j],f[i],shade(c,.84+.08*(i%2)));}
 quad(f[0],f[1],f[2],f[3],c,c,shade(c,1.10),shade(c,1.10));}
  function strip(W,u0,v0,u1,v1,w,c){rect(W,u0,v0,u1,v1,w,c)}
 // Window contains actual two-step recess, sill and glazing with layered shaded material;
 // panes reflect clerestory sky, not a claimed transparent portal or fake scenery.
 function glazing(W,u,y,w,h,seed){let half=w*.5,hh=h*.5;
  rect(W,u-half,y-hh,u+half,y+hh,.055,P.gasket);
  trim(W,u,y,w+.112,h+.12,.035,.056,P.stone);
  rect(W,u-half+.09,y-hh+.077,u+half-.09,y+hh-.077,.108,P.gasket);
  let xl=u-half+.12,xr=u+half-.12,yl=y-hh+.115,yr=y+hh-.115;let spans=3;
  for(let k=0;k<spans;k++){let a=xl+(xr-xl)*k/spans+.011,b=xl+(xr-xl)*(k+1)/spans-.011,m=(yl+yr)*.5;
   let c=shade(P.glassDark,.98+.07*Math.sin(seed+k*2)),upper=shade(P.glassBright,.94+.06*Math.cos(seed+k));rect(W,a,yl,b,m,.116,c,P.glass);rect(W,a,m,b,yr,.116,P.glass,upper);
   // Subdued reflection strips follow consistent light direction over the whole bay.
   quad(W(a+.025,yl+.08,.118),W(a+.105,yl+.08,.118),W(b-.03,yr-.019,.118),W(b-.13,yr-.019,.118),shade(P.glass,.93),shade(P.glass,.93),shade(P.glassBright,.97),shade(P.glassBright,.97))
  }
  for(let k=0;k<=spans;k++){let x=xl+(xr-xl)*k/spans;trim(W,x,y,.039,h-.095,.103,.043,P.steel)}
  trim(W,u,y+h*.19,w-.12,.042,.104,.044,P.steel);
  trim(W,u,y-hh-.025,w+.20,.068,.045,.127,P.stone);
 }
 function acoustic(W,u,v,w,h,seed){let c=shade(P.oak,.88+.10*Math.sin(seed*.83));panel(W,u,v,w,h,.05,.077,c,.024,.045);
  for(let i=0;i<Math.floor(w/.15);i++){let x=u-w*.5+.083+i*.15;if(x>u+w*.5-.055)break;let dark=shade(P.oakDark,.80+.08*Math.sin(seed+i));strip(W,x-.009,v-h*.5+.05,x+.009,v+h*.5-.05,.128,dark);strip(W,x+.01,v-h*.5+.07,x+.020,v+h*.5-.07,.129,shade(P.oakLight,.92))}
 }
 function beam(p,q,r0,r1,c,profile='timber'){let d=unit(sub(q,p)),e=unit(cross(d,Math.abs(d[1])>.95?[0,0,1]:[0,1,0])),f=unit(cross(d,e)),shape=profile==='steel'?[[-1,-1],[1,-1],[1,-.65],[.26,-.65],[.26,.65],[1,.65],[1,1],[-1,1],[-1,.65],[-.26,.65],[-.26,-.65],[-1,-.65]]:[[-.84,-1],[.84,-1],[1,-.74],[1,.74],[.84,1],[-.84,1],[-1,.74],[-1,-.74]];
  let x=shape.map(([u,v])=>add(p,add(mul(e,u*r0),mul(f,v*r1)))),y=shape.map(([u,v])=>add(q,add(mul(e,u*r0),mul(f,v*r1))));for(let i=0;i<x.length;i++){let j=(i+1)%x.length;quad(x[i],x[j],y[j],y[i],shade(c,.79+.21*(i%3)/2),shade(c,.86+.14*(i%3)/2),shade(c,.91+.13*(i%3)/2),shade(c,.86+.17*(i%3)/2));}
 }
 function rod(p,q,r,c,n=8){let d=unit(sub(q,p)),e=unit(cross(d,Math.abs(d[1])>.95?[0,0,1]:[0,1,0])),f=unit(cross(d,e));let ox=(a,i)=>add(a,add(mul(e,r*Math.cos(i*tau/n)),mul(f,r*Math.sin(i*tau/n))));for(let i=0;i<n;i++){let j=i+1;quad(ox(p,i),ox(p,j),ox(q,j),ox(q,i),shade(c,.84+.14*Math.cos(i*tau/n)))}}
 group('end walls',()=>{for(let e of [-1,1]){let W=end(e);rect(W,-9.16,0,9.16,6.58,0,P.plaster,shade(P.plaster,.85));
 panel(W,0,.2,18.2,.35,.014,.12,P.stone,.04,.045);panel(W,0,3.53,18.2,.19,.028,.115,P.oakDark,.023,.04);
 for(let k=0;k<7;k++){let u=(k-3)*2.60;acoustic(W,u,1.91,2.44,3.06,k+e);glazing(W,u,4.91,2.19,1.82,k+e);families.endGlazing++;
  trim(W,u,6.22,2.40,.38,.02,.078,P.plaster);
  if(k<6)trim(W,u+1.3,4.82,.23,3.33,.012,.18,P.stone);}
 // Mural's existing inner plane at z=-12.08: this authored frame behind/outside image.
 if(e===-1){for(let x of [-8.24,5.64])panel(W,x,1.65,.10,2.40,.16,.17,P.oakDark,.015,.026);
 for(let y of [.46,2.85])panel(W,-1.30,y,13.90,.09,.16,.17,P.oakDark,.013,.018);}
 // Structural end columns and layered eave cornice, not suspended ornament.
 for(let u of [-9.0,9.0])panel(W,u,3.18,.32,6.32,.031,.20,P.stone,.035,.05);
 trim(W,0,6.49,18.2,.24,.04,.14,P.oakDark);
 }});
 group('side walls',()=>{for(let e of [-1,1]){let W=side(e);rect(W,-12.5,0,12.5,6.34,0,P.plaster);
 panel(W,0,.18,24.90,.29,.01,.10,P.stone,.025,.03);
 for(let k=0;k<6;k++){let u=(k-2.5)*3.9;glazing(W,u,4.90,3.16,1.57,11+k+e);families.sideGlazing++;
 if(k!==2&&k!==3)acoustic(W,u,1.88,3.63,3.02,k+12);else acoustic(W,u+Math.sign(u)*.28,1.88,2.79,3.02,k+14);
 if(k<5)trim(W,u+1.95,3.23,.27,6.26,.03,.17,P.stone)}
 // Central emergency-access double leaf with rebated architrave, kick plates and pull handles.
 panel(W,0,1.31,2.17,2.62,.03,.165,P.steel,.026,.045);
 for(let k of [-1,1]){panel(W,k*.514,1.30,1.00,2.48,.136,.07,shade(P.steel,.92),.023,.035);
 panel(W,k*.514,.24,.86,.30,.21,.028,P.steelEdge,.01,.021);
 panel(W,k*.145,1.14,.038,.26,.22,.046,P.gold,.008,.014);}
 panel(W,0,2.82,2.20,.24,.024,.15,P.stone,.023,.04);
 panel(W,0,3.55,24.9,.19,.02,.105,P.oakDark,.022,.03);trim(W,0,6.20,24.9,.22,.024,.15,P.oakDark);
 }});
 group('roof truss',()=>{for(let r=0;r<7;r++){let z=-10.8+r*3.6,top=[],bottom=[],diagonals=[];for(let j=0;j<13;j++){let x=-8.91+j*17.82/12,t=x/8.91;top.push([x,6.68+1.19*(1-t*t),z]);bottom.push([x,6.10+.88*(1-t*t),z])}
 for(let j=0;j<12;j++){let a=top[j],b=top[j+1],c=bottom[j],d=bottom[j+1];beam(a,b,.15,.16,P.oakLight);beam(c,d,.105,.114,P.oakDark);let p=j%2?a:c,q=j%2?d:b;diagonals.push([p,q]);beam(p,q,.044,.052,P.steel,'hollow');
 if(j%3===0)beam(c,a,.045,.046,P.steel,'hollow');}
 beam(bottom[12],top[12],.08,.09,P.steel,'steel');for(let i of [0,6,12]){let p=bottom[i],q=top[i];rod([p[0],p[1],z-.18],[p[0],p[1],z+.18],.057,P.steelEdge,8);if(i!==6)beam([p[0],0,z],p,.13,.15,P.steel,'steel');}
 trusses.push({z,top,bottom,diagonals});
 // Low glare light housings below chord; glass diffuser is separate thin strip.
 if(r%2===1)for(let i of [3,9]){let p=bottom[i],a=[p[0],p[1]-.145,z-1.0],b=[p[0],p[1]-.145,z+1.0];beam(a,b,.055,.105,P.steel);beam([a[0],a[1]-.062,a[2]+.04],[b[0],b[1]-.062,b[2]-.04],.018,.082,P.light);}
 }
 // Secondary longitudinal purlins connect across all major truss bays.
 for(let j of [0,2,4,8,10,12]){let p=trusses[0].top[j],q=trusses[6].top[j];beam(p,q,.055,.06,P.steel,'steel');}
 // Segmented ceiling acoustic fields atop truss, leaving ridge ventilation slot.
 for(let sign of [-1,1])for(let k=0;k<6;k++){let r0=k/6,r1=(k+1)/6,x0=sign*(.35+8.65*r0),x1=sign*(.35+8.65*r1),y=x=>6.86+1.18*(1-(x/8.91)**2);
 let c=shade(P.ceiling,.94+.04*(k%2)),a=[x0,y(x0),-12.4],b=[x1,y(x1),-12.4],d=[x0,y(x0),12.4],f=[x1,y(x1),12.4];if(sign>0)quad(a,b,f,d,c);else quad(a,d,f,b,c);}
 });
 // Stadium seat shell: a continuous curved cross-section with flared shoulders, sculpted lip,
 // shaped lower/lumbar/back curve, closed sides and underside. Each unit is baked in one mesh.
 function shell(e,x,y,z,k){let rows=[[-.255,.01,.77],[-.195,.035,.94],[-.065,.026,1],[.08,.048,.98],[.18,.15,.91],[.211,.31,.94],[.176,.43,.80]],w=.47,st=vertices.length/9,c=k%5===0?P.seatAlt:P.seat;
  const pt=(i,j,back)=>{let [u,v,ws]=rows[i],q=j-1,round=.024*q*q,xx=e*(x+u+back*.020),yy=y+v+round-back*.015,zz=z+q*w*.5*ws;return [xx,yy,zz]};
  const facing=(a,b,c,d,ca,cb=ca,cc=ca,cd=ca)=>e>0?quad(a,d,c,b,ca,cd,cc,cb):quad(a,b,c,d,ca,cb,cc,cd);
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<2;j++){let c0=shade(c,.90+.11*Math.sin((i+1)*.64)+.045*Math.cos(j*1.57)),c1=shade(c0,.96);facing(pt(i,j,0),pt(i+1,j,0),pt(i+1,j+1,0),pt(i,j+1,0),c0,c1,c1,c0);facing(pt(i,j+1,1),pt(i+1,j+1,1),pt(i+1,j,1),pt(i,j,1),P.seatBack)}
  for(let i=0;i<rows.length-1;i++)for(let j of [0,2]){if(j===0)facing(pt(i,j,0),pt(i,j,1),pt(i+1,j,1),pt(i+1,j,0),shade(c,.68));else facing(pt(i,j,0),pt(i+1,j,0),pt(i+1,j,1),pt(i,j,1),shade(c,.68));}
  for(let i of [0,rows.length-1])for(let j=0;j<2;j++){if(i===0)facing(pt(i,j,0),pt(i,j+1,0),pt(i,j+1,1),pt(i,j,1),shade(c,.76));else facing(pt(i,j,0),pt(i,j,1),pt(i,j+1,1),pt(i,j+1,0),shade(c,.76));}
  seats.push({x:e*x,y,z,surfaceCount:vertices.length/9-st});
 }
 function tread(e,x,y,z,length,width){let a=e*(x-width/2),b=e*(x+width/2),z0=z-length/2,z1=z+length/2;
  const f=(p,q,r,s,c)=>e>0?quad(p,s,r,q,c):quad(p,q,r,s,c);
  f([a,y,z0],[b,y,z0],[b,y,z1],[a,y,z1],P.step);f([a,0,z0],[a,y,z0],[a,y,z1],[a,0,z1],shade(P.floor,.82));f([a,y,z0],[a,y-.035,z0],[b,y-.035,z0],[b,y,z0],P.rail);f([a,y,z1],[b,y,z1],[b,y-.035,z1],[a,y-.035,z1],P.rail);
 }
 group('seating shells',()=>{for(let e of [-1,1])for(let row=0;row<3;row++){let x=5.22+row*1.08,y=.29+row*.36;for(let sg of [-1,1]){let z=sg*4.67;tread(e,x,y,z,6.0,1.02);beam([e*x,y+.08,z-2.83],[e*x,y+.08,z+2.83],.047,.04,P.steel,'steel');
 for(let k=0;k<5;k++){let pz=sg*(2.05+k*1.15);shell(e,x,y+.12,pz,k+row);if(k%2===0)beam([e*(x+.08),y,pz],[e*(x+.08),y+.14,pz],.047,.045,P.steel,'hollow');}
 } }});
 group('aisles & rails',()=>{for(let e of [-1,1]){for(let row=0;row<3;row++){let x=5.22+row*1.08,y=.29+row*.36;tread(e,x-.27,y-.18,0,2.45,.51);tread(e,x+.26,y,0,2.45,.53);for(let z of [-1.20,1.20]){let p=[e*(x-.48),y,z],q=[p[0],y+.89,z];rod(p,q,.027,P.rail);let next=[e*(x+.60),y+1.25,z];rod(q,next,.034,P.rail);rod([p[0],y+.48,z],[next[0],next[1]-.42,z],.018,P.steel);}}
 // continuous upper aisle guard and end fall protection
 for(let z of [-8.1,-4.6,0,4.6,8.1]){let p=[e*8.62,1.02,z];rod(p,[p[0],2.0,z],.032,P.rail)}
 rod([e*8.62,2,-8.1],[e*8.62,2,8.1],.036,P.rail);rod([e*8.62,1.45,-8.1],[e*8.62,1.45,8.1],.025,P.steel);
 }});
 return {vertices,groups,seats,trusses,families};
}
return {build};
})();if(typeof module!=='undefined')module.exports=VenueArt07;
