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
  "free": [
    "Free space · GiB",
    1,
    32,
    0.5
  ],
  "image": [
    "Unpacked image · GiB",
    1,
    16,
    0.5
  ],
  "shared": [
    "Layers already present · %",
    0,
    100,
    5
  ],
  "scratch": [
    "Temporary space · GiB",
    0,
    8,
    0.5
  ]
},incident={
  "free": 6,
  "image": 8,
  "shared": 40,
  "scratch": 1
},recovery={
  "free": 9,
  "image": 8,
  "shared": 40,
  "scratch": 1
};
function evaluate({free,image,shared,scratch}){
  const extra=image*(100-shared)/100,peak=extra+scratch,need=peak+2,ok=free>=need;
  return result(ok,ok?'Room for the new image':'Storage reserve at risk',
    ok?'Check the storage path and the filesystem quota for the user that runs the service.':'Find another '+fmt(need-free)+' GiB before starting the pull.',
    [['New layers',fmt(extra)+' GiB'],['Peak use',fmt(peak)+' GiB'],['Required free',fmt(need)+' GiB']],
    [['Space needed vs free',need,free,' GiB'],['New vs full image',extra,image,' GiB']],
    ['Only '+(100-shared)+'% of the unpacked image needs new storage.','Add '+fmt(scratch)+' GiB for temporary files and leave a further 2 GiB free.','Keep the previous image until the updated service passes its checks.']);
 }
