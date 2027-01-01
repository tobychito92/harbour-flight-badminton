/* Continuous 15-joint original athlete; matrix transforms and contact-aligned grip.
   The physics model and physical contact are unchanged by visual rigging. */
const AthleteRig=(()=>{
 const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],times=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>((0+a[0]*b[0])+a[1]*b[1])+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),u=a=>times(a,1/(len(a)||1)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),lerp=(a,b,k)=>plus(times(a,1-k),times(b,k)),rz=AthleteAsset.rest;
 function frame(a,b,ref=[1,0,0]){const y=u(minus(b,a));if(Math.abs(dot(y,ref))>.96)ref=[0,0,1];const z=u(cross(ref,y)),x=u(cross(y,z));return [x,y,z]}
 const restFrames=rz.map(([a,b])=>frame(a,b)),restLengths=rz.map(([a,b])=>len(minus(b,a)));
 function matrix(i,a,b,ref=[1,0,0]){
  // Same basis, reciprocal normalization and operation ordering as original.
  // Reuse segment length and avoid temporary mapped columns/scaled vectors.
  const delta=minus(b,a),length=len(delta),yn=times(delta,1/(length||1));if(Math.abs(dot(yn,ref))>.96)ref=[0,0,1];
  const z=u(cross(ref,yn)),x=u(cross(yn,z)),y=times(yn,length/restLengths[i]),o=restFrames[i],r0=o[0],r1=o[1],r2=o[2];
  const c00=(x[0]*r0[0]+y[0]*r1[0])+z[0]*r2[0],c01=(x[1]*r0[0]+y[1]*r1[0])+z[1]*r2[0],c02=(x[2]*r0[0]+y[2]*r1[0])+z[2]*r2[0],
  c10=(x[0]*r0[1]+y[0]*r1[1])+z[0]*r2[1],c11=(x[1]*r0[1]+y[1]*r1[1])+z[1]*r2[1],c12=(x[2]*r0[1]+y[2]*r1[1])+z[2]*r2[1],
  c20=(x[0]*r0[2]+y[0]*r1[2])+z[0]*r2[2],c21=(x[1]*r0[2]+y[1]*r1[2])+z[1]*r2[2],c22=(x[2]*r0[2]+y[2]*r1[2])+z[2]*r2[2],r=rz[i][0];
  return [c00,c01,c02,0,c10,c11,c12,0,c20,c21,c22,0,a[0]-((c00*r[0]+c10*r[1])+c20*r[2]),a[1]-((c01*r[0]+c11*r[1])+c21*r[2]),a[2]-((c02*r[0]+c12*r[1])+c22*r[2]),1]
 }
 function transform(M,p){return [M[0]*p[0]+M[4]*p[1]+M[8]*p[2]+M[12],M[1]*p[0]+M[5]*p[1]+M[9]*p[2]+M[13],M[2]*p[0]+M[6]*p[1]+M[10]*p[2]+M[14]]}
 function joint(a,b,A,B,hint){
  const delta=minus(b,a),d=Math.max(1e-5,len(delta)),axis=u(delta),scale=Math.max(1,d/(A+B-.005));A*=scale;B*=scale;
  const at=clamp((d*d+A*A-B*B)/(2*d),0,A),per0=minus(hint,times(axis,dot(hint,axis))),per=len(per0)<.0001?u(cross(axis,[0,0,1])):u(per0);return plus(plus(a,times(axis,at)),times(per,Math.sqrt(Math.max(0,A*A-at*at))))
 }
 function pose(P,team){let side=team?-1:1,toLocal=v=>[(v[0]-P.x)*side,v[1],(v[2]-P.z)*side],toWorld=v=>[P.x+v[0]*side,v[1],P.z+v[2]*side],
  motion=clamp(P.motion||0,0,1),phase=P.phase||0,dx=(P.moveX||0)*side,dz=(P.moveZ||0)*side,sw=P.swing,active=sw?Math.sin(Math.PI*clamp(sw.t/.28,0,1)):0,crouch=.025+motion*.062+active*.024+clamp(((P.gait?.reach||0)-.30)*.16,0,.065),leanX=dx*.045,leanZ=dz*.045-.035-active*.030;
  let fmean=P.feet?toLocal([(P.feet[0].x+P.feet[1].x)*.5,0,(P.feet[0].z+P.feet[1].z)*.5]):[0,0,0];const pelvis=[dx*.018+clamp(fmean[0]*.38,-.115,.115),-crouch+.009*Math.cos(phase*2)*motion,clamp((fmean[2]-.016)*.37,-.115,.115)],parts=[],localTransforms=[];
  function bone(i,a,b,ref=[1,0,0]){if(i<=1)localTransforms[i]=matrix(i,a,b,ref);const worldRef=[ref[0]*side,ref[1],ref[2]*side];parts[i]=matrix(i,toWorld(a),toWorld(b),worldRef)}
  const hip=plus(rz[0][0],pelvis),waist=plus(rz[0][1],pelvis),collar=plus(plus(rz[1][1],pelvis),[leanX,0,leanZ]);
  bone(0,hip,waist);bone(1,waist,collar);bone(2,collar,plus(collar,[leanX*.07,.27,leanZ*.12]));
  for(let i=0;i<2;i++){
   const s=i?1:-1,j=9+i*3;const H=transform(localTransforms[0],rz[j][0]),travel=motion* Math.sin(phase+i*Math.PI),lift=motion*Math.max(0,Math.cos(phase+i*Math.PI))*.09;
   const F=P.feet?.[i];let step=F?toLocal([F.x,.092+F.y,F.z]):[s*(.165+.025*motion)+dx*travel*.14,.092+lift,.016+dz*travel*.20+Math.sin(phase+i*Math.PI)*.065*motion];
   const k=joint(H,step,restLengths[j],restLengths[j+1],[s*.12,-.1,-1]);bone(j,H,k);bone(j+1,k,step);
   let pitch=F?Math.max(F.pitch,-F.y/.235):.12*motion*Math.max(0,Math.cos(phase+i*Math.PI)),cp=Math.cos(pitch),sp=Math.sin(pitch);bone(j+2,step,plus(step,[0,-.05*cp+.212*sp,-.05*sp-.212*cp]));
  }
  const c=P.pose?P.pose.c:[P.x+side*.51,1.56,P.z-side*.4],a=u(P.pose?P.pose.u:[side*.5,.64,-side*.58]),base=minus(c,times(a,.48)),localAxis=[a[0]*side,a[1],a[2]*side],localGrip=toLocal(base);
  for(let i=0;i<2;i++){const s=i?1:-1,j=3+i*3,S=transform(localTransforms[1],rz[j][0]);let wrist,end;
   if(i===1){wrist=minus(localGrip,times(localAxis,.033));end=plus(localGrip,times(localAxis,.054));}
   else {wrist=[-.27-dx*.049,1.15+motion*.035*Math.cos(phase)+.042*active,-.195+motion*.07*Math.sin(phase)];end=plus(wrist,[-.042,-.053,-.026]);}
   const E=joint(S,wrist,restLengths[j],restLengths[j+1],[s*.70,-.25,.70]);bone(j,S,E);bone(j+1,E,wrist);bone(j+2,wrist,end);
  }
  let yy=a,zz=u(cross([side,0,0],yy));if(len(zz)<.1)zz=[0,0,side];let xx=u(cross(yy,zz));if(P.pose?.n){let face=Aero.faceFrame(P.pose,side);yy=face.y;xx=face.x;zz=face.n;}
  return {m:parts.flat(),racket:{base,center:c,x:xx,y:yy,z:zz},pelvis,footwork:motion}
 }
 return {pose,matrix,transform};
})();
