/* A rolling deterministic prediction cache for the advanced flight only.
   Never substitutes an approximate trajectory. Every generated tick is the exact
   original Aero.step(1/120); cached snapshots are immutable and invalidated on
   a strike or changed ball state, including changes to orientation/angular rate. */
const FlightForecast=(()=>{
 const DT=1/120,keys=['aero','x','y','z','vx','vy','vz','ax','ay','az','wx','wy','wz'],equal=(a,b)=>!!a&&!!b&&keys.every(k=>Object.is(a[k],b[k]));
 function create(step){let object=null,cache=[],head=0;const stats={generated:0,reused:0,resets:0,rebases:0};
  function reset(b){object=b;cache=[Object.freeze({...b})];head=0;stats.resets++;}
  function view(b){if(!b||b.aero!==1)throw Error('Aero forecast requires advanced ball');if(b!==object)reset(b);else if(!equal(cache[head],b)){let at=-1,end=Math.min(head+16,cache.length-1);for(let i=head+1;i<=end;i++)if(equal(cache[i],b)){at=i;break;}if(at<0)reset(b);else{head=at;if(head>=72){cache=cache.slice(head);head=0;stats.rebases++;}}}
   const lane=cache,origin=head;
   return {at(ticks){if(!Number.isInteger(ticks)||ticks<0||ticks>600)throw Error('Forecast tick budget');let i=origin+ticks;if(i<lane.length)stats.reused++;while(lane.length<=i){let q={...lane[lane.length-1]};step(q,DT);lane.push(Object.freeze(q));stats.generated++;}return lane[i];}};
  }
  return {view,stats,clear(){object=null;cache=[];head=0}}
 }
 return {create}
})();if(typeof module!=='undefined')module.exports=FlightForecast;
