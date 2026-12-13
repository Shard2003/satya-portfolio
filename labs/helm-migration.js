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
  "job": [
    "Migration time · minutes",
    1,
    25,
    1
  ],
  "pods": [
    "New replicas",
    1,
    60,
    1
  ],
  "parallel": [
    "Replicas per batch",
    1,
    12,
    1
  ],
  "ready": [
    "Seconds per batch",
    15,
    300,
    15
  ]
},incident={
  "job": 12,
  "pods": 24,
  "parallel": 2,
  "ready": 90
},recovery={
  "job": 12,
  "pods": 24,
  "parallel": 4,
  "ready": 90
};
function evaluate({job,pods,parallel,ready}){
  const waves=Math.ceil(pods/parallel),update=waves*ready/60,total=job+update+5,ok=total<=30;
  return result(ok,ok?'Change fits the window':'Release would run late',
    ok?'Confirm spare capacity and test old and new app versions against the migrated schema.':'Shorten the migration or revise batch size after checking cluster headroom.',
    [['Batches',waves],['Rollout',fmt(update)+' min'],['Total',fmt(total)+' min']],
    [['Total vs window',total,30,' min'],['Migration plus rollout',job+update,25,' min']],
    ['The pre-upgrade Job must complete before the application rollout.','At '+parallel+' replicas per batch, the release needs '+waves+' batches.','Add '+job+' minutes for the Job, '+fmt(update)+' for the rollout and five minutes for checks and recovery.']);
 }
