/* Read-only operational triage. Uses existing authorised records; no fetch or new storage. */
(()=>{
 const closed=new Set(['Not interested','Do not contact','No response']);
 const delivery=new Set(['Deposit paid','Building','Awaiting approval','Balance due']);
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function dateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
 function queue(records,today=dateKey()){
  return records.filter(p=>!closed.has(p.stage)&&p.stage!=='Live').map(p=>{
   const due=/^\d{4}-\d{2}-\d{2}$/.test(p.due||'')?p.due:'';
   const overdue=Boolean(due&&due<today),isDelivery=delivery.has(p.stage);
   let reason=overdue?'Overdue':due===today?'Due today':isDelivery?'Delivery commitment':!p.next?'Needs a next action':'Next action';
   let action=p.next?.trim();
   if(!action)action=({'Awaiting approval':'Check the agreed approval request and outstanding feedback.','Balance due':'Verify cleared funds in the payment account before launch.','Deposit paid':'Confirm scope and cleared deposit, then schedule the build.','Building':'Check the next agreed delivery milestone.','Quote sent':'Review the quote and agreed reply date; do not send an automatic follow-up.'})[p.stage]||'Open this project and set one concrete next action.';
   return {id:p.id,name:p.name,stage:p.stage,due,action,reason,rank:overdue?0:due===today?1:isDelivery?2:!p.next?3:4};
  }).sort((a,b)=>a.rank-b.rank||(a.due||'9999').localeCompare(b.due||'9999')||a.name.localeCompare(b.name));
 }
 function render(records){
  const list=queue(records),commitments=records.filter(p=>delivery.has(p.stage)).length;
  return `<section class="panel operations-today"><div class="panel-head"><h2>Do next</h2><button class="quiet" data-go="tasks">All next actions ↗</button></div><p>One useful action at a time. Due dates and stages are your records, not independently verified facts.</p>${commitments>1?'<div class="notice">Multiple delivery commitments recorded. Check your evening capacity before accepting more work.</div>':''}${list.slice(0,5).map(p=>`<div class="task"><div><strong>${escape(p.reason)}</strong><small>${escape(p.stage)}${p.due?' · '+escape(p.due):''}</small></div><button class="company" data-open="${escape(p.id)}"><span><strong>${escape(p.name)}</strong><small>${escape(p.action)}</small></span></button></div>`).join('')||'<div class="empty">No open work. Add a genuine enquiry or review your approved acquisition channel—no sample prospects have been restored.</div>'}<p><small>Opening or viewing an action never completes it, sends email or confirms payment.</small></p></section>`;
 }
 const hub='https://app.notion.com/p/DM-Web-Services-Start-Here-426af069d4bf81b09c72e9a66d600f83';
 function business(){return `<section class="panel operations-business"><div class="panel-head"><h2>Business brain & delivery</h2></div><p>Notion holds goals, decisions, priorities and blockers. Studio holds the working project records; GitHub holds implementation evidence.</p><div class="tools"><a class="secondary" href="${hub}" target="_blank" rel="noopener noreferrer">Open company brain ↗</a><a class="secondary" href="../operations/services/delivery-pack.md" target="_blank" rel="noopener noreferrer">Website & web-app delivery pack ↗</a></div><p>No duplicate task entry is required here. GitHub status sync currently covers portfolio only; Studio records are not automatically mirrored to Notion.</p><details><summary>Care integration: current boundary</summary><p>Ops jobs still run separately. Studio has no live Care feed yet. Do not infer uptime, report delivery, paid care or revenue from project stage. Public-output containment and a private owner-authenticated data route must be verified before connecting reports.</p></details><details><summary>Supplier workflow remains available</summary><p>Existing project packages and outreach tools below are still supplier-specific (£295 / £695), not a general website quote engine. Use the service delivery pack for individually scoped website/web-app work. Do not enter private client documents into public templates.</p></details></section>`;}
 window.StudioOperations={queue,render,business};
})();
