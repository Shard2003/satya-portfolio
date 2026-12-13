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
  "age": [
    "Replica age · seconds",
    0,
    300,
    5
  ],
  "detect": [
    "Detection and fencing · min",
    1,
    10,
    1
  ],
  "promote": [
    "Database promotion · min",
    1,
    20,
    1
  ],
  "apps": [
    "Application recovery · min",
    1,
    20,
    1
  ],
  "verify": [
    "Routing and checks · min",
    1,
    10,
    1
  ]
},incident={
  "age": 90,
  "detect": 3,
  "promote": 8,
  "apps": 14,
  "verify": 3
},recovery={
  "age": 30,
  "detect": 2,
  "promote": 6,
  "apps": 8,
  "verify": 2
};
function evaluate({age,detect,promote,apps,verify}){
  const time=detect+Math.max(promote,apps)+verify,ok=age<=60&&time<=15;
  return result(ok,ok?'Both recovery targets met':'Recovery plan needs work',
    ok?'Confirm the modeled timings in a controlled rehearsal.':(time>15?'Reduce the critical path by '+(time-15)+' minutes. ':'')+(age>60?'The replica is '+(age-60)+' seconds too old.':''),
    [['Recovery time',time+' min'],['Data at risk',age+' sec'],['Objectives met',(Number(time<=15)+Number(age<=60))+' / 2']],
    [['Time vs RTO',time,15,' min'],['Replica age vs RPO',age,60,' sec']],
    ['Detection and fencing take '+detect+' minutes.','The two parallel steps take '+Math.max(promote,apps)+' minutes together.','Routing and checks add '+verify+' minutes. Faster cutover cannot compensate for a stale replica.']);
 }
