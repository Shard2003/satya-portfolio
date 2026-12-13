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
  "gb": [
    "Monthly traffic · GB",
    500,
    30000,
    500
  ],
  "eligible": [
    "Eligible S3 share · %",
    0,
    100,
    5
  ],
  "routed": [
    "Eligible traffic rerouted · %",
    0,
    100,
    5
  ],
  "rate": [
    "Sample rate · cents/GB",
    1,
    12,
    0.5
  ]
},incident={
  "gb": 8000,
  "eligible": 75,
  "routed": 0,
  "rate": 5
},recovery={
  "gb": 8000,
  "eligible": 75,
  "routed": 100,
  "rate": 5
};
function evaluate({gb,eligible,routed,rate}){
  const avoided=gb*eligible*routed/10000,left=gb-avoided,cost=left*rate/100,ok=cost<=150;
  return result(ok,ok?'Inside the sample budget':'Processing spend exceeds budget',
    ok?'Verify the route tables and compare actual usage after the change.':'Check which subnets still use NAT for eligible requests. Some traffic may need to stay on NAT.',
    [['Still via NAT',fmt(left)+' GB'],['Monthly cost','$'+fmt(cost)],['Avoided cost','$'+fmt(avoided*rate/100)]],
    [['Monthly estimate vs budget',cost,150,' USD'],['Traffic via NAT',left,gb,' GB']],
    ['Start with an estimated $'+fmt(gb*rate/100)+' in processing costs.','Multiply eligible gigabytes by the share that uses the endpoint.','Charge the remaining '+fmt(left)+' GB at the example rate. Fixed NAT fees stay outside this calculation.']);
 }
