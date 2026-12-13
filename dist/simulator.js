'use strict';
const sliders=all('.control input[type=range]'),incidentButton=select('#incident'),recoveryButton=select('#recovery');
const messageBox=select('#input-error');
let values={...incident},lastResult;
function drawModel(){
 const output=run(values);lastResult=output;
 for(const btn of [incidentButton,recoveryButton]){
  const sample=btn===incidentButton?incident:recovery;
  btn.setAttribute('aria-pressed',String(Object.keys(values).every(k=>values[k]===sample[k])));
 }
 const t=select('#diagnosis');
 t.className=output.ok?'ok':'hold';
 t.innerHTML='<h2>'+output.headline+'</h2><p>'+output.summary+'</p>';
 select('#metrics').innerHTML=output.metrics.map(([k,v])=>'<div><span>'+k+'</span><strong>'+v+'</strong></div>').join('');
 select('#charts').innerHTML=output.bars.map(([title,now,total,unit])=>{
   const max=Math.max(now,total);
   return '<div class="bar"><div><span>'+title+'</span><span>'+fmt(now,3)+unit+' / '+fmt(total,3)+unit+'</span></div>'+
   '<div class="bar-bg"><div class="fill" style="width:'+now*100/max+'%"></div><i style="left:calc('+total*100/max+'% - 2px)"></i></div></div>';
 }).join('');
 select('#reasoning').innerHTML=output.reasoning.map(t=>'<li>'+t+'</li>').join('');
}
function paintSlider(s){
 const pc=(s.valueAsNumber-Number(s.min))/(Number(s.max)-Number(s.min))*100;
 s.style.setProperty('--position',pc+'%');
}
function validate(){
 const invalid=sliders.find(s=>!select('#value-'+s.dataset.name).validity.valid);
 messageBox.hidden=!invalid;
 select('#save-report').disabled=!!invalid;
 if(invalid){
  const [label,min,max,step]=controls[invalid.dataset.name];
  messageBox.textContent=label+' must be '+min+' to '+max+' in steps of '+step+'. Results show the last valid inputs.';
  return;
 }
 values=Object.fromEntries(sliders.map(s=>[s.dataset.name,s.valueAsNumber]));
 drawModel();
}
for(const slider of sliders){
 const key=slider.dataset.name,number=select('#value-'+key);
 slider.oninput=()=>{number.value=slider.value;paintSlider(slider);validate()};
 number.oninput=()=>{if(number.validity.valid){slider.value=number.value;paintSlider(slider)}validate()};
}
function setModel(preset){
 for(const slider of sliders){
  const key=slider.dataset.name,number=select('#value-'+key);
  slider.value=number.value=preset[key];
  paintSlider(slider);
 }
 validate();
}
incidentButton.onclick=select('#reset-model').onclick=()=>setModel(incident);
recoveryButton.onclick=()=>setModel(recovery);
select('#save-report').onclick=()=>{
 const name=location.pathname.split('/').filter(Boolean).pop().replace(/\.html$/,'');
 const data={simulation:name,inputs:values,output:lastResult};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=name+'-result.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
};
setModel(incident);
