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
  "create": [
    "New resources",
    0,
    80,
    1
  ],
  "update": [
    "In-place updates",
    0,
    80,
    1
  ],
  "replace": [
    "Replacements",
    0,
    25,
    1
  ],
  "remove": [
    "Deletes only",
    0,
    25,
    1
  ],
  "protectedCount": [
    "Protected destroys",
    0,
    25,
    1
  ]
},incident={
  "create": 5,
  "update": 9,
  "replace": 3,
  "remove": 1,
  "protectedCount": 1
},recovery={
  "create": 5,
  "update": 9,
  "replace": 1,
  "remove": 0,
  "protectedCount": 0
};
function evaluate({create,update,replace,remove,protectedCount}){
  const changed=create+update+replace+remove,destroy=remove+replace,add=create+replace;
  if(protectedCount>destroy)return result(false,'Invalid action counts','Protected destroys cannot exceed all destroys.',[['Creates',add],['Updates',update],['Destroys',destroy]],[],['Include a protected replacement once in the protected subset.']);
  const reasons=[];
  if(protectedCount)reasons.push('A protected resource would be destroyed.');
  if(destroy>2)reasons.push('The plan exceeds two destroys.');
  if(changed>25)reasons.push('More than 25 resources would change.');
  const ok=!reasons.length;
  return result(ok,ok?'Eligible for standard review':'Escalate the plan',ok?'Review the full diff before approval.':reasons.join(' '),
    [['Create actions',add],['Update actions',update],['Destroy actions',destroy]],[['Changed resources',changed,25,''],['Destroy actions',destroy,2,'']],
    ['The set has '+changed+' distinct resources and '+(changed+replace)+' operations.','Replacements add '+replace+' destroys and the same number of creates.','Escalate for any protected destroy, over two destroys or over 25 affected resources.']);
 }
