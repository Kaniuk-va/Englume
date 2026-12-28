'use strict';
const ico=(d)=>'<svg class="line" aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
const markIcon=ico('M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17L6 21Z');
const checkIcon=ico('M5 12l5 5 9-10');
const arrowIcon=ico('M5 12h14M13 6l6 6-6 6');

const key='englume.library.v3';
let done=new Set(),saved=new Set();
try{
 const data=JSON.parse(localStorage.getItem(key));
 if(data){done=new Set(data.done);saved=new Set(data.saved)}
 else if(JSON.parse(localStorage.getItem('englume.precision.switch1'))?.win)done.add(1)
}catch{}
function persist(){
 try{localStorage.setItem(key,JSON.stringify({done:[...done],saved:[...saved]}))}
 catch{el('localNote').textContent='Progress is available for this session only.'}
}
let category=0,sortDir=0;
function toggleEntry(set,id){if(set.has(id))set.delete(id);else set.add(id);persist()}
function resetFilters(){
 category=0;sortDir=0;
 for(let id of ['q','level','kind','progressFilter'])el(id).value='';
}
function filterProblems(){
 const q=el('q').value.toLowerCase().trim(),l=el('level').value,t=el('kind').value,progress=el('progressFilter').value;
 let list=problems.filter(v=>(!category||v.group===category)&&(!l||levels[v.level]===l)&&(!t||v.type===t)&&(!progress||(progress==='saved'?saved.has(v.id):done.has(v.id)===(progress==='solved')))&&[v.id,v.name,v.type,v.tag,groups[v.group],levels[v.level]].join(' ').toLowerCase().includes(q));
 if(sortDir)list.sort((a,b)=>(a.level-b.level)*sortDir||a.id-b.id);
 return list
}
function paintTasks(){
 const list=filterProblems(),n=done.size;
 el('showSaved').setAttribute('aria-pressed',String(el('progressFilter').value==='saved'));
 el('topics').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(category===i)));
 el('diffSort').textContent='Difficulty '+(sortDir===1?'↑':sortDir===-1?'↓':'↕');
 el('matches').textContent=list.length+(list.length===1?' challenge':' challenges');
 el('solvedCount').textContent=n;
 el('savedCount').textContent=saved.size;
 el('meter').style.setProperty('--pct',100*n/problems.length+'%');
 el('progressBars').innerHTML=levels.map((name,i)=>{
  const group=problems.filter(p=>p.level===i),d=group.filter(p=>done.has(p.id)).length;
  return '<div class="l'+i+'"><div class="bar-text"><b>'+name+'</b><span>'+d+' / '+group.length+'</span></div><div class="rail"><i style="width:'+100*d/group.length+'%"></i></div></div>'
 }).join('');
 el('taskRows').innerHTML=list.map(v=>{
 const yes=done.has(v.id),kept=saved.has(v.id);
 return '<div class="task-line"><button type="button" class="done-dot" aria-label="Solved, '+v.name+'" aria-pressed="'+yes+'" data-done="'+v.id+'" title="'+(yes?'Mark unsolved':'Mark solved')+'">'+checkIcon+'</button><div class="task-name"><span>'+v.id+'.</span> '+v.name+'<small>'+groups[v.group]+' · '+v.type+'</small></div><div class="subject">'+groups[v.group]+'</div><div class="job">'+v.type+'</div><div class="level l'+v.level+'">'+levels[v.level]+'</div><button type="button" class="keep" data-keep="'+v.id+'" title="'+(kept?'Remove bookmark':'Bookmark')+'" aria-label="Bookmark, '+v.name+'" aria-pressed="'+kept+'">'+markIcon+'</button></div>'
 }).join('');
 el('emptyTasks').hidden=list.length!==0;
}
el('topics').innerHTML=groups.map((k,i)=>'<button type="button">'+ico(['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M8 5l-6 7 6 7M16 5l6 7-6 7M14 3l-4 18','M2 12h4l3-8 6 16 3-8h4','M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3M19 9h3m-3 6h3'][i])+k+'</button>').join('');
el('topics').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{category=i;paintTasks()});
el('q').oninput=paintTasks;
for(let id of ['kind','level','progressFilter'])el(id).onchange=paintTasks;
el('diffSort').onclick=()=>{sortDir=sortDir===0?1:sortDir===1?-1:0;paintTasks()};
el('clear').onclick=el('clearEmpty').onclick=()=>{resetFilters();paintTasks()};
el('showSaved').onclick=()=>{const s=el('progressFilter');s.value=s.value==='saved'?'':'saved';paintTasks()};
el('taskRows').onclick=event=>{
 const b=event.target.closest('button');if(!b)return;
 const mode=b.dataset.done?'done':'keep',id=+b.dataset[mode];
 toggleEntry(mode==='done'?done:saved,id);paintTasks();
 const next=el('taskRows').querySelector('[data-'+mode+'="'+id+'"]');
 (next||el('clear')).focus({preventScroll:true})
};
