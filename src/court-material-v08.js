/* Harbour Flight original gym surface, baked static vertex material.
   Amber engineered maple plank modules with staggered joints and subtle grain tones;
   teal synthetic sports mat with diffuse fixture pools and gentle foot-traffic burnish.
   No image fetch, shader branch, texture, extra draw or runtime per-frame allocation.
   Geometry is a surface at the existing exact heights, not a collision mesh. */
const CourtMaterial08=(()=>{
 const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),tone=(a,v)=>a.map(x=>clamp(x*v)),rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),sq=x=>x*x;
 const WOOD_WIDTH=.19,BOARD_LENGTH=3.6,JOINT=.004,WOOD_X=9.26,WOOD_Z=12.54;
 const maple=[rgb('b99164'),rgb('c5a275'),rgb('bda07a'),rgb('b58a5e'),rgb('c3a57c')],teal=rgb('1d625d'),worn=rgb('3c8176'),shade=rgb('184f51'),lightTint=[.024,.030,.022];
 const hash=(r,k)=>{let i=Math.imul((r+701)|0,374761393)^Math.imul((k+953)|0,668265263);i=Math.imul(i^(i>>>13),1274126177);return ((i^(i>>>16))>>>0)/4294967295;};
 const diffuse=(x,z)=>.043*Math.exp(-sq((x+2.0)/4.2)-sq((z+3.1)/4.8))+.049*Math.exp(-sq((x-1.8)/3.8)-sq((z-3.0)/4.7));
 // Lightness of the actual finish varies with the scuffed receiving area and across the long laid rolls.
 // Camera-independent baked diffuse/finish tint, not a physically calibrated BRDF or reflection.
 function court(x,z){const far=.06*Math.exp(-sq((z+5.0)/2.25)-sq(x/2.8)),near=.11*Math.exp(-sq((z-3.7)/2.5)-sq((x-.48)/1.8)),
  centre=.14*Math.exp(-sq(x/2.6)-sq((z-.4)/7.2)),edge=.19*Math.pow(Math.min(1,Math.abs(x)/3.6),3),run=.045*Math.cos(z*TAU/4.7+.16*Math.sin(x*1.1));
  const wear=clamp(.20+far+near+centre+run),pigment=mix(mix(teal,worn,wear),shade,edge),room=diffuse(x,z);
  return pigment.map((k,i)=>clamp(k+room*(i===0?.82:i===1?1.08:1.0)+lightTint[i]*(far+near)*.8));}
 function woodPigment(r,k,x,z,x0,z0){const seed=hash(r,k),pal=maple[Math.min(4,Math.floor(seed*5))],grain=.016*Math.cos((z-z0)/WOOD_WIDTH*TAU*.87+seed*2.1)+.021*Math.sin((x-x0)*1.83+seed*TAU),sap=.018*Math.cos(x*.75+seed*4.3),light=diffuse(x,z)*.76;
  return tone(pal,.94+.095*hash(r,k+117)+grain+sap+light);}
 function build(){const vertices=[],wood=[],mat=[];
  const vert=(x,y,z,c)=>vertices.push(x,y,z,0,1,0,...c);
  function plane(x0,z0,x1,z1,y,color){let first=vertices.length/9,c00=color(x0,z0),c01=color(x0,z1),c11=color(x1,z1),c10=color(x1,z0);vert(x0,y,z0,c00);vert(x0,y,z1,c01);vert(x1,y,z1,c11);vert(x0,y,z0,c00);vert(x1,y,z1,c11);vert(x1,y,z0,c10);return first;}
  // Original continuous base support retained across the entire 30m x 40m plane.
  plane(-15,-20,15,20,-.045,()=>rgb('8d7054'));
  // Board material is authored inside the actual opaque hall only; under the covered mat and
  // outside the closed walls the original continuous floor slab remains, with no new geometry holes.
  const rows=Math.round(WOOD_Z*2/WOOD_WIDTH);
  for(let j=0;j<rows;j++){const z0=-WOOD_Z+j*WOOD_WIDTH,z1=Math.min(WOOD_Z,z0+WOOD_WIDTH),offset=(j*.517)%BOARD_LENGTH;
   const ranges=z0>=-7.64&&z1<=7.40?[[-WOOD_X,-3.60],[3.60,WOOD_X]]:[[-WOOD_X,WOOD_X]];
   for(const [lo,hi] of ranges){for(let k=Math.floor((lo-offset)/BOARD_LENGTH);k*BOARD_LENGTH+offset<hi;k++){
    const x0=Math.max(lo,k*BOARD_LENGTH+offset),x1=Math.min(hi,(k+1)*BOARD_LENGTH+offset);
    if(x1-x0<=.01)continue;
    // 4mm sealed joints on engineered plank modules; cap grain changes between modules.
    const p=[x0+JOINT*.5,z0+JOINT*.5,x1-JOINT*.5,z1-JOINT*.5];
    const first=plane(...p,-.039,(x,z)=>woodPigment(j,k,x,z,x0,z0));
    wood.push({first,x0:p[0],z0:p[1],x1:p[2],z1:p[3],row:j,module:k});
   }}
  }
  // Old mat outer base and every laid strip's exact footprint and height retained.
  plane(-3.6,-7.4,3.6,7.4,-.01,court);
  for(let row=0;row<32;row++){let z0=-7.4+row*.46-.228,z1=-7.4+row*.46+.228;for(let col=0;col<6;col++){
   let x0=-3.585+col*7.17/6,x1=-3.585+(col+1)*7.17/6;
   // Exact shared vertex coordinates include identical baked pigment along each width partition.
   const first=plane(x0,z0,x1,z1,-.0095,court);mat.push({first,x0,z0,x1,z1,row,col});
  }}
  return {vertices,wood,mat,woodWidth:WOOD_WIDTH,boardLength:BOARD_LENGTH};
 }
 return {build};
})();if(typeof module!=='undefined')module.exports=CourtMaterial08;
