import {owner,json} from '../../hub/cloud/ai-service.js';

// Project only the latest observation. No raw errors, contact data, keys or reports leave this endpoint.
export function summaries(rows,now=Date.now()){
 if(!Array.isArray(rows)||rows.length>500)throw Error('Invalid Care snapshot');
 const text=(x,n)=>typeof x==='string'?x.slice(0,n):'';
 return rows.map(row=>{
  const id=text(row.id,160);if(!id||!/^[\w.-]+$/.test(id))throw Error('Invalid site ID');
  const checked=text(row.checked_at,60),time=Date.parse(checked),age=now-time;
  const freshness=!Number.isFinite(time)||age< -300000?'unknown':age>36*3600000?'stale':'recent';
  const status=['ok','warning','error','down','up','healthy','degraded','critical'].includes(row.status)?row.status:'unknown';
  let site='';try{const u=new URL(row.url);if(u.protocol==='https:'&&!u.username&&!u.password)site=u.origin;}catch{}
  return {siteId:id,name:text(row.name,160),site,checkedAt:Number.isFinite(time)?new Date(time).toISOString():null,freshness,status,
   httpStatus:Number.isInteger(row.http_status)&&row.http_status>=100&&row.http_status<=599?row.http_status:null,
   reportReview:'not imported',billing:'unknown'};
 });
}
export async function onRequest({request,env}){
 try{
  if(request.method!=='GET')return json({error:'Method not allowed'},405);
  await owner(request,env); // existing session + owner allowlist, before even disclosing configuration
  if(env.CARE_ENABLED!=='true')return json({connected:false,sites:[],message:'Care feed not enabled. Existing Ops jobs are unchanged.'});
  // Fixed source path and explicitly restricted repository; never fetch a browser-supplied URL.
  if(env.CARE_GITHUB_REPO!=='dmwebserv/dm-ops'||!env.CARE_GITHUB_TOKEN)return json({error:'Care source requires the approved server-side repository/token configuration.'},503);
  const response=await fetch('https://api.github.com/repos/dmwebserv/dm-ops/contents/logs/latest.json?ref=main',{
   headers:{Authorization:'Bearer '+env.CARE_GITHUB_TOKEN,Accept:'application/vnd.github+json','User-Agent':'DM-Studio-Care'},signal:AbortSignal.timeout(12000)});
  if(!response.ok)return json({error:'Care source unavailable. Check repository access; no old snapshot is being reported as current.'},503);
  const raw=await response.text();if(raw.length>1500000)throw Error('Care source too large');
  const file=JSON.parse(raw);if(file.encoding!=='base64'||typeof file.content!=='string'||file.size>500000)throw Error('Invalid Care file');
  const bytes=Uint8Array.from(atob(file.content.replace(/\s/g,'')),c=>c.charCodeAt(0));
  const sites=summaries(JSON.parse(new TextDecoder().decode(bytes)));
  return json({connected:true,sites,source:'Ops latest site checks',fetchedAt:new Date().toISOString(),limitations:'Sampled observations only. No report sending, paid-care status, revenue, continuous uptime or submission delivery verified.'});
 }catch(e){return json({error:e.status?e.message:'Care snapshot could not be validated. No actions or reports were sent.'},e.status||503);}
}
