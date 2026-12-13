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
  "desired": [
    "Target replicas",
    1,
    40,
    1
  ],
  "cpu": [
    "Free CPU · mCPU",
    250,
    20000,
    250
  ],
  "ram": [
    "Free memory · MiB",
    512,
    32768,
    256
  ]
},incident={
  "desired": 8,
  "cpu": 3000,
  "ram": 5120
},recovery={
  "desired": 8,
  "cpu": 4500,
  "ram": 7168
};
function evaluate({desired,cpu,ram}){
  const c=Math.floor(cpu/500),m=Math.floor(ram/768),fit=Math.min(c,m),ok=fit>=desired;
  return result(ok,ok?'Quota covers both releases':'Keep the current Route',
    ok?'Start the replacement, check readiness and test the new Service before switching the Route.':'The replacement is short by '+(desired-fit)+' Pods. Increase headroom before promotion.',
    [['CPU slots',c],['Memory slots',m],['New Pods that fit',Math.min(desired,fit)]],
    [['CPU required',desired*500,cpu,' mCPU'],['Memory required',desired*768,ram,' MiB']],
    ['Keep the original release running as a rollback option.','The free CPU can serve '+c+' new Pods. Memory can serve '+m+'.','Only '+fit+' complete Pods fit both limits. Route weights do not change quota.']);
 }
