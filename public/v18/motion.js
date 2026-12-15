
(()=>{'use strict';
 const root=document.documentElement, reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const track=document.createElement('div');track.className='ala-scroll-track';track.setAttribute('aria-hidden','true');
 const fill=document.createElement('div');fill.className='ala-scroll-fill';track.append(fill);document.body.append(track);
 let observer=null, frame=0;
 function scrollState(){const y=window.scrollY||0, max=Math.max(1,root.scrollHeight-window.innerHeight);fill.style.transform='scaleX('+Math.min(1,Math.max(0,y/max))+')';document.querySelector('.header')?.classList.toggle('ala-scrolled',y>16);frame=0}
 function onScroll(){if(!frame)frame=requestAnimationFrame(scrollState)}
 window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll,{passive:true});
 function enhancePage(){
  if(observer)observer.disconnect();
  root.classList.toggle('ala-motion',!reduced.matches);
  const active=document.querySelector('main .page.active');if(!active)return;
  active.querySelectorAll('.ala-enter,.ala-reveal,.ala-visible').forEach(e=>{e.classList.remove('ala-enter','ala-reveal','ala-visible');e.style.removeProperty('--ala-delay')});
  if(reduced.matches||!('IntersectionObserver' in window)){onScroll();return}
  const hero=active.querySelector('.ala-hero-grid,.course-hero-inner,.hero-grid');
  if(hero)Array.from(hero.children).forEach((e,i)=>{e.classList.add('ala-enter');e.style.setProperty('--ala-delay',Math.min(i*100,200)+'ms')});
  const groups=Array.from(active.children).filter(e=>!e.classList.contains('ala-hero')&&!e.classList.contains('course-hero')&&!e.classList.contains('hero'));
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('ala-visible');observer.unobserve(entry.target)}}),{threshold:0,rootMargin:'0px 0px -20px 0px'});
  groups.forEach(section=>{
   // Animate headings and individual cards rather than hiding an entire long section.
   const items=Array.from(section.querySelectorAll('.heading,.ala-card,.course-card,.q9-card,.v15-card,.ref-option,.card.plan,.step')).filter((e,_,all)=>!all.some(p=>p!==e&&p.contains(e)));
   const targets=items.length?items:[section];
   targets.forEach((e,i)=>{if(e.getBoundingClientRect().top<window.innerHeight-20)return;e.classList.add('ala-reveal');e.style.setProperty('--ala-delay',Math.min(i%4*65,195)+'ms');observer.observe(e)})
  });
  onScroll();
 }
 window.addEventListener('hashchange',()=>requestAnimationFrame(enhancePage));
 reduced.addEventListener?.('change',enhancePage);
 document.addEventListener('change',e=>{const plan=e.target.closest('.plan');if(!plan||reduced.matches)return;const price=plan.querySelector('.price');if(price){price.classList.remove('ala-price-changed');void price.offsetWidth;price.classList.add('ala-price-changed')}});
 document.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>d.classList.toggle('ala-detail-motion',d.open&&!reduced.matches)));
 enhancePage();
})();
