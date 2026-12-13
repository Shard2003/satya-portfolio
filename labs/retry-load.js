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
  "base": [
    "New requests per second",
    100,
    5000,
    100
  ],
  "failure": [
    "Failure probability · %",
    0,
    100,
    5
  ],
  "retries": [
    "Maximum retries per request",
    0,
    6,
    1
  ],
  "capacity": [
    "Downstream attempts per second",
    100,
    10000,
    50
  ]
},incident={
  "base": 1000,
  "failure": 40,
  "retries": 5,
  "capacity": 1550
},recovery={
  "base": 1000,
  "failure": 35,
  "retries": 2,
  "capacity": 1550
};
function evaluate({base,failure,retries,capacity}){
  const p=failure/100;let calls=0;
  for(let i=0;i<=retries;i++)calls+=base*Math.pow(p,i);
  const remaining=Math.pow(p,retries+1)*100,ok=calls<=capacity+1e-8&&remaining<=5+1e-8;
  return result(ok,ok?'Retries fit both limits':'Retry policy needs review',
    ok?'Check the latency budget and spread retry times with jitter.':calls>capacity?'Retries amplify demand beyond capacity. Reduce new traffic or fix the underlying failure.':'Too many reads still fail. Improve downstream health before adding retries.',
    [['Attempts/s',fmt(calls,1)],['Load factor',fmt(calls/base,3)+'×'],['Final failures',fmt(remaining,3)+'%']],
    [['Attempts vs capacity',calls,capacity,'/s'],['Final failures vs goal',remaining,5,'%']],
    ['Every request makes one initial attempt. Only failed attempts can generate another.','Sum the expected attempts across '+(retries+1)+' possible rounds.','Raise the failure probability to the number of attempts to estimate the share that fails every time.']);
 }
