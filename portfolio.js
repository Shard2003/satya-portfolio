"use strict";
const select = (s, within=document) => within.querySelector(s);
const all = (s, within=document) => [...within.querySelectorAll(s)];
const nav = select('#navigation');
const menu = select('.menu');
const links = all('a', nav);
select('#year').textContent = new Date().getFullYear();

function showMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open',open);
}
menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
menu.addEventListener('keydown', e => {
  if (e.key==='Tab' && !e.shiftKey && nav.classList.contains('open')) {
    e.preventDefault();
    links[0].focus();
  }
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.mast')) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key==='Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
matchMedia('(max-width:900px)').addEventListener('change', () => showMenu(false));

for (const button of all('.copy-code')) {
  let timer;
  button.addEventListener('click',async()=>{
    const box=button.closest('.sample-box');
    const code=select('code',box), status=select('.copy-feedback',box);
    const caption=select('span',button);
    let copied=false;
    try { await navigator.clipboard.writeText(code.textContent); copied=true; }
    catch {
      const selection=window.getSelection();
      const range=document.createRange();
      range.selectNodeContents(code);
      selection.removeAllRanges();
      selection.addRange(range);
      try{copied=document.execCommand('copy')}catch{}
      if(copied)selection.removeAllRanges();
    }
    caption.textContent=copied?'Copied':'Selected';
    status.textContent=copied?'Example copied':'Text selected. Use your device’s copy command.';
    clearTimeout(timer);
    timer=setTimeout(()=>{caption.textContent='Copy';status.textContent=''},2600);
  });
}
const sectionLinks=all('.focus-nav a');
if(sectionLinks.length){
 let queued=false;
 function markActive(){
   queued=false;
   const active=sectionLinks.filter(a=>document.getElementById(a.dataset.area).getBoundingClientRect().top<=window.innerHeight*.42).pop()||sectionLinks[0];
   for(const a of sectionLinks){
     if(active===a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   }
 }
 function scheduleActive(){if(!queued){requestAnimationFrame(markActive);queued=true}}
 window.addEventListener('scroll',scheduleActive,{passive:true});
 window.addEventListener('resize',scheduleActive);
 window.addEventListener('pageshow',scheduleActive);
 markActive();
}
