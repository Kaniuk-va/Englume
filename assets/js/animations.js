'use strict';
const pref=window.matchMedia('(prefers-reduced-motion: reduce)');
const drawings=[
 {art:el('board'),key:el('motion'),name:'microcontroller',off:pref.matches},
 {art:el('bench'),key:el('benchMotion'),name:'oscilloscope',off:pref.matches},
 {art:el('phone'),key:el('phoneMotion'),name:'phone',off:pref.matches}
];
const board=drawings[0];
const clamp=v=>Math.max(0,Math.min(1,v));
const opacity=(id,v)=>el(id).setAttribute('opacity',v.toFixed(3));
const pathPulse=(id,amount,phase)=>{
 opacity(id,amount);
 if(amount>0)el(id+'Flow').setAttribute('stroke-dashoffset',(-phase%39).toFixed(2));
};
let phaseMs=4050,frameID=0,previous=null,visibleBoard=true;
function updateBoard(ms){
 const windowAt=(on,off,rise,fall)=>clamp((ms-on)/rise)*clamp((off-ms)/fall);
 const press=windowAt(0,780,125,170);
 const send=windowAt(100,1900,185,355);
 const cpu=windowAt(740,5990,260,460);
 const coreGlow=windowAt(920,2000,200,420);
 const pulse=(ms+120)%6710/1240;
 pathPulse('rail',.56+.17*cpu,ms*.072);
 pathPulse('inNet',.16+.84*send,ms*.14);
 opacity('coreActive',.07+cpu*(.64+.15*Math.sin(ms*.007))+.14*coreGlow);
 opacity('callInput',send);opacity('callCPU',coreGlow);
 let lit=0;
 for(let i=0;i<3;i++){
  const start=1440+740*i;
  const drive=windowAt(start,6080-i*190,230,360);
  const light=windowAt(start+320,6080-i*190,185,355);
  lit=Math.max(lit,light);
  pathPulse('out'+i,drive,(ms-start)*.116);
  pathPulse('return'+i,light*.88,(ms-start-320)*.128);
  opacity('lamp'+i,.055+light*.945);
 }
 opacity('callLED',lit)
}
function runBoard(t){
 frameID=0;
 if(!visibleBoard||board.off||document.hidden||el('home').hidden)return;
 if(previous===null||t-previous>=30){
  if(previous!==null)phaseMs=(phaseMs+Math.min(t-previous,90))%6710;
  previous=t;
  updateBoard(phaseMs)
 }
 frameID=requestAnimationFrame(runBoard)
}
function setMotion(){
 for(const item of drawings){
  const label=(item.off?'Play ':'Pause ')+item.name+' animation';
  item.key.setAttribute('aria-label',label);
  item.key.title=label;
  item.art.classList.toggle('paused',item.off||el('home').hidden||document.hidden);
 }
 if(frameID)cancelAnimationFrame(frameID);
 frameID=0;previous=null;
 if(visibleBoard&&!board.off&&!document.hidden&&!el('home').hidden)frameID=requestAnimationFrame(runBoard);
}
for(const item of drawings)item.key.onclick=()=>{item.off=!item.off;setMotion()};

pref.addEventListener?.('change',e=>{
 for(const item of drawings)item.off=e.matches;
 if(e.matches){phaseMs=4050;updateBoard(phaseMs)}
 setMotion()
});
document.addEventListener('visibilitychange',setMotion);
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(events=>{
  for(const e of events){
   if(e.target===board.art)visibleBoard=e.isIntersecting;
   e.target.classList.toggle('offscreen',!e.isIntersecting);
  }
  setMotion()
 });
 drawings.forEach(item=>observer.observe(item.art))
}
updateBoard(phaseMs);
