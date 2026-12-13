'use strict';
const search=select('#search'),cards=all('.work-card'),categories=all('.filter');
const noun=document.querySelector('.guide-grid')?'tool':'project';
const terms=t=>t.toLowerCase().replace(/ci\/cd|cicd/g,'delivery').replace(/k8s/g,'kubernetes').replace(/\s+/g,' ').trim();
const indexed=cards.map(c=>terms(c.dataset.tools+' '+c.textContent+' '+c.dataset.group+' '+c.dataset.kind));
let group='all';
function refresh(sync=true){
 const q=terms(search.value);
 let count=0;
 cards.forEach((card,i)=>{
   const inGroup=group==='all'||(group==='new'&&card.dataset.new==='1')||[card.dataset.group,card.dataset.kind].includes(group);
   const found=inGroup&&q.split(' ').every(v=>indexed[i].includes(v));
   card.hidden=!found;
   if(found)count++;
 });
 for(const b of categories)b.setAttribute('aria-pressed',String(b.dataset.value===group));
 select('#count').textContent=count+' '+noun+(count===1?'':'s');
 select('.empty').hidden=count>0;
 if(sync){
  const url=new URL(location.href);
  if(search.value)url.searchParams.set('q',search.value);else url.searchParams.delete('q');
  if(group!=='all')url.searchParams.set('group',group);else url.searchParams.delete('group');
  history.replaceState(null,'',url);
 }
}
function restore(){
 const q=new URLSearchParams(location.search);
 group=categories.some(c=>c.dataset.value===q.get('group'))?q.get('group'):'all';
 search.value=q.get('q')||'';
 refresh(false);
}
for(const b of categories)b.onclick=()=>{group=b.dataset.value;refresh()};
search.oninput=()=>refresh();
select('#reset-search').onclick=()=>{group='all';search.value='';refresh();search.focus()};
window.addEventListener('pageshow',restore);
restore();
