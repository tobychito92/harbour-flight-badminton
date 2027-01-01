/* Preserve every vertex, index, material group and draw. One VBO/EBO bind
   per athlete instead of rebinding and respecifying attributes for each group. */
const AthletePacking=(()=>{
 function pack(meshes){const vertexCount=meshes.reduce((n,m)=>n+m.p.length/3,0);if(!Number.isInteger(vertexCount)||vertexCount>65535)throw Error('Athlete index budget exceeded');const total=meshes.reduce((n,m)=>n+m.i.length,0),vertices=new Float32Array(vertexCount*17),indices=new Uint16Array(total),groups=[];let base=0,indexOffset=0;
 for(let m of meshes){const n=m.p.length/3;if(n!==m.n.length/3||n!==m.c.length/3||n!==m.j.length/4||n!==m.w.length/4)throw Error('Athlete attribute length mismatch');
  for(let i=0;i<n;i++){let k=(base+i)*17,h=i*3,j=i*4;vertices[k]=m.p[h];vertices[k+1]=m.p[h+1];vertices[k+2]=m.p[h+2];vertices[k+3]=m.n[h];vertices[k+4]=m.n[h+1];vertices[k+5]=m.n[h+2];vertices[k+6]=m.c[h];vertices[k+7]=m.c[h+1];vertices[k+8]=m.c[h+2];vertices[k+9]=m.j[j];vertices[k+10]=m.j[j+1];vertices[k+11]=m.j[j+2];vertices[k+12]=m.j[j+3];vertices[k+13]=m.w[j];vertices[k+14]=m.w[j+1];vertices[k+15]=m.w[j+2];vertices[k+16]=m.w[j+3]}
  for(let j=0;j<m.i.length;j++){let index=m.i[j];if(!Number.isInteger(index)||index<0||index>=n)throw Error('Athlete index out of bounds');indices[indexOffset+j]=base+index}
  let jersey=m.name==='jersey',cloth=jersey||m.name==='shorts'||m.name==='collar'||/^(cuff|sock|lace)\./.test(m.name),shoe=/^(shoe|sole|midsole)\.?/.test(m.name);
  groups.push({name:m.name,jersey,kind:cloth?1:shoe?2:3,bodyMask:m.name==='skin'?1:0,count:m.i.length,byteOffset:indexOffset*2});indexOffset+=m.i.length;base+=n;
 }return {vertices,indices,groups,vertexCount}
 }
 function bind(gl,gpu,att,joints,weights){gl.bindBuffer(gl.ARRAY_BUFFER,gpu.vb);for(let i=0;i<att.length;i++)gl.vertexAttribPointer(att[i],3,gl.FLOAT,false,68,i*12);gl.vertexAttribPointer(joints,4,gl.FLOAT,false,68,36);gl.vertexAttribPointer(weights,4,gl.FLOAT,false,68,52);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gpu.ib)}
 function draw(gl,gpu,material){for(let g of gpu.groups){material(g);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,g.byteOffset)}}
 return {pack,bind,draw}
})();if(typeof module!=='undefined')module.exports=AthletePacking;
