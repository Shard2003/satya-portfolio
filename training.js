'use strict';
const tracks=all('.track-link');
function showTrack(key){
 const current=tracks.find(n=>n.dataset.track===key)||tracks[0];
 for(const a of tracks){
   if(a===current)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
   document.getElementById(a.getAttribute('aria-controls')).hidden=a!==current;
 }
}
for(const a of tracks){
 a.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(a.href!==location.href)history.pushState(null,'',a.href);
  showTrack(a.dataset.track);
  if(matchMedia('(max-width: 740px)').matches)select('.lessons').scrollIntoView({block:'start'});
 };
}
for(const q of all('.practice')){
 const options=all('.choice',q),feedback=select('.feedback',q);
 for(const option of options)option.onclick=()=>{
   for(const n of options){
    n.classList.toggle('good',n.dataset.right==='1');
    n.classList.toggle('bad',n===option&&n.dataset.right!=='1');
    n.setAttribute('aria-pressed',String(n===option));
   }
   const right=option.dataset.right==='1';
   select('strong',feedback).textContent=right?'Correct.':'Check the highlighted answer.';
   feedback.hidden=false;
   feedback.classList.toggle('retry',!right);
 };
}
const loadTrack=()=>showTrack(new URLSearchParams(location.search).get('track'));
window.addEventListener('popstate',loadTrack);
loadTrack();
