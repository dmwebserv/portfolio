// Real Chromium against the local Studio build with a mocked owner adapter only.
// No customer data, no network, no storage writes. Verifies the reply desk end to end.
const os=require('node:os'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
const root=path.resolve('dist/studio'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json','.md':'text/markdown','.json':'application/json'};
const server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,libs;
try{
const binary=require('@sparticuz/chromium');libs=fs.mkdtempSync(path.join(os.tmpdir(),'dm-reply-'));
const archive=path.join(path.dirname(require.resolve('@sparticuz/chromium')),'../../bin/al2023.tar.br');
const tar=path.join(libs,'libs.tar');fs.writeFileSync(tar,zlib.brotliDecompressSync(fs.readFileSync(archive)));execFileSync('tar',['-xf',tar,'-C',libs]);
browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||await binary.executablePath(),args:binary.args,env:{...process.env,LD_LIBRARY_PATH:path.join(libs,'lib')+':'+(process.env.LD_LIBRARY_PATH||'')}});
const ctx=await browser.newContext({viewport:{width:1440,height:1000},permissions:['clipboard-read','clipboard-write']});
const page=await ctx.newPage(),errors=[],external=[];
page.on('pageerror',e=>errors.push(e.message));
await page.route('**/cloud.js',r=>r.fulfill({contentType:'text/javascript',body:`window.StudioCloud={load:async()=>({version:1,projects:[{id:'a',name:'Example',stage:'Research',package:0,next:'Reply'}]}),save:async(v,p)=>({version:(v||0)+1}),api:async()=>({messages:[],connected:false,enabled:false})};`}));
await page.route('**/*',route=>{if(!route.request().url().startsWith('http://127.0.0.1:')){external.push(route.request().url());return route.abort();}return route.fallback();});
await page.goto('http://127.0.0.1:'+server.address().port);
await page.locator('.studio-ready').waitFor();

// nav present and reachable
const nav=page.locator('[data-view=replies]');assert.equal(await nav.count(),1,'reply desk nav missing');
await nav.click();await page.locator('.reply-desk').waitFor();
assert.equal(await page.locator('[data-reply-kind]').count(),4,'expected four reply kinds');
assert((await page.locator('#reply-explain').textContent()).includes('First reply'),'default kind should be first reply');

// the email is carried into the same message as the rules
const sample='Hi, I run a small plumbing firm in Croydon. Our site is from 2012 and I cannot edit it. How much for a new one? Thanks, Dave';
await page.locator('#reply-input').fill(sample);await page.waitForTimeout(200);
let out=await page.locator('#reply-output').inputValue();
assert(out.includes('plumbing firm in Croydon'),'their email was not carried into the prompt');
assert(out.includes('Do NOT quote a price'),'first-reply rule missing');
assert(out.includes('Starter, from \u00a3200'),'package list missing');
assert(out.includes('THEIR EMAIL'),'email section header missing');

// quote carries payment split and early-start, and must not carry the first-reply rule
await page.locator('[data-reply-kind=quote]').click();await page.waitForTimeout(150);
const q=await page.locator('#reply-output').inputValue();
assert(q.includes('50% before I start'),'payment split missing');
assert(q.includes('Please start now'),'early-start sentence missing');
assert(!q.includes('Do NOT quote a price'),'first-reply rule leaked into the quote prompt');
assert(q.includes(sample),'their email lost when switching kind');

// other kinds
await page.locator('[data-reply-kind=chase]').click();await page.waitForTimeout(120);
assert((await page.locator('#reply-output').inputValue()).includes('One follow-up only'));
await page.locator('[data-reply-kind=decline]').click();await page.waitForTimeout(120);
assert((await page.locator('#reply-output').inputValue()).includes('Do not offer a discount'));

// copy to clipboard
await page.locator('[data-reply-kind=first]').click();await page.waitForTimeout(120);
await page.locator('#reply-copy-full').click();await page.waitForTimeout(300);
const clip=await page.evaluate(()=>navigator.clipboard.readText());
assert(clip.length>600,'clipboard too short');
assert(clip.includes('plumbing firm in Croydon'),'clipboard missing their email');

// prompt-only copy excludes the customer text
await page.locator('#reply-copy-prompt').click();await page.waitForTimeout(300);
const only=await page.evaluate(()=>navigator.clipboard.readText());
assert(!only.includes('plumbing firm in Croydon'),'prompt-only copy leaked the customer email');

// clear resets
await page.locator('#reply-clear').click();await page.waitForTimeout(150);
assert.equal(await page.locator('#reply-input').inputValue(),'');
assert((await page.locator('#reply-output').inputValue()).includes('[paste their email here]'));

// layouts
for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:900});await page.waitForTimeout(200);
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow at '+width);}

// nothing saved or sent
assert.equal(await page.evaluate(()=>Object.keys(localStorage).length),0,'reply desk must not store anything');
assert.deepEqual(external,[],'unexpected external request: '+external.join(','));
const fatal=errors.filter(e=>!/supabase|Failed to load resource|401|403|Not signed/i.test(e));
assert.deepEqual(fatal,[],'page errors: '+fatal.join(' | '));
console.log('PASS: reply desk renders four prompts, carries the customer email, copies correctly, stores and sends nothing, 1440/768/390/320.');
}finally{await browser?.close();if(libs)fs.rmSync(libs,{recursive:true,force:true});await new Promise(r=>server.close(r));}
})().catch(e=>{console.error('::error::Reply desk: '+e.message.replace(/\n/g,' ').slice(0,900));process.exit(1);});
