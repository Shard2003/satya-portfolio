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
  "agents": [
    "Parallel agents",
    1,
    8,
    1
  ],
  "startup": [
    "Agent setup · sec",
    0,
    300,
    5
  ],
  "runs": [
    "Suite repetitions",
    1,
    6,
    1
  ],
  "factor": [
    "Duration multiplier",
    0.5,
    2,
    0.1
  ]
},incident={
  "agents": 2,
  "startup": 90,
  "runs": 2,
  "factor": 1
},recovery={
  "agents": 5,
  "startup": 60,
  "runs": 2,
  "factor": 1
};
function evaluate({agents,startup,runs,factor}){
    const suites=[305,260,220,180,140,130,110,90,80,60,45,30];
    const jobs=Array.from({length:runs},()=>suites).flat().map(n=>Math.round(n*factor)).sort((a,b)=>b-a);
    const loads=Array(agents).fill(startup);
    for (const job of jobs) loads[loads.indexOf(Math.min(...loads))]+=job;
    const finish=Math.max(...loads),serial=startup+jobs.reduce((a,b)=>a+b,0);
    const pass=finish<=900;
    return result(pass,pass?'Feedback window met':'Build exceeds 15 minutes',
      pass?'Look for an agent count that still meets the window with less idle time.':'Add an executor or reduce setup overhead, then compare the longest lane again.',
      [['Serial time',fmt(serial/60,1)+' min'],['Parallel time',fmt(finish/60,1)+' min'],['Speedup',fmt(serial/finish,2)+'×']],
      loads.map((v,i)=>['Agent '+(i+1),v,900,' sec']),
      ['Order '+jobs.length+' independent suites from longest to shortest.',
       'Give the next suite to the agent that will be free first.',
       'The busiest lane finishes at '+finish+' seconds. Across all lanes, '+(finish*agents-loads.reduce((a,b)=>a+b,0))+' agent-seconds are idle before that point.']);
  }
