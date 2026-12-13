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
  "targets": [
    "Scrape targets",
    1,
    100,
    1
  ],
  "routes": [
    "Distinct path values",
    10,
    2000,
    10
  ],
  "states": [
    "Status values",
    1,
    10,
    1
  ],
  "interval": [
    "Scrape interval · seconds",
    5,
    120,
    5
  ]
},incident={
  "targets": 25,
  "routes": 1000,
  "states": 4,
  "interval": 15
},recovery={
  "targets": 25,
  "routes": 40,
  "states": 4,
  "interval": 15
};
function evaluate({targets,routes,states,interval}){
  const series=targets*routes*states,samples=series/interval,ok=series<=50000&&samples<=2000;
  return result(ok,ok?'Both budgets are met':'Metric budget exceeded',
    ok?'Confirm the grouped routes still show which endpoint is failing.':series>50000?'Replace individual paths with stable route templates.':'Reduce the number of series or review the scrape interval.',
    [['Active series',fmt(series)],['Samples/s',fmt(samples,1)],['Per target',fmt(routes*states)]],
    [['Series vs budget',series,50000,''],['Ingest vs budget',samples,2000,'/s']],
    ['One time series is created for each distinct label set.','Multiply target count by path count and status count to get '+fmt(series)+' series.','Longer scrape intervals lower samples per second. The number of distinct series stays the same.']);
 }
