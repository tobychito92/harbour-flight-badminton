'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{engine,player}=require('./mock-gl.cjs');
const root=path.join(__dirname,'..'),rd=f=>fs.readFileSync(path.join(root,f)),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),material=require('../src/court-material-v08.js');
const oldFloor=6+61*11*6+6+32*6,close=(x,y)=>Math.abs(x-y)<1e-8,lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
t('Authored maple module and sports mat static geometry, bounded vertex colors, continuous exact original mat footprint',()=>{
 const d=material.build(),v=d.vertices;a.equal(d.wood.length,733);a.equal(d.mat.length,192);a.equal(d.woodWidth,.19);a.equal(d.boardLength,3.6);a.ok(v.length/9-oldFloor<=1380&&v.every(Number.isFinite));
 for(let i=0;i<v.length;i+=9){a.deepEqual(v.slice(i+3,i+6),[0,1,0]);a.ok(v.slice(i+6,i+9).every(c=>c>=0&&c<=1));a.ok([-.045,-.039,-.01,-.0095].includes(v[i+1]));}
 for(const b of d.wood){a.ok(b.x1>b.x0&&b.z1>b.z0&&b.x1-b.x0<=3.60001&&b.z1-b.z0<=.190001);a.ok(b.x0>=-9.26-1e-8&&b.x1<=9.26+1e-8&&b.z0>=-12.54-1e-8&&b.z1<=12.54+1e-8);}
 const w=d.wood.map(b=>lum(v.slice(b.first*9+6,b.first*9+9))),m=[];
 for(let j=0;j<32;j++){const row=d.mat.slice(j*6,j*6+6);a.ok(close(row[0].x0,-3.585)&&close(row.at(-1).x1,3.585));for(let k=0;k<6;k++){const q=row[k];a.ok(close(q.z0,-7.4+j*.46-.228)&&close(q.z1,-7.4+j*.46+.228));if(k)a.ok(close(row[k-1].x1,q.x0));m.push(...[0,1,2,4].map(n=>lum(v.slice((q.first+n)*9+6,(q.first+n)*9+9))));if(k)a.deepEqual(v.slice((q.first+1)*9+6,(q.first+1)*9+9),v.slice((row[k-1].first+2)*9+6,(row[k-1].first+2)*9+9));}}
 const range=x=>Math.max(...x)-Math.min(...x);a.ok(range(w)>.055&&range(w)<.24);a.ok(range(m)>.05&&range(m)<.22);
});
t('Actual source-level mock GL: floor change only, 47 draws, original white lines/architecture/net byte-exact, both flight modes',()=>{
 const original=rd('tests/fixtures/original-v08-render.js');a.equal(sha(original),'d8cd4da2568f4854f72ac7b7e89f2a1a1082bb837375554aa5d3fdfdb4838752');
 const html=['aero','athlete-data','athlete-packing','rig','venue-v07'].map(m=>'<script>\n'+rd('src/'+m+'.js').toString()+'\n</script>').join('\n')+'<script>\n'+original.toString()+'\n</script>';
 const A=engine(html),B=engine(rd('Harbour-Flight.html').toString()),d=material.build(),floor=d.vertices.length/9,bytes=q=>Buffer.from(q.buffer,q.byteOffset,q.byteLength);
 a.deepEqual(A.shaders,B.shaders);a.equal(A.studio.verts,69000);a.equal(B.studio.verts,69000+floor-oldFloor);a.ok(B.studio.verts<=70380);a.equal(A.studio.actorVertices,43883);a.equal(B.studio.actorVertices,43883);
 const p=[player(.9,3.45,1),player(-.4,-3.6,-1)];
 for(let i=0;i<2;i++){if(i){p[0].x=1.15;p[0].pose={c:[1.35,2.01,3.05],u:[.25,.9,.3]};p[0].swing={t:.10};p[1].phase=2.55}const state={p,b:{x:.15,y:2.3,z:1.2,vx:0,vy:4,vz:-15,...(!i?{aero:1,ax:.2,ay:.6,az:.77}:{})}},x=A.frame(state),y=B.frame(state);a.equal(x.draws.length,47);a.equal(y.draws.length,47);a.deepEqual(x.counts,y.counts);let ax=x.draws[0],by=y.draws[0];for(const k of ['kind','attrs','uniforms','textures'])a.deepEqual(ax[k],by[k]);a.ok(bytes(ax.raw.subarray(oldFloor*9)).equals(bytes(by.raw.subarray(floor*9))));a.ok(bytes(by.raw.subarray(0,floor*9)).equals(bytes(new Float32Array(d.vertices))));for(let j=1;j<47;j++)a.deepEqual(x.draws[j],y.draws[j]);}
});
