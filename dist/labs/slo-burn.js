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
  "m5": [
    "5-minute error %",
    0,
    5,
    0.01
  ],
  "m30": [
    "30-minute error %",
    0,
    5,
    0.01
  ],
  "h1": [
    "1-hour error %",
    0,
    5,
    0.01
  ],
  "h6": [
    "6-hour error %",
    0,
    5,
    0.01
  ]
},incident={
  "m5": 3.1,
  "m30": 2.1,
  "h1": 1.8,
  "h6": 0.42
},recovery={
  "m5": 0.08,
  "m30": 0.32,
  "h1": 1.8,
  "h6": 0.42
};
function evaluate({m5,m30,h1,h6}){
  const fast=m5>1.44&&h1>1.44,slow=m30>.6&&h6>.6,page=fast||slow;
  return result(!page,page?'Page the on-call engineer':'No paired alert firing',
    fast&&slow?'Both burn rules are active.':fast?'Both five-minute and one-hour rates exceed 14.4 times the budget rate.':slow?'Both 30-minute and six-hour rates exceed six times the budget rate.':'At least one rate in each pair is within its threshold. Investigate elevated long-window rates separately.',
    [['5 min burn',fmt(m5*10)+'×'],['1 hour burn',fmt(h1*10)+'×'],['6 hour burn',fmt(h6*10)+'×']],
    [['Fast pair minimum',Math.min(m5,h1)*10,14.4,'×'],['Slow pair minimum',Math.min(m30,h6)*10,6,'×']],
    ['A 99.9% target leaves 0.1% of requests in the error budget.','Divide each error percentage by 0.1 to get its burn rate.','Compare the lower rate in each pair with its threshold. Page if either pair qualifies.']);
 }
