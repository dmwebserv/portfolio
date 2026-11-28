import fs from 'node:fs';import assert from 'node:assert/strict';
const enc=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const src=fs.readFileSync('functions/api/mail.js','utf8')
 .replace('../../hub/cloud/ai-service.js',enc("export const owner=async()=>({url:'https://example.test',headers:{}});export const json=(x,s=200)=>new Response(JSON.stringify(x),{status:s});"))
 .replace("import '../../hub/email-template.js';",'')
 .replace('../../hub/cloud/gmail-service.js',enc("export const sendGmail=()=>{throw Error('must not send')};export const prepareGmail=()=>{throw Error('must not prepare')};export const recordQueuedError=()=>{};"));
const{onRequest}=await import(enc(src));let reads=0;
globalThis.fetch=async()=>{reads++;return new Response(JSON.stringify([{projects:[{id:'website',service:'website',email:'x@example.test',outreachDraft:'Unsafe supplier send'}]}]),{status:200});};
const request=new Request('https://studio.example/api/mail',{method:'POST',headers:{Origin:'https://studio.example','Content-Type':'application/json'},body:JSON.stringify({project:'website',approved:true})});
const response=await onRequest({request,env:{GMAIL_ENABLED:'true'}});assert.equal(response.status,403);assert.equal(reads,1);assert((await response.json()).error.includes('supplier first contact'));console.log('PASS: server refuses service records at supplier sender before preflight, queue or provider use.');
