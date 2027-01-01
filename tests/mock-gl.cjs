/* Source-level WebGL submission audit using mock GL. Not raster/device verification.
   Compare shader bytes, effective vertex/index streams, all material and matrix
   uniforms, texture unit selection and draw order from the actual renderer. */
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),bytes=x=>Buffer.from(x.buffer,x.byteOffset,x.byteLength),fmat=x=>Array.from(new Float32Array(x));
function sourceScripts(html){return [...html.matchAll(/<script>\s*([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>['const Aero=','const AthleteAsset=','const AthletePacking=','const AthleteRig=','const VenueArt07=','const CourtMaterial08=','const Studio='].some(k=>s.includes(k)))}
function engine(html){
 const C={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,FLOAT:3,UNSIGNED_SHORT:4,TRIANGLES:5,TEXTURE_2D:6,TEXTURE0:20,TEXTURE1:21,VERTEX_SHADER:22,FRAGMENT_SHADER:23,RENDERER:24};
 const bound={},attr={},uniform={},textures={},enabled=new Set(),shaders=[],draws=[];let counts={},active=C.TEXTURE0,textureN=0;
 function count(k){counts[k]=(counts[k]||0)+1}function noop(){}
 const gl=new Proxy({...C,createShader:k=>({k}),createProgram:()=>({}),shaderSource(s,src){shaders.push(hash(src));},getShaderParameter:()=>true,getProgramParameter:()=>true,getAttribLocation:(_,k)=>({p:0,n:1,c:2,joint:3,weight:4}[k]??-1),getUniformLocation:(_,k)=>k,getParameter:()=> 'mock WebGL',
  createBuffer:()=>({data:null}),bindBuffer(target,b){bound[target]=b;count('bindBuffer')},bufferData(target,data){bound[target].data=data.slice();count('bufferData')},
  enableVertexAttribArray(k){enabled.add(k);count('enableAttr')},disableVertexAttribArray(k){enabled.delete(k);count('disableAttr')},vertexAttribPointer(k,size,type,norm,stride,offset){attr[k]={buf:bound[C.ARRAY_BUFFER],size,type,norm,stride,offset};count('attributePointer')},
  uniform1f(k,v){uniform[k]=Math.fround(v);count('uniform1f')},uniform1i(k,v){uniform[k]=v},uniform2f(k,...v){uniform[k]=fmat(v)},uniform3fv(k,v){uniform[k]=fmat(v)},uniformMatrix4fv(k,transpose,v){a.equal(transpose,false);uniform[k]=fmat(v);count('matrix')},
  createTexture:()=>({id:++textureN}),activeTexture(k){active=k},bindTexture(target,tex){textures[active]=tex?.id||0;count('bindTexture')},
  drawElements(mode,n,type,offset){
   count('drawElements');a.equal(type,C.UNSIGNED_SHORT);a.equal(mode,C.TRIANGLES);
   const idx=bound[C.ELEMENT_ARRAY_BUFFER].data.subarray(offset/2,offset/2+n);let min=Infinity,max=-1;for(const i of idx){min=Math.min(min,i);max=Math.max(max,i);}
   const normalized=new Uint16Array(n);for(let k=0;k<n;k++)normalized[k]=idx[k]-min;
   const v=attr[0].buf.data;for(let i=0;i<5;i++){a.equal(attr[i].buf,attr[0].buf);a.equal(attr[i].stride,68);a.ok(enabled.has(i));}
   draws.push({kind:'elements',n,vertexHash:hash(bytes(v.subarray(min*17,(max+1)*17))),indicesHash:hash(bytes(normalized)),attrs:[0,1,2,3,4].map(i=>[attr[i].size,attr[i].stride,attr[i].offset]),uniforms:JSON.stringify(uniform),textures:JSON.stringify(textures)});
  },
  drawArrays(mode,first,n){count('drawArrays');a.equal(mode,C.TRIANGLES);const v=attr[0].buf.data;for(let i=0;i<3;i++){a.equal(attr[i].buf,attr[0].buf);a.equal(attr[i].stride,36);a.ok(enabled.has(i))}draws.push({kind:'arrays',n,...(draws.length===0?{raw:v.subarray(first*9,(first+n)*9)}:{}),vertexHash:hash(bytes(v.subarray(first*9,(first+n)*9))),attrs:[0,1,2].map(i=>[attr[i].size,attr[i].stride,attr[i].offset]),uniforms:JSON.stringify(uniform),textures:JSON.stringify(textures)})}
 },{get:(o,k)=>k in o?o[k]:noop});
 const painter=new Proxy({createLinearGradient:()=>({addColorStop:noop}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>k in o?o[k]:noop});
 const ctx={console,window:{devicePixelRatio:1},document:{createElement:()=>({width:0,height:0,getContext:()=>painter})},canvas:{width:1000,height:650,getBoundingClientRect:()=>({width:1000,height:650}),getContext:()=>gl}};
 vm.createContext(ctx);for(let s of sourceScripts(html))vm.runInContext(s,ctx);const studio=vm.runInContext('Studio.init(canvas)',ctx);return{studio,shaders,frame(state){draws.length=0;counts={};studio.frame(state,1/60);return{counts:{...counts},draws:[...draws]}}}
}
function player(x,z,sg){return{x,z,phase:1.3,motion:.5,moveX:.6,moveZ:-.45,swing:null,feet:[{x:x-sg*.22,z:z+.02,y:0,pitch:0},{x:x+sg*.17,z:z-.1,y:.045,pitch:.06}],gait:{reach:.25},pose:{c:[x+sg*.49,1.56,z-sg*.45],u:[sg*.5,.64,-sg*.58]}}}




module.exports={engine,player};
