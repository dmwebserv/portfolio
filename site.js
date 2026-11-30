/* Enhancement only. No tracking, data access, scroll interception or hidden baseline content. */
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let observer;
 function enableMotion(){
  observer?.disconnect();
  document.querySelectorAll('.reveal-ready').forEach(el=>el.classList.remove('reveal-ready','is-visible'));
  if(reduce.matches||!('IntersectionObserver' in window))return;
  observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08});
  document.querySelectorAll('[data-reveal],#services .card,#work .work-case,#process .step,.section-head').forEach(el=>{
   // Never hide an anchor destination or anything already in view.
   if(el.getBoundingClientRect().top<innerHeight)return;
   el.classList.add('reveal-ready');observer.observe(el);
  });
 }
 try{enableMotion();reduce.addEventListener?.('change',enableMotion);}catch{document.querySelectorAll('.reveal-ready').forEach(el=>el.classList.remove('reveal-ready'));}
 document.querySelectorAll('[data-service-interest]').forEach(link=>link.addEventListener('click',()=>{
  const select=document.querySelector('#connect [name="service"]');
  const value=link.dataset.serviceInterest==='webapp'?'Business web application':'Website';
  if(select&&Array.from(select.options).some(o=>o.value===value)){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}
 }));
 document.querySelectorAll('.mobile-menu a').forEach(link=>link.addEventListener('click',()=>link.closest('details').removeAttribute('open')));
})();
