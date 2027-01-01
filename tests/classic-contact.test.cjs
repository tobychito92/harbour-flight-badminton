'use strict';
const t=require('node:test'),a=require('node:assert/strict'),{boot,receive,hit}=require('./classic-fixture.cjs');
t('actual original first serve/drop and independent source manual Smash: early and late possible guidance, strict 15-tick ready, identical game state',()=>{
 const x=receive(boot(false)),y=receive(boot(true)),branch=boot(false),possible=[],ready=[];
 a.equal(x.length,y.length);
 for(let i=0;i<x.length;i++){a.deepEqual(y[i].q,x[i].q);a.equal(y[i].hud.cue,x[i].hud.cue);let r=y[i].hud;if(r.opportunity==='possible'){possible.push(i);a.equal(r.stage,'prepare');a.equal(r.text,'可嘗試接拍（提示）');a.equal(r.hidden,false);a.equal(hit(branch,y[i].q),true)}if(r.stage==='ready'){ready.push(i);a.equal(r.opportunity,'none');a.equal(r.text,'可出拍（提示）');}if(r.stage==='idle'){a.equal(r.hidden,true);a.equal(r.opportunity,'none')}}
 a.ok(possible.some(i=>i>=61&&i<94));a.ok(possible.some(i=>i>108&&i<=129));a.ok(!possible.some(i=>i<61||i>129));a.deepEqual(ready,[...Array(15)].map((_,i)=>94+i));console.log('original contact starts',JSON.stringify({possible,ready}));
});
t('pure opportunity certificate rejects future-only, holes, invalid records and strict Ready, preserving original guide freshness',()=>{
 const c=boot(true),r=start=>({start,contactTick:start+8,contactDx:.1}),v=(f,n)=>a.equal(c.f.opportunity(f),n);
 v({state:'prepare',validForTicks:15,rawStarts:[r(0),r(1),r(3)]},2);v({state:'prepare',validForTicks:1,rawStarts:[r(0),r(1)]},1);v({state:'prepare',validForTicks:15,rawStarts:[r(1),r(2)]},0);v({state:'prepare',validForTicks:15,rawStarts:[r(0),r(2)]},1);
 for(const f of [{state:'ready',validForTicks:15,rawStarts:[r(0)]},{state:'idle',validForTicks:15,rawStarts:[r(0)]},{state:'prepare',validForTicks:16,rawStarts:[r(0)]},{state:'prepare',validForTicks:15,rawStarts:[{...r(0),contactTick:0}]},null])v(f,0);
});
t('three fast legitimate source trajectories and normal manual release, no displayed possible start false positive',()=>{
 const specs=[{type:'smash',x:.2,y:2.4,z:-3.3,tx:.35,tz:4.25,px:0},{type:'smash',x:1.8,y:2.37,z:-3.5,tx:-2.15,tz:4.25,px:.7},{type:'smash',x:-1.8,y:2.37,z:-3.5,tx:2.15,tz:4.25,px:-.7}],branch=boot(false);let smash=0,after=0;
 for(const s of specs){let x=boot(false),y=boot(true),n=0;x.f.seed(s);y.f.seed(s);for(let i=0;i<150;i++){const q=y.copy(),h=y.hud();a.deepEqual(q,x.copy());if(q.state.phase!=='rally'){a.equal(h.opportunity,'none');a.equal(h.hidden,true);break}if(h.opportunity==='possible'){n++;a.equal(hit(branch,q),true)}x.step();y.step()}a.ok(n>0);smash+=n}
 const x=receive(boot(false),{at:52,release:76,code:'KeyD'}),y=receive(boot(true),{at:52,release:76,code:'KeyD'});
 for(let i=0;i<y.length;i++){a.deepEqual(x[i].q,y[i].q);let h=y[i].hud;if(i>=52&&i<76){a.equal(h.hidden,true);a.equal(h.opportunity,'none')}if(i>=76&&h.opportunity==='possible'){after++;a.equal(hit(branch,y[i].q),true)}}
 a.ok(after>0);console.log('adversarial starts',JSON.stringify({smash,after}));
});
t('no automatic hit, actual manual shot during possible, pause/manual/assist invalidate, Aero isolated',()=>{
 let x=boot(false),y=boot(true);for(const g of [x,y]){g.button('flight');g.tap('clear')}let seen=false;for(let i=0;i<500;i++){x.step();y.step();a.deepEqual(x.copy(),y.copy());if(y.hud().opportunity==='possible'){seen=true;break}}a.ok(seen);for(const g of [x,y])g.tap('smash');a.equal(y.hud().hidden,true);a.deepEqual(x.copy(),y.copy());for(let i=0;i<25;i++){x.step();y.step();a.deepEqual(x.copy(),y.copy());if(y.copy().state.rally===3)break}a.equal(y.copy().state.rally,3);
 for(const action of ['manual','assist','pause']){let c=boot(true);c.button('flight');c.tap('clear');let yes=false;for(let i=0;i<500;i++){c.step();if(c.hud().opportunity==='possible'){yes=true;break}}a.ok(yes);if(action==='manual')c.key('KeyA');if(action==='assist')c.button('mode');if(action==='pause')c.button('main');a.equal(c.hud().hidden,true);a.equal(c.hud().opportunity,'none')}
 const c=boot(true);c.tap('clear');for(let i=0;i<100;i++){c.step();a.equal(c.hud().hidden,true);a.equal(c.hud().opportunity,'none')}
});
