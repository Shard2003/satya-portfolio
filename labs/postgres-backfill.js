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
  "millions": [
    "Rows · millions",
    1,
    100,
    1
  ],
  "batch": [
    "Rows per batch",
    500,
    20000,
    500
  ],
  "interval": [
    "Seconds per batch",
    0.1,
    3,
    0.1
  ],
  "replay": [
    "Replica replay · MiB/s",
    5,
    80,
    1
  ]
},incident={
  "millions": 12,
  "batch": 10000,
  "interval": 0.5,
  "replay": 14
},recovery={
  "millions": 12,
  "batch": 5000,
  "interval": 0.5,
  "replay": 14
};
function evaluate({millions,batch,interval,replay}){
    const rows=millions*1000000, cycles=Math.ceil(rows/batch);
    const seconds=cycles*interval, excess=Math.max(0,rows/1024+(4-replay)*seconds);
    const pass=excess<=1024 && seconds<=1800;
    return result(pass,pass?'Backfill fits both limits':'Revise the batch rate',
      pass?'The fixture stays within the time and replica bounds. Validate row counts before a cutover.':excess>1024?'WAL production outruns replica replay. Reduce the batch size or add a longer interval.':'Backfill is too slow. Increase throughput while checking replica pressure.',
      [['Batches',cycles],['Duration',fmt(seconds/60,1)+' min'],['Queued WAL',fmt(excess/1024,2)+' GiB']],
      [['Backfill time',seconds/60,30,' min'],['WAL backlog',excess/1024,1,' GiB']],
      ['Round the row count up to '+cycles+' batches.',
       'The backfill generates '+fmt(rows/(1024*seconds))+' MiB/s on average, alongside 4 MiB/s of application writes.',
       'Subtract replay capacity, then accumulate positive excess over the run.']);
  }
