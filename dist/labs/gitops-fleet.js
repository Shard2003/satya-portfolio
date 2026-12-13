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
  "clusters": [
    "Fleet size",
    2,
    48,
    1
  ],
  "parallel": [
    "Clusters per wave",
    1,
    12,
    1
  ],
  "duration": [
    "Minutes per wave",
    1,
    15,
    1
  ],
  "failure": [
    "First failing wave · 0 for none",
    0,
    12,
    1
  ]
},incident={
  "clusters": 24,
  "parallel": 4,
  "duration": 5,
  "failure": 2
},recovery={
  "clusters": 24,
  "parallel": 4,
  "duration": 5,
  "failure": 0
};
function evaluate({clusters,parallel,duration,failure}){
  const waves=Math.ceil(clusters/parallel),allowed=Math.floor(45/duration);
  const blocked=failure>0&&failure<=Math.min(waves,allowed),done=blocked?failure-1:Math.min(allowed,waves);
  const healthy=Math.min(done*parallel,clusters),held=blocked?Math.min(parallel,clusters-healthy):0,ok=healthy===clusters;
  return result(ok,ok?'Fleet release complete':blocked?'Health gate stopped promotion':'Change window exhausted',
    ok?'All modeled waves passed their health checks.':blocked?'Investigate the failed wave before retrying.':'Another complete wave will not fit. Adjust the batch size or schedule another window.',
    [['Verified clusters',healthy],['Held for review',held],['Elapsed',(done+Number(blocked))*duration+' min']],
    [['Verified',healthy,clusters,''],['Held wave',held,clusters,''],['Untouched',clusters-healthy-held,clusters,'']],
    ['This plan needs '+waves+' waves and '+waves*duration+' minutes if healthy.',done+' waves passed. '+(clusters-healthy-held)+' clusters have not started.',failure>waves?'The failure is outside the plan.':blocked?'Wave '+failure+' needs investigation.':'Start only the waves that can finish in the window.']);
 }
