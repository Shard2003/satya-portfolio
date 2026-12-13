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
  "nodes": [
    "Nodes per zone",
    1,
    12,
    1
  ],
  "pods": [
    "Required replicas",
    5,
    200,
    1
  ],
  "cpu": [
    "CPU per Pod · mCPU",
    100,
    2500,
    50
  ],
  "memory": [
    "RAM per Pod · MiB",
    256,
    8192,
    256
  ]
},incident={
  "nodes": 3,
  "pods": 48,
  "cpu": 500,
  "memory": 1536
},recovery={
  "nodes": 4,
  "pods": 48,
  "cpu": 500,
  "memory": 1536
};
function evaluate({nodes,pods,cpu,memory}){
  const c=Math.floor(3500/cpu),m=Math.floor(13312/memory),slots=Math.min(c,m);
  const capacity=slots*nodes*2,required=Math.ceil(pods/(slots*2)),ok=capacity>=pods;
  return result(ok,ok?'Capacity survives zone loss':'Insufficient failover capacity',
    ok?(capacity-pods)+' replica slots remain available.':(pods-capacity)+' replicas would be pending. This setup needs '+required+' nodes per zone.',
    [['Pods per node',slots],['After failure',capacity+' slots'],['Min. nodes / zone',required]],
    [['Normal capacity',slots*nodes*3,pods,''],['Failover capacity',capacity,pods,'']],
    ['CPU fits '+c+' Pods per node. Memory fits '+m+'.','The tighter resource limits each node to '+slots+' Pods.','One zone is offline, leaving '+2*nodes+' nodes. Additional scheduling rules may further reduce capacity.']);
 }
