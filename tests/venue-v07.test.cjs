const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs');
const V=require('../src/venue-v07.js'),s=V.build(),data=s.vertices;
t('coherent static venue groups with bounded geometry, complete finite vertex streams and no degenerate triangles',()=>{
 a.equal(s.groups.length,5);a.deepEqual(s.groups.map(g=>g.name),['end walls','side walls','roof truss','seating shells','aisles & rails']);a.ok(data.length/9<65000);a.ok(data.length/9>18000);
 let cursor=0;for(const g of s.groups){a.equal(g.start,cursor);a.ok(g.count>800&&g.count%3===0);cursor+=g.count}
 a.equal(cursor,data.length/9);for(let i=0;i<data.length;i+=27){const [p,q,r]=[0,9,18].map(k=>data.slice(i+k,i+k+3)),u=q.map((v,k)=>v-p[k]),v=r.map((v,k)=>v-p[k]);a.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9,'degenerate '+i)}
 for(let i=0;i<data.length;i+=9){a.ok(data.slice(i,i+9).every(Number.isFinite));a.ok(Math.abs(Math.hypot(...data.slice(i+3,i+6))-1)<1e-5);a.ok(data.slice(i+6,i+9).every(c=>c>=0&&c<=1));}
});
t('hall end/side walls actually possess recessed glazing, layered panel reveals, and distinct finishes',()=>{
 for(const g of s.groups.slice(0,2)){let q=[];for(let i=g.start;i<g.start+g.count;i++)q.push(data.slice(i*9,i*9+9));a.ok(q.some(v=>v[1]<.4));a.ok(q.some(v=>v[1]>5.8));
 let distance=q.map(v=>Math.abs(v[g.name==='side walls'?0:2]));a.ok(Math.max(...distance)-Math.min(...distance)>.16);
 let colors=new Set(q.map(v=>v.slice(6).map(x=>x.toFixed(2)).join(',')));a.ok(colors.size>25,'material palette too flat')}
 a.equal(s.families.endGlazing,14);a.equal(s.families.sideGlazing,12);
});
t('triangular web roof connections anchor to actual continuous upper/lower curved chords every bay',()=>{
 a.equal(s.trusses.length,7);for(const tr of s.trusses){a.equal(tr.top.length,13);a.equal(tr.bottom.length,13);a.equal(tr.diagonals.length,12);for(let i=0;i<13;i++){a.ok(tr.top[i][1]-tr.bottom[i][1]>.34);if(i>0){a.ok(tr.top[i][0]>tr.top[i-1][0]);a.equal(tr.top[i][2],tr.z)}}
 for(let i=0;i<12;i++){let [p,q]=tr.diagonals[i];a.deepEqual(p,i%2?tr.top[i]:tr.bottom[i]);a.deepEqual(q,i%2?tr.bottom[i+1]:tr.top[i+1]);}}
});
t('shell seat rows and central aisles preserve unobstructed run-off and real curve geometry',()=>{
 a.equal(s.seats.length,60);for(const seat of s.seats){a.ok(Math.abs(seat.x)>4.7&&Math.abs(seat.x)<8.5);a.ok(Math.abs(seat.z)>1.4);a.ok(seat.surfaceCount>=100);}
 const g=s.groups.find(g=>g.name==='seating shells');let y=new Set();for(let i=g.start;i<g.start+g.count;i++)y.add(data[i*9+1].toFixed(3));a.ok(y.size>50,'no curved shell levels');
 // All architecture (walls, trusses, seating and rail) remains outside playing envelope or overhead.
 for(let i=0;i<data.length;i+=9){let [x,y,z]=data.slice(i,i+3);a.ok(Math.abs(x)>4.35||Math.abs(z)>7.65||y>5.2,'intersects playing/runoff envelope');}
});
