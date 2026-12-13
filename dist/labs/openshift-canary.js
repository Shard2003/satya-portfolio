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
  "stable": [
    "Stable weight",
    0,
    256,
    1
  ],
  "canary": [
    "Canary weight",
    0,
    256,
    1
  ],
  "baseline": [
    "Stable error %",
    0,
    5,
    0.05
  ],
  "candidate": [
    "Canary error %",
    0,
    10,
    0.05
  ]
},incident={
  "stable": 80,
  "canary": 20,
  "baseline": 0.1,
  "candidate": 4
},recovery={
  "stable": 90,
  "canary": 10,
  "baseline": 0.1,
  "candidate": 4
};
function evaluate({stable,canary,baseline,candidate}){
  const total=stable+canary;
  if(!total)return result(false,'No traffic assigned','Give at least one backend a nonzero weight.',[['Stable','0'],['Canary','0'],['Decision','Hold']],[],['No traffic destination is active.']);
  const share=canary/total,errors=baseline*(1-share)+candidate*share,ok=errors<=.50000001;
  const limit=candidate<=.5?100:baseline<=.5?100*(.5-baseline)/(candidate-baseline):null;
  return result(ok,ok?'Within the error budget':'Hold the release',ok?'Verify the observed request mix before increasing traffic.':'Move weight toward the healthier version or reduce the error rate.',
    [['Canary share',fmt(share*100)+'%'],['Error estimate',fmt(errors,3)+'%'],['Errors per 10k',fmt(errors*100,1)]],
    [['Stable share',(1-share)*100,100,'%'],['Canary share',share*100,100,'%'],['Error rate vs target',errors,.5,'%']],
    ['Canary share is '+canary+' divided by '+total+' total weight.','Multiply each error rate by its share of requests, then add both results.',limit===null?'Neither backend meets the target.':'Maximum modeled canary share is '+fmt(limit)+'%.']);
 }
