'use strict';
function themeLabel(){
  const label=document.documentElement.dataset.theme==='dark'?'Switch to light theme':'Switch to dark theme';
  el('theme').setAttribute('aria-label',label);el('theme').title=label;
}
el('theme').onclick=()=>{
  const r=document.documentElement;
  r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('englume.theme',r.dataset.theme)}catch{}
  themeLabel()
}
function draw(){
 let [route,slug]=location.hash.slice(1).split('/');
 if(!Object.prototype.hasOwnProperty.call(pages,route))route='home';
 for(const key of Object.keys(pages))el(key).hidden=key!==route;
 document.querySelectorAll('[data-nav]').forEach(a=>{
  if(a.dataset.nav===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 });
 el('foot').hidden=route==='account';
 const cards=document.querySelectorAll('.course-card');
 let chosen=null;
 cards.forEach(card=>{const active=route==='tracks'&&card.id==='course-'+slug;card.classList.toggle('selected',active);if(active)chosen=card});
 if(route==='challenges')paintTasks();
 document.title='Englume · '+pages[route];
 setMotion();window.scrollTo(0,0);
 if(chosen&&window.matchMedia("(max-width:680px)").matches)chosen.scrollIntoView({block:"center"});
}
window.addEventListener('hashchange',draw);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();draw()}});
themeLabel();draw();
