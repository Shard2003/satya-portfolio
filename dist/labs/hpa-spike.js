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
  "pods": [
    "Current Pods",
    1,
    50,
    1
  ],
  "usage": [
    "Observed CPU · % of request",
    10,
    300,
    5
  ],
  "target": [
    "Target CPU · % of request",
    20,
    100,
    5
  ],
  "limit": [
    "Maximum replicas",
    1,
    100,
    1
  ]
},incident={
  "pods": 8,
  "usage": 135,
  "target": 60,
  "limit": 12
},recovery={
  "pods": 8,
  "usage": 135,
  "target": 60,
  "limit": 20
};
function evaluate({pods,usage,target,limit}){
  const desired=Math.ceil(pods*usage/target),granted=Math.min(limit,desired),forecast=pods*usage/granted,ok=desired<=limit;
  return result(ok,ok?'The target fits the cap':'The replica cap is binding',
    ok?'Confirm the cluster has room and that the new Pods become ready.':'Even at the limit, expected CPU is '+fmt(forecast,1)+'% of the request per Pod.',
    [['Desired Pods',desired],['Allowed Pods',granted],['Projected CPU',fmt(forecast,1)+'%']],
    [['Desired vs maximum',desired,limit,''],['After scaling vs target',forecast,target,'%']],
    ['Multiply '+pods+' Pods by the ratio '+usage+' / '+target+'.','Round up to '+desired+' replicas and apply the limit of '+limit+'.','Divide the unchanged total load across '+granted+' ready replicas to estimate average CPU.']);
 }
