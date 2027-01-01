'use strict';
const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),rd=p=>fs.readFileSync(path.join(root,p)),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
t('Python build recipe matches both complete static aliases; exact asset hashes',()=>{
 const modules=['physics','classic-timing','aero','flight-forecast','serve-plan','athlete-data','athlete-packing','footwork','rig','venue-v07','court-material-v08','render','game'];
 const html=rd('src/stage.html').toString().replace('<!--APP-->',modules.map(s=>'<script>\n'+rd('src/'+s+'.js').toString()+'\n</script>').join('\n'));const b=Buffer.from(html);
 a.ok(b.equals(rd('Harbour-Flight.html')));a.ok(b.equals(rd('index.html')));a.equal(sha(b),'1ae11d6cee122005d4616054703bcf15dab6f176321164ea32cc35f82f94dcb3');
 a.equal(sha(rd('assets/athlete.blend')),'c176af3f3a8c07fed40b8ccc8acf4f0057b900d554c8b20b54a2cc2a67ef0fcb');
 a.equal(sha(rd('src/athlete-data.js')),'074c0ad39d2fc5a538099bb65329d2312a3b6eb8be031aa58cac0f5df89136b1');
});
