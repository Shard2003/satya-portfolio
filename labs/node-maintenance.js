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
  "replicas": [
    "Desired replicas",
    2,
    30,
    1
  ],
  "unready": [
    "Unready elsewhere",
    0,
    8,
    1
  ],
  "minimum": [
    "Minimum available",
    1,
    30,
    1
  ],
  "move": [
    "Healthy Pods to move",
    1,
    10,
    1
  ],
  "wait": [
    "Replacement time · sec",
    10,
    180,
    5
  ]
},incident={
  "replicas": 10,
  "unready": 2,
  "minimum": 8,
  "move": 4,
  "wait": 45
},recovery={
  "replicas": 10,
  "unready": 0,
  "minimum": 8,
  "move": 4,
  "wait": 45
};
function evaluate({replicas,unready,minimum,move,wait}){
  const healthy=replicas-unready;
  if(healthy<move||minimum>replicas)return result(false,'Check the workload counts','The Pods to move must fit within the healthy count. The minimum must fit within the total.',[['Replicas',replicas],['Unready',unready],['To move',move]],[],['Adjust the inputs to describe an attainable state.']);
  const wave=Math.min(Math.max(0,healthy-minimum),move),cycles=wave?Math.ceil(move/wave):0;
  return result(wave>0,wave?'Evictions can proceed in waves':'Maintenance is blocked',
    wave?'Wait for replacement readiness between waves and recheck the actual disruption allowance.':'Restore unhealthy replicas or add ready capacity before moving a healthy Pod.',
    [['Healthy now',healthy],['First wave',wave],['Time to recover',wave?wait*cycles+' sec':'Blocked']],
    [['Healthy replicas',healthy,replicas,''],['Allowed first wave',wave,move,'']],
    ['Subtract '+unready+' unready replicas from '+replicas+' desired replicas.','The budget allows '+Math.max(0,healthy-minimum)+' simultaneous voluntary disruptions.',wave?'The model needs '+cycles+' recovery wave(s).':'Wait until a voluntary disruption is allowed.']);
 }
