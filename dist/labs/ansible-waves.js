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
  "hosts": [
    "Fleet size",
    5,
    200,
    5
  ],
  "batch": [
    "Hosts per batch",
    1,
    40,
    1
  ],
  "minutes": [
    "Minutes per batch",
    1,
    30,
    1
  ]
},incident={
  "hosts": 40,
  "batch": 10,
  "minutes": 9
},recovery={
  "hosts": 40,
  "batch": 8,
  "minutes": 9
};
function evaluate({hosts,batch,minutes}){
  const count=Math.ceil(hosts/batch),down=Math.min(hosts,batch),min=hosts-down,need=Math.ceil(hosts*.8),time=count*minutes,ok=min>=need&&time<=60;
  const low=Math.ceil(hosts/Math.floor(60/minutes)),high=hosts-need;
  return result(ok,ok?'Batch plan fits':'Adjust the patch plan',
    min<need?'Too many hosts are offline together.':time>60?'The fleet stays available, but the window closes before the last batch.':'Verify each batch returns to service before the next one starts.',
    [['Healthy hosts',min],['Batches',count],['Total time',time+' min']],
    [['Offline vs allowed',down,hosts-need,''],['Duration vs window',time,60,' min']],
    ['At least '+need+' hosts must be healthy.','Round the fleet size divided by batch size up to '+count+' batches.',low<=high?'Feasible batch sizes run from '+low+' to '+high+' hosts.':'No batch size meets both conditions. Shorten each batch or extend the window.']);
 }
