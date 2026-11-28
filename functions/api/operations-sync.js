import {owner,json} from '../../hub/cloud/ai-service.js';
const BLOCK='426af069-d4bf-81db-81ea-e4238e905166';
export function aggregate(projects,version,stamp){
 if(!Array.isArray(projects)||projects.length>1000)throw Error('Invalid workspace');
 const services={website:0,webapp:0,care:0,supplier:0},milestones={scopeAccepted:0,depositVerified:0,previewApproved:0,balanceVerified:0,handoverDone:0};
 let cash=0,refunds=0,costs=0,hours=0,withNext=0,withSource=0;
 const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=10000000?x:0;
 for(const p of projects){const service=['website','webapp','care'].includes(p.service)?p.service:'supplier';services[service]++;if(typeof p.next==='string'&&p.next.trim())withNext++;
  if(service!=='supplier'){const b=p.business||{};if(typeof b.source==='string'&&b.source.trim())withSource++;cash+=number(b.cash);refunds+=number(b.refunds);costs+=number(b.costs);hours+=number(b.hours);for(const k of Object.keys(milestones))if(b[k]===true)milestones[k]++;}
 }
 return `AUTOMATIC STUDIO SUMMARY | checked ${stamp}\nWorkspace version ${Number.isInteger(version)?version:'unknown'}. ${projects.length} records, ${withNext} with a next action.\nServices: ${JSON.stringify(services)}. Service records with a recorded source: ${withSource}.\nManual evidence milestones (service records only): ${JSON.stringify(milestones)}.\nManual cumulative cash £${cash.toFixed(2)}, refunds £${refunds.toFixed(2)}, direct costs/fees £${costs.toFixed(2)}, owner hours ${hours.toFixed(2)}. Net recorded cash after refunds/costs £${(cash-refunds-costs).toFixed(2)} — NOT profit, MRR, tax filing or independently verified payment.\nNo customer names, contacts, scope, notes, correspondence or credentials exported. Counts do not prove service delivery. Source: owner-authorised Studio workspace; task decisions remain in Notion. Updates occur after successful cloud saves while enabled, not on direct database edits or a background Studio scheduler.`;
}
export async function onRequest({request,env}){
 try{
  if(!['GET','POST'].includes(request.method))return json({error:'Method not allowed'},405);
  if(request.method==='POST'&&request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Same origin required'},403);
  const identity=await owner(request,env);
  const enabled=env.NOTION_OPERATIONS_ENABLED==='true'&&Boolean(env.NOTION_SYNC_TOKEN);
  if(request.method==='GET'||!enabled)return json({enabled,synced:false,message:enabled?'Configured; saves can update the private aggregate.':'Studio aggregate sync not configured. GitHub sync is separate.'});
  const r=await fetch(identity.url+'/rest/v1/studio_workspaces?select=version,projects',{headers:identity.headers,signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('Workspace unavailable');const rows=await r.json();if(rows.length!==1)throw Error('Expected own workspace');
  const text=aggregate(rows[0].projects,rows[0].version,new Date().toISOString());
  const url='https://api.notion.com/v1/blocks/'+BLOCK;
  const headers={Authorization:'Bearer '+env.NOTION_SYNC_TOKEN,'Notion-Version':'2025-09-03','Content-Type':'application/json'};
  const call=async(method='GET',body)=>{const res=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('Notion unavailable');return res.json();};
  const read=b=>(b.paragraph?.rich_text||[]).map(t=>t.plain_text??t.text?.content??'').join('');
  const old=await call();if(old.type!=='paragraph'||old.archived||!read(old).startsWith('AUTOMATIC STUDIO SUMMARY'))throw Error('Target not machine-owned');
  await call('PATCH',{paragraph:{rich_text:[{type:'text',text:{content:text}}]}});
  if(read(await call())!==text)throw Error('Readback mismatch');
  return json({enabled:true,synced:true,message:'Studio aggregate updated in Notion and read back.'});
 }catch(e){return json({error:e.status?e.message:'Studio aggregate sync pending. Check runtime configuration and Guide page access; workspace saving is separate.'},e.status||503);}
}
