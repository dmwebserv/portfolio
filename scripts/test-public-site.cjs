// Real Chromium against local build + mocked owner APIs only. No customer/network side effects.
const os=require('node:os'),zlib=require('node:zlib'),{execFileSync}=require('node:child_process');
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{const root=path.resolve('.'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+decodeURIComponent(req.url.split('?')[0]));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,libs;
try{const binary=require('@sparticuz/chromium');libs=fs.mkdtempSync(path.join(os.tmpdir(),'dm-studio-browser-'));const archive=path.join(path.dirname(require.resolve('@sparticuz/chromium')),'../../bin/al2023.tar.br');const tar=path.join(libs,'libs.tar');fs.writeFileSync(tar,zlib.brotliDecompressSync(fs.readFileSync(archive)));execFileSync('tar',['-xf',tar,'-C',libs]);browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||await binary.executablePath(),args:binary.args,env:{...process.env,LD_LIBRARY_PATH:path.join(libs,'lib')+':'+(process.env.LD_LIBRARY_PATH||'')}});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
const base='http://127.0.0.1:'+server.address().port;
for(const width of [1440,1024,768,390,320]){
 await page.setViewportSize({width,height:950});await page.goto(base);await page.locator('#apps').scrollIntoViewIfNeeded();
 await page.locator('.apps-invitation').scrollIntoViewIfNeeded();await page.waitForTimeout(750);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'overflow '+width);
 assert.equal(await page.locator('#apps .app-story').count(),2);
 for(const image of await page.locator('#apps img').all())assert(await image.evaluate(el=>el.complete&&el.naturalWidth>0));
 await page.locator('[data-service-interest="webapp"]').click();assert.equal(await page.locator('[name=service]').inputValue(),'Business web application');
 await page.locator('#packages .price-btn').first().click();assert.equal(await page.locator('[name=service]').inputValue(),'Website');
}
await page.emulateMedia({reducedMotion:'reduce'});await page.goto(base);assert.equal(await page.locator('.reveal-ready').count(),0);assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'auto');
const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setScriptExecutionDisabled',{value:true});await page.goto(base);assert(await page.locator('#apps h2').isVisible());assert.equal(await page.locator('#connect form').getAttribute('action'),'https://formsubmit.co/danny@dmwebservices.co.uk');
assert.deepEqual(errors,[]);console.log('PASS: public app showcase images, 1440/1024/768/390/320 overflow, enquiry service selection, reduced motion and no-JS content. No external requests/submissions.');
}finally{await browser?.close();if(libs)fs.rmSync(libs,{recursive:true,force:true});await new Promise(r=>server.close(r));}})().catch(e=>{console.error('::error::Public site acceptance: '+e.message.replace(/\n/g,' ').slice(0,1800));process.exit(1)});
