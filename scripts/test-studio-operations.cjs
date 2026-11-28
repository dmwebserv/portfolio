// Offline only: no accounts, submits, mail or payment requests.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const w=new JSDOM(fs.readFileSync('hub/index.html','utf8'),{url:'https://studio.example/',runScripts:'outside-only'}).window;
w.structuredClone=structuredClone;w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false};
let requests=0;w.fetch=()=>{requests++;throw Error('Unexpected network request')};
w.eval(fs.readFileSync('hub/operations.js','utf8'));
const records=[{id:'future',name:'Future',stage:'Research',next:'Read',due:'2099-01-01'}, {id:'late',name:'<script>bad</script>',stage:'Research',next:'<img src=x onerror=alert(1)>',due:'2020-01-01'}, {id:'today',name:'Today',stage:'Quote sent',next:'Check',due:'2026-11-12'}, {id:'build',name:'Build',stage:'Building',next:''}, {id:'missing',name:'Missing',stage:'Research',next:''}, ...['Do not contact','Not interested','No response','Live'].map(stage=>({id:stage,name:stage,stage,next:'Never show'}))];
const before=JSON.stringify(records),queue=w.StudioOperations.queue(records,'2026-11-12');
assert.deepEqual(Array.from(queue,p=>p.id),['late','today','build','missing','future']);
assert(queue[2].action.includes('milestone'));assert.equal(JSON.stringify(records),before);
w.document.querySelector('#content').innerHTML=w.StudioOperations.render(records);assert.equal(w.document.querySelectorAll('#content script,#content img').length,0);
assert(w.StudioOperations.render([]).includes('No open work'));assert(!w.StudioOperations.render([]).includes('shibiao'));
// Real app renders and delegates existing project opens without creating new state.
w.localStorage.setItem('dm-studio-v1',JSON.stringify([{id:'p',name:'Sample',stage:'Building',package:295,next:'Confirm scope',due:''}]));
w.eval(fs.readFileSync('hub/app.js','utf8'));
assert(w.document.querySelector('.operations-today'));w.document.querySelector('.operations-today [data-open="p"]').click();assert(w.document.querySelector('#detail').open);
w.document.querySelector('[data-view="library"]').click();assert(w.document.querySelector('a[href*="operations/services/delivery-pack.md"]'));assert(w.document.querySelector('a[href*="app.notion.com"]'));
assert(w.document.querySelector('#content').textContent.includes('read-only Care connection'));
assert.equal(requests,0);w.close();console.log('PASS: priority triage, missing actions, terminal exclusions, escaping, immutable records, no restored seeds, app project open/business links, no network requests.');
