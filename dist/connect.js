'use strict';
const field=select('#draft'),message=select('#copy-status'),topics=all('[data-topic]');
const drafts={role:field.value,training:'Hi Satya, I’m planning a hands-on DevOps workshop for our group. Could we discuss the audience, topics and available dates?',project:'Hi Satya, I tried one of your DevOps labs and would like to discuss a project idea. Would you be open to a conversation?'};
let chosen='role';
const pick=topic=>{
 drafts[chosen]=field.value;
 chosen=Object.hasOwn(drafts,topic)?topic:'role';
 field.value=drafts[chosen];
 message.textContent='';
 for(const t of topics)t.setAttribute('aria-pressed',String(t.dataset.topic===chosen));
};
for(const t of topics)t.onclick=()=>pick(t.dataset.topic);
field.oninput=()=>{message.textContent=''};
select('#copy').onclick=async()=>{
 if(!field.value.trim()){message.textContent='Enter a message to copy.';field.focus();return}
 try{
   await navigator.clipboard.writeText(field.value);
   message.textContent='Copied. Paste it into your LinkedIn message.';
 }catch{
   field.focus();field.select();
   let copied=false;
   try{copied=document.execCommand('copy')}catch{}
   message.textContent=copied?'Copied. Paste it into LinkedIn.':'Text selected. Use your device’s Copy command.';
 }
};
pick(new URLSearchParams(location.search).get('topic'));
