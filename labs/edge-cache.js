"use strict";
function fmt(x,n=2){return Number(x.toFixed(n)).toLocaleString('en-US',{maximumFractionDigits:n})}
function result(ok,headline,summary,metrics,bars,reasoning){return {ok,headline,summary,metrics,bars,reasoning}}
function run(values=incident){
 if(!values||typeof values!=='object'||Array.isArray(values))throw Error('Expected an input object.');
 for(const [k,[label,min,max,step]] of Object.entries(controls)){
   const x=values[k];
   if(!Number.isFinite(x)||x<min||x>max||Math.abs((x-min)/step-Math.round((x-min)/step))>1e-5)
     throw Error(label+' must be '+min+' to '+max+' in steps of '+step+'.');
 }
 for(const k of Object.keys(values))if(!Object.hasOwn(controls,k))throw Error('Unknown input '+k);
 return evaluate(values);
}

const controls={
  "rate": [
    "Total requests per second",
    100,
    20000,
    100
  ],
  "bypass": [
    "Private requests · %",
    0,
    100,
    5
  ],
  "hit": [
    "Hit rate on public reads · %",
    0,
    100,
    5
  ],
  "cap": [
    "Origin capacity · requests/s",
    100,
    10000,
    100
  ]
},incident={
  "rate": 5000,
  "bypass": 20,
  "hit": 60,
  "cap": 1800
},recovery={
  "rate": 5000,
  "bypass": 20,
  "hit": 85,
  "cap": 1800
};
function evaluate({rate,bypass,hit,cap}){
  const privateRate=rate*bypass/100,eligible=rate-privateRate,saved=eligible*hit/100,origin=rate-saved,ok=origin<=cap;
  const need=eligible>0?Math.max(0,(rate-cap)*100/eligible):0;
  return result(ok,ok?'Origin load is within capacity':'Origin requests exceed capacity',
    privateRate>cap?'Private traffic alone exceeds capacity. Add origin capacity or reduce demand.':ok?'Check response freshness and latency during a burst.':'Increase hits on eligible public reads or scale the backend.',
    [['Cache hits/s',fmt(saved)],['Origin req/s',fmt(origin)],['Spare req/s',fmt(cap-origin)]],
    [['Origin vs capacity',origin,cap,'/s'],['Hits vs all requests',saved,rate,'/s']],
    [fmt(privateRate)+' private requests per second bypass the cache.',fmt(eligible)+' public requests per second are eligible. The rest of those requests go to the origin after a miss.',privateRate>cap?'Even a perfect hit rate cannot absorb this load.':'Minimum hit rate on eligible reads is '+fmt(Math.ceil(need*100)/100,2)+'%.']);
 }
