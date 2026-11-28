// All accounts/network responses mocked. No actual Ops snapshot or token used.
import fs from 'node:fs';import assert from 'node:assert/strict';
const enc=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=fs.readFileSync('functions/api/care.js','utf8').replace('../../hub/cloud/ai-service.js',enc(fs.readFileSync('hub/cloud/ai-service.js','utf8')));
const{onRequest,summaries}=await import(enc(src));
const now=Date.parse('2026-11-12T12:00:00Z');
const rows=[{id:'sample',name:'Sample',url:'https://example.com/private?secret=omit',checked_at:'2026-11-12T10:00:00Z',status:'ok',http_status:200,errors:['PRIVATE'],form_check:{action:'PRIVATE'},token:'PRIVATE'}, {id:'old',checked_at:'2020-01-01',status:'evil'}, {id:'future',checked_at:'2099-01-01'}];
const projected=summaries(rows,now);assert.equal(projected[0].freshness,'recent');assert.equal(projected[0].site,'https://example.com');assert.equal(projected[0].billing,'unknown');assert.equal(projected[1].freshness,'stale');assert.equal(projected[1].status,'unknown');assert.equal(projected[2].freshness,'unknown');assert(!JSON.stringify(projected).includes('PRIVATE'));assert.throws(()=>summaries({}));assert.throws(()=>summaries([{id:'bad/id'}]));
const env={SUPABASE_URL:'https://sample.supabase.co',SUPABASE_PUBLISHABLE_KEY:'fake',CARE_ENABLED:'true',CARE_GITHUB_REPO:'dmwebserv/dm-ops',CARE_GITHUB_TOKEN:'fake'};
const req=(auth=true,method='GET')=>new Request('https://studio.example/api/care',{method,headers:auth?{Authorization:'Bearer fake'}:{}});
let calls=[];function mock(replies){calls=[];globalThis.fetch=async(url,opts={})=>{calls.push({url,opts});assert(replies.length,'unexpected fetch');const [status,value]=replies.shift();return new Response(JSON.stringify(value),{status});};}
mock([]);assert.equal((await onRequest({request:req(false),env})).status,401);assert.equal(calls.length,0);
mock([]);assert.equal((await onRequest({request:req(true,'POST'),env})).status,405);
mock([[200,{id:'other'}],[200,[]]]);assert.equal((await onRequest({request:req(),env})).status,403);assert.equal(calls.length,2);
const auth=()=>[[200,{id:'owner'}],[200,[{user_id:'owner'}]]];
mock(auth());const disabled=await onRequest({request:req(),env:{...env,CARE_ENABLED:'false'}});assert.equal((await disabled.json()).connected,false);assert.equal(calls.length,2);
mock(auth());assert.equal((await onRequest({request:req(),env:{...env,CARE_GITHUB_REPO:'evil/repo'}})).status,503);assert.equal(calls.length,2);
mock([...auth(),[200,{encoding:'base64',size:500,content:Buffer.from(JSON.stringify(rows)).toString('base64')}]]);const result=await onRequest({request:req(),env});assert.equal(result.status,200);assert.equal(calls.length,3);assert(calls[2].url.startsWith('https://api.github.com/repos/dmwebserv/dm-ops/contents/logs/latest.json'));assert(!(await result.text()).includes('PRIVATE'));
mock([...auth(),[404,{secret:'PRIVATE'}]]);const fail=await onRequest({request:req(),env});assert.equal(fail.status,503);assert(!(await fail.text()).includes('PRIVATE'));
console.log('PASS: Care owner/auth/method/config gates, fixed upstream, projection, stale/future/unknown states, no raw errors/paths/secrets/billing inference. Mocked only.');
