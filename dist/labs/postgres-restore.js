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
    "Base backup · GiB",
    10,
    1000,
    10
  ],
  "speed": [
    "Restore rate · MiB/s",
    10,
    500,
    10
  ],
  "wal": [
    "WAL archive · GiB",
    0,
    200,
    5
  ],
  "replay": [
    "Replay rate · MiB/s",
    5,
    200,
    5
  ]
},incident={
  "base": 240,
  "speed": 80,
  "wal": 30,
  "replay": 30
},recovery={
  "base": 240,
  "speed": 160,
  "wal": 30,
  "replay": 30
};
function evaluate({base,speed,wal,replay}){
  const copy=base*1024/speed/60,apply=wal*1024/replay/60,total=copy+apply+10,ok=total<=60+1e-9;
  return result(ok,ok?'The rehearsal fits one hour':'Restore misses the deadline',
    ok?'Verify the recovery point and run a read-only application test before reopening traffic.':(copy>=apply?'Base restore':'WAL replay')+' takes the longer share. Recover '+fmt(total-60,1)+' minutes to meet the goal.',
    [['Base copy',fmt(copy,1)+' min'],['Log replay',fmt(apply,1)+' min'],['Total',fmt(total,1)+' min']],
    [['Total vs deadline',total,60,' min'],['Base copy vs work window',copy,50,' min'],['Log replay vs work window',apply,50,' min']],
    ['Convert GiB to MiB by multiplying by 1,024. Divide by throughput to get seconds.','Copy the base backup first. Then replay the logs to the chosen recovery point.','Add the ten-minute validation allowance before comparing with 60 minutes.']);
 }
