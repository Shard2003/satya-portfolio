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
  "lag": [
    "Queued messages",
    1000,
    600000,
    1000
  ],
  "incoming": [
    "Incoming messages / sec",
    0,
    5000,
    50
  ],
  "speed": [
    "Messages / sec per worker",
    25,
    500,
    25
  ],
  "partitions": [
    "Topic partitions",
    1,
    48,
    1
  ],
  "limit": [
    "Worker ceiling",
    1,
    48,
    1
  ]
},incident={
  "lag": 120000,
  "incoming": 900,
  "speed": 100,
  "partitions": 8,
  "limit": 24
},recovery={
  "lag": 120000,
  "incoming": 900,
  "speed": 100,
  "partitions": 12,
  "limit": 24
};
function evaluate({lag,incoming,speed,partitions,limit}){
  const target=Math.ceil((incoming+lag/600)/speed),workers=Math.min(target,partitions,limit);
  const free=workers*speed-incoming,seconds=free>0?Math.ceil(lag/free):null,ok=seconds!==null&&seconds<=600;
  return result(ok,ok?'Backlog clears in time':free<=0?'Backlog cannot drain':'Catch-up target missed',
    ok?'The pool can absorb incoming events and drain the queue within the target.':(partitions<=limit?'Partitions cap parallelism.':'The worker ceiling caps parallelism.')+' This workload needs '+target+' workers at the chosen speed.',
    [['Workers needed',target],['Workers used',workers],['Catch-up',seconds===null?'No drain':fmt(seconds/60)+' min']],
    [['Available workers',workers,target,''],['Processing vs demand',workers*speed,incoming+lag/600,' /s']],
    ['Add '+fmt(lag/600)+' queued messages per second to incoming traffic.','Workers cannot exceed '+partitions+' partitions or the configured limit of '+limit+'.','Spare processing capacity is '+free+' messages per second.']);
 }
