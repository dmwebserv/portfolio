/* Owner-authenticated, read-only Care. No report sends, retry loops or public raw data. */
(()=>{
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 window.StudioCare={async mount(target,{projects=[]}={}){
  target.innerHTML='<p role="status">Checking the private Care connection…</p>';
  if(!window.HUB_CONFIG?.cloud||!window.StudioCloud){target.textContent='Live Care requires the owner-authenticated cloud workspace. No sample monitoring data is loaded.';return;}
  try{const data=await window.StudioCloud.api('/api/care');if(!target.isConnected)return;
   if(!data.connected){target.textContent=data.message||'Care is not connected. Existing Ops jobs are unchanged.';return;}
   target.innerHTML=`<p>Latest sampled observations · fetched ${esc(data.fetchedAt)}. Recent is not continuous uptime.</p><div class="care-sites">${data.sites.map(s=>{const project=projects.find(p=>p.id===s.siteId);return `<section class="panel operations-business"><h3>${esc(s.name||s.siteId)}</h3><p>${esc(s.site)} · ${esc(s.status)} · <strong>${esc(s.freshness)}</strong></p><p>Checked: ${esc(s.checkedAt||'unknown')} · HTTP ${esc(s.httpStatus??'unknown')}</p><p>Report review: ${esc(s.reportReview)} · paid care: ${esc(s.billing)}</p>${project?`<button class="secondary" data-care-open="${esc(project.id)}">Open matched project</button>`:'<p>No exact project ID match. No duplicate record created.</p>'}</section>`;}).join('')||'<p>No site observations returned. This is not an all-clear.</p>'}</div><p>${esc(data.limitations)}</p>`;
   target.querySelectorAll('[data-care-open]').forEach(b=>b.onclick=()=>window.StudioCare.open?.(b.dataset.careOpen));
  }catch{if(target.isConnected)target.textContent='Care is unavailable. No cached success is shown. Check the connection setup; existing Ops jobs are unchanged.';}
 }};
})();
