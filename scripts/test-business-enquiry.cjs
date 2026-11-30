// Source-level DOM regression only: no real submission, payment or external request.
const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const d=new JSDOM(fs.readFileSync('index.html','utf8')).window.document;
const form=d.querySelector('#connect form');assert(form);assert.equal(form.method,'post');assert.equal(form.action,'https://formsubmit.co/danny@dmwebservices.co.uk');
for(const name of ['name','email','message','service','current_setup','budget','timing']){const field=form.querySelector(`[name="${name}"]`);assert(field,name);assert(d.querySelector(`label[for="${field.id}"]`),`label: ${name}`);}
for(const name of ['budget','timing','current_setup'])assert(!form.querySelector(`[name="${name}"]`).required);
assert(form.querySelector('[name="email"]').required);assert(form.querySelector('[name="_honey"]'));assert(!form.querySelector('input[type=tel]'));
assert.equal(form.querySelector('[name="_next"]').value,'https://dmwebservices.co.uk/thanks.html');
assert(form.textContent.includes('No call')||d.querySelector('.connect-box').textContent.includes('No call'));
assert(form.querySelector('a[href="mailto:danny@dmwebservices.co.uk"]'));
assert(d.querySelector('#services').textContent.includes('Practical web applications'));
assert(d.querySelector('#services').textContent.includes('No compulsory maintenance'));
assert(!d.querySelector('#packages').textContent.includes('Priority support'));
assert.equal(d.querySelectorAll('#packages a[href="#connect"][data-service-interest="website"]').length,3);
assert.equal(d.querySelectorAll('#packages a[href^="https://buy.stripe.com/"]').length,0);
assert.equal(d.querySelectorAll('#apps .app-story').length,2);
assert(d.querySelector('#apps').textContent.includes('Personal projects'));
for(const image of d.querySelectorAll('#apps img'))assert(fs.existsSync(image.getAttribute('src')));
const t=new JSDOM(fs.readFileSync('thanks.html','utf8')).window.document;
assert(t.body.textContent.includes('not an order confirmation or proof of inbox delivery'));
assert(t.querySelector('a[href="mailto:danny@dmwebservices.co.uk"]'));
assert(!form.outerHTML.includes('info@dmwebservices.co.uk'));
for(const el of d.querySelectorAll('script[type="application/ld+json"]')){const data=JSON.parse(el.textContent);if(data.email)assert.equal(data.email,'danny@dmwebservices.co.uk');}
console.log('PASS: email-first labelled intake, optional qualification, provider/fallback preserved, bounded offers, no delivery guarantees. No requests sent.');
