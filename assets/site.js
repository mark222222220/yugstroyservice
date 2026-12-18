'use strict';
const $=(s,el=document)=>el.querySelector(s),all=(s,el=document)=>Array.from(el.querySelectorAll(s));
const main=$('main'),map=$('#sitemap'),menu=$('#jobMenu'),burger=$('.burger'),jobsToggle=$('.dropdown button');
const {jobs,pages,company}=conf,reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current,params,observer,steps=[],scene,frame=0;
function closeMenu(){
  menu.hidden=true;
  jobsToggle.setAttribute('aria-expanded','false');
}
function openMap(){
  closeMenu();
  burger.setAttribute('aria-expanded','true');
  map.showModal();
  map.scrollTop=0;
  pickArt($('.mapPhoto'),pages[current][2]);
}
function pickArt(el,name){
  if(el)all('.picture',el).forEach(pic=>pic.classList.toggle('active',!!name&&pic.firstElementChild.classList.contains(name)));
}
map.addEventListener('close',()=>burger.setAttribute('aria-expanded','false'));
burger.onclick=openMap;
$('.exit').onclick=()=>map.close();
jobsToggle.onclick=()=>{
  menu.hidden=!menu.hidden;
  jobsToggle.setAttribute('aria-expanded',String(!menu.hidden));
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!menu.hidden){closeMenu();jobsToggle.focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.dropdown'))closeMenu()});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.dropdown'))closeMenu()});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[data-page]');
 if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   closeMenu();
   map.close();
   if(a.dataset.page===current&&(!portable||a.hash===location.hash||(!location.hash&&current==='index'))){
     e.preventDefault();scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
   }
 }
 const qa=e.target.closest('.qa button');
 if(qa){
   const open=qa.getAttribute('aria-expanded')==='true';
   qa.setAttribute('aria-expanded',String(!open));
   qa.nextElementSibling.inert=open;
 }
 if(e.target.closest('[data-top]'))scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'});
 const c=e.target.closest('[data-copy]');
 if(c)copyText(c);
});
function activateArt(e){
 const a=e.target.closest('a[data-art]');
 if(!a||e.pointerType==='touch')return;
 if(a.closest('.rail'))pickArt($('.backdrop'),a.dataset.art);
 else pickArt($('.mapPhoto'),a.dataset.art);
}
document.addEventListener('pointerover',activateArt);
document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))activateArt(e)});
function scrollPaint(){
 frame=0;
 const y=Math.max(0,scrollY),vh=innerHeight;
 $('header').classList.toggle('scrolled',y>28);
 $('.scrollBar').style.transform='scaleX('+Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-vh))+')';
 if(scene)scene.style.setProperty('--shift',reduce.matches?'0px':Math.min(vh*1.7,y)*.17+'px');
 if(steps.length){
   const active=steps.filter(s=>s.getBoundingClientRect().top<=vh*.50).pop()||steps[0];
   const num=$('.count b');
   if(num.textContent!==active.dataset.no){
    num.textContent=active.dataset.no;
    if(!reduce.matches)num.animate([{transform:'translateY(12px)',opacity:0},{}],{duration:420,easing:'ease-out'});
   }
 }
}
function queueScroll(){if(!frame)frame=requestAnimationFrame(scrollPaint)}
addEventListener('scroll',queueScroll,{passive:true});
addEventListener('resize',queueScroll);
reduce.addEventListener('change',queueScroll);
function mount(first){
 if(portable){
   const [key,search]=location.hash.slice(1).split('?');
   current=Object.hasOwn(pages,key)?key:'index';
   params=new URLSearchParams(search);
   document.body.dataset.page=current;
   document.title=pages[current][1]+' — Югстройсервис';
   if(!first){map.close();closeMenu();main.replaceChildren()}
   main.innerHTML=portable[current];
   if(!first){
     scrollTo(0,0);main.focus({preventScroll:true});
     if(!reduce.matches)main.animate([{opacity:.1,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
   }
   all('a.pdf').forEach(el=>{if(el.getAttribute('href')==='#')el.href=handout});
 }else{current=document.body.dataset.page;params=new URLSearchParams(location.search)}
 all('a[data-page]').forEach(a=>{
  if(a.dataset.page===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  if(a.hasAttribute('data-job'))a.href+='?work='+a.dataset.job;
  if(a.hasAttribute('data-mat'))a.href+='?m='+a.dataset.mat;
 });
 jobsToggle.classList.toggle('active',!!$('a[aria-current]',menu));
 scene=$('.backdrop,.detailHero>.picture');
 steps=all('.step');
 const rail=$('.rail');
 if(rail){
   rail.addEventListener('pointerleave',()=>pickArt(scene,''));
   rail.addEventListener('focusout',()=>pickArt(scene,''));
 }
 if($('#calc'))calculator();
 if($('#request'))request();
 if($('.tabs'))materials();
 observer?.disconnect();
 if('IntersectionObserver' in window){
  main.classList.add('reveal');
  observer=new IntersectionObserver(events=>events.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}
  }),{rootMargin:'0px 0px -3% 0px'});
  all('[data-show]').forEach(el=>observer.observe(el));
 }
 scrollPaint();
}
function materials(){
 const tabs=all('[data-tab]');
 function pick(i){
  if(!['0','1','2'].includes(i))i='0';
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.tab===i)));
  all('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==i);
 }
 pick(params.get('m'));
 tabs.forEach(t=>t.onclick=()=>pick(t.dataset.tab));
}
function decimal(s){
 const tidy=s.trim().replace(',','.');
 return /^\d+(?:\.\d+)?$/.test(tidy)?Number(tidy):NaN;
}
function calculator(){
 const form=$('#calc'),out=$('output',form),btn=$('button',form);
 let result;
 function recalc(){
  const [length,height,width,openings]=all('input',form).map(el=>decimal(el.value));
  const volume=(length*height-openings)*width/1000;
  let issue='';
  if(!(length>0&&height>0&&width>0&&openings>=0))issue='Проверьте размеры и площадь проёмов.';
  else if(openings>=length*height)issue='Площадь проёмов должна быть меньше площади стены.';
  else if(volume<.0005||volume>1e8)issue='Проверьте размеры и единицы измерения.';
  result=Number(volume.toFixed(3)).toString().replace('.',',');
  out.textContent=issue||result+' м³';
  out.classList.toggle('invalid',!!issue);btn.disabled=!!issue;
 }
 form.oninput=recalc;
 form.onsubmit=e=>{
   e.preventDefault();recalc();
   if(!btn.disabled)location.href=(portable?'#estimate':'estimate.html')+'?work=block&v='+encodeURIComponent(result);
 };
 recalc();
}
function request(){
 const form=$('#request'),issue=$('#issue'),boxes=all('input[name=work]',form),prev=$('#prev'),go=all('[data-go]');
 let step=0;
 const get=n=>form.elements.namedItem(n);
 const selected=()=>boxes.filter(c=>c.checked).map(c=>c.value);
 const val=n=>get(n).value.trim();
 const draft=()=>{
   const lines=['Здравствуйте! Прошу рассчитать стоимость работ.',''];
   jobs.filter(j=>selected().includes(j.id)).forEach(j=>{
     lines.push(j.title+(val(j.id)?' — '+val(j.id)+' '+j.unit:''));
   });
   lines.push('');
   for(const [name,label] of [['town','Город или посёлок'],['building','Тип объекта'],['date','Желаемое начало'],['scope','Что посчитать'],['info','Подробности'],['reply','Связь со мной']]){
     if(val(name))lines.push(label+' — '+val(name));
   }
   return lines.join('\n');
 };
 function sync(){
  boxes.forEach(box=>{$('[data-volume="'+box.value+'"]').hidden=!box.checked});
  go.forEach((g,i)=>g.disabled=i>step);
  issue.textContent='';
 }
 boxes.forEach(box=>{box.checked=box.value===params.get('work');box.onchange=sync});
 if(selected().includes('block')&&decimal(params.get('v')||'')>0)get('block').value=params.get('v');
 function move(n,init=false){
   step=n;
   all('[data-part]').forEach((part,i)=>part.hidden=i!==n);
   go.forEach((btn,i)=>{if(i===n)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current')});
   prev.hidden=!n;
   $('button[type=submit] span',form).textContent=n===2?'Открыть почту':'Продолжить';
   if(n===2)get('draft').value=draft();
   sync();
   if(!init){
     const top=$('.enquiry').getBoundingClientRect().top+scrollY-$('header').offsetHeight-24;
     scrollTo({top,behavior:reduce.matches?'instant':'smooth'});
     const legend=$('fieldset:not([hidden]) legend',form);
     legend.tabIndex=-1;legend.focus({preventScroll:true});
   }
 }
 go.forEach((g,i)=>g.onclick=()=>{if(i<step)move(i)});
 prev.onclick=()=>move(step-1);
 form.onsubmit=e=>{
   e.preventDefault();
   if(!selected().length){issue.textContent='Выберите хотя бы один вид работ.';return}
   for(const id of selected()){
     if(val(id)&&!(decimal(val(id))>0)){
       issue.textContent='Укажите число больше нуля или оставьте поле пустым.';
       get(id).focus();return;
     }
   }
   if(step<2)move(step+1);
   else if(!val('draft'))issue.textContent='Введите текст письма.';
   else{
     issue.textContent='Если почта не открылась, скопируйте письмо и отправьте его на '+company.email;
     location.href='mailto:'+company.email+'?subject='+encodeURIComponent('Запрос сметы')+'&body='+encodeURIComponent(val('draft'));
   }
 };
 $('#saveText').onclick=()=>{
  const text='Кому — '+company.email+'\nТема — Запрос сметы\n\n'+val('draft');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.download='Запрос сметы.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 };
 move(0,true);
}
async function copyText(btn){
 const facts=btn.dataset.copy==='facts',src=facts?[...company.details,['Юридический адрес',company.address]].map(p=>p.join(' — ')).join('\n'):$('[name=draft]').value;
 let ok=false;
 try{await navigator.clipboard.writeText(src);ok=true}
 catch{
  const area=document.createElement('textarea');area.value=src;area.readOnly=true;
  area.style='position:fixed;left:0;top:0;opacity:0';document.body.append(area);
  area.focus();area.select();
  try{ok=document.execCommand('copy')}catch{}
  area.remove();btn.focus({preventScroll:true});
 }
 const span=$('span',btn);
 span.setAttribute('aria-live','polite');
 span.textContent=ok?'Скопировано':'Выделите и скопируйте текст';
 if(!ok){
  if(facts){const range=new Range();range.selectNodeContents($('dl'));getSelection().removeAllRanges();getSelection().addRange(range)}
  else $('[name=draft]').select();
 }
 clearTimeout(btn.timer);
 btn.timer=setTimeout(()=>span.textContent=facts?'Скопировать реквизиты':'Скопировать',2200);
}
if(portable)addEventListener('hashchange',()=>mount(false));
mount(true);
if(!portable&&location.protocol==='file:'){
 const local=document.createElement('script');
 local.src='assets/local.js';
 document.body.appendChild(local);
}
