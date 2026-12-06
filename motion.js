(() => {
 'use strict';
 // Every element remains readable when JavaScript is unavailable.
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const root = document.documentElement;
 const progress = document.createElement('div');
 progress.className='reading-progress'; progress.setAttribute('aria-hidden','true'); document.body.append(progress);
 const toggle=document.createElement('button');toggle.className='motion-toggle';toggle.type='button';toggle.textContent='動態：開';toggle.setAttribute('aria-pressed','true');document.body.append(toggle);
 let paused=reduce.matches;
 const sections=[document.querySelector('.hero'),...document.querySelectorAll('main section[id]')].filter(Boolean);
 const dots=document.createElement('nav');dots.className='section-dots';dots.setAttribute('aria-label','段落快速導覽');
 sections.forEach((section,i)=>{const a=document.createElement('a');const label=i===0?'首頁':section.querySelector('h2')?.textContent.trim()||section.id;a.href=i===0?'#main':'#'+section.id;a.setAttribute('aria-label',label);a.title=label;a.append(document.createElement('span'));dots.append(a);});document.body.append(dots);
 const targets=[...document.querySelectorAll('.hero-copy > *, .portrait, .section-head, .recommendation-intro, .recommendation-card, .case, .lab, .about > div, .timeline li, .signal-grid article, .contact > *, .proof-strip > div')];
 const animations=new Set();
 function stopMotion(){animations.forEach(a=>a.cancel());animations.clear();document.querySelectorAll('[data-tilt]').forEach(el=>el.style.removeProperty('transform'));}
 function sync(){root.classList.toggle('motion-paused',paused);toggle.textContent=paused?'動態：關':'動態：開';toggle.setAttribute('aria-pressed',String(!paused));if(paused)stopMotion();}
 toggle.addEventListener('click',()=>{paused=!paused;sync();});reduce.addEventListener('change',e=>{paused=e.matches;sync();});sync();
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(!entry.isIntersecting)return;observer.unobserve(entry.target);if(paused||!entry.target.animate)return;const siblings=[...entry.target.parentElement.children];const delay=Math.min(siblings.indexOf(entry.target)*65,240);const a=entry.target.animate([{opacity:0,transform:'translateY(32px)',filter:'blur(3px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],{duration:800,delay,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});animations.add(a);a.onfinish=()=>animations.delete(a);});},{threshold:0.08});targets.forEach(el=>observer.observe(el));}
 let scheduled=false;
 function update(){scheduled=false;const height=root.scrollHeight-innerHeight;progress.style.transform='scaleX('+(height>0?Math.min(1,Math.max(0,scrollY/height)):0)+')';let active=0;sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<innerHeight*.45)active=i;});[...dots.children].forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
 addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);update();
 if(matchMedia('(hover: hover) and (pointer: fine)').matches){document.querySelectorAll('.portrait,.case-art').forEach(el=>{el.dataset.tilt='true';let pending=0;el.addEventListener('pointermove',e=>{if(paused)return;const rect=el.getBoundingClientRect();const x=(e.clientX-rect.left)/rect.width-.5;const y=(e.clientY-rect.top)/rect.height-.5;cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{el.style.transform=`perspective(1000px) rotateX(${-y*5}deg) rotateY(${x*5}deg) translateY(-4px)`;});});el.addEventListener('pointerleave',()=>{cancelAnimationFrame(pending);el.style.removeProperty('transform');});});}
 document.querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{if(!el.open||paused)return;const body=el.querySelector('.case-body');if(body?.animate){const a=body.animate([{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});animations.add(a);a.onfinish=()=>animations.delete(a);}}));
})();
