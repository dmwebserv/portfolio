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
// Proof section: real, labelled work with no invented results.
// Exactly one work/proof section. A second section repeating the same three
// projects was merged in error and removed; guard against it coming back.
const workSections=[...d.querySelectorAll('section')].filter(s=>/three sites, built and handed over/i.test(s.textContent));
assert.equal(workSections.length,1,'the three projects must appear once, not in a duplicated proof section');
assert(!d.querySelector('#proof'),'the duplicate #proof section must not return');
const proof=d.querySelector('#work');assert(proof,'work section missing');
assert.equal(proof.querySelectorAll('.work-case').length,3,'expected three work cases');
const shownProjects=new Set([...proof.querySelectorAll('h3')].map(h=>h.textContent.trim()));
for(const card of proof.querySelectorAll('.work-case')){
  assert(card.querySelector('h3'),'work case missing heading');
  assert(card.querySelector('img'),'work case missing screenshot');
  assert(fs.existsSync(card.querySelector('img').getAttribute('src')),'work image not found on disk');
  // LWP and KCM are live and must link out; HWJ is historical and links to its screenshot instead.
  assert(card.querySelector('a[href]'),'work case missing a link');
}
const proofText=proof.textContent;
assert(/complimentary family project/i.test(proofText),'family work must stay labelled');
assert(/historical/i.test(proofText),'historical work must stay labelled');
assert.equal(proof.querySelectorAll('.work-case a[href^="https://"]').length,2,'the two live projects must link to their live sites');
assert(/none (of these )?were paid commissions/i.test(proofText),'must not imply paid clients');
assert(!/\d+%\s*(more|increase|uplift|growth)/i.test(proofText),'must not claim results figures');
assert(d.querySelector('.hero-relief'),'hero relief paragraph missing');
assert(d.querySelector('.hero-relief').textContent.includes("don't have to"),'relief copy missing');
assert.equal(d.querySelectorAll('a[href="#proof"]').length,0,'no nav link may point at the removed proof section');
assert.equal(d.querySelectorAll('a[href="#work"]').length,2,'work should be in desktop and mobile nav');
// Self-hosted type must be present and referenced; no page may fall back to the old Inter stack.
for(const file of ['assets/fonts.css','assets/fonts/archivo-latin-wght-normal.woff2','assets/fonts/source-sans-3-latin-wght-normal.woff2','assets/fonts/source-sans-3-latin-wght-italic.woff2'])assert(fs.existsSync(file),`missing font asset: ${file}`);
assert(d.querySelector('link[href="assets/fonts.css"]'),'homepage must load the self-hosted font stylesheet');
assert(!d.documentElement.outerHTML.includes('Inter, ui-sans-serif'),'homepage still uses the old Inter stack');
// The apps section must argue cost against subscription apps, without inventing a saving figure.
const appsText=d.querySelector('#apps').textContent;
assert(/no\s+compulsory\s+subscription/i.test(appsText),'apps section must state no compulsory subscription');
assert(/per month|a month/i.test(appsText),'apps section must reference monthly app pricing');
assert(d.querySelector('.app-savings'),'apps cost comparison missing');
assert(!/save \d|saving of £\d/i.test(appsText),'must not invent a savings figure');
// No "first customer" framing anywhere customers can read.
for(const file of ['index.html','thanks.html','terms.html','privacy-policy.html','refunds.html','order-received.html','404.html','uk-export.html']){
  const txt=new JSDOM(fs.readFileSync(file,'utf8')).window.document.body.textContent;
  assert(!/first (paid )?(customer|client)/i.test(txt),`first-customer framing in ${file}`);
}
for(const image of d.querySelectorAll('#apps img'))assert(fs.existsSync(image.getAttribute('src')));
const t=new JSDOM(fs.readFileSync('thanks.html','utf8')).window.document;
assert(t.body.textContent.includes('not an order confirmation or proof of inbox delivery'));
assert(t.querySelector('a[href="mailto:danny@dmwebservices.co.uk"]'));
assert(!form.outerHTML.includes('info@dmwebservices.co.uk'));
for(const el of d.querySelectorAll('script[type="application/ld+json"]')){const data=JSON.parse(el.textContent);if(data.email)assert.equal(data.email,'danny@dmwebservices.co.uk');}
// Every public page must route contact, cancellation and data-rights email to the monitored address.
// info@ was superseded in PR24 (homepage/intake only) and lingered on legal pages and uk-export; regression guard.
const publicPages=['index.html','thanks.html','terms.html','privacy-policy.html','refunds.html','order-received.html','uk-export.html','uk-export-terms.html','404.html'];
const addressPattern=/[a-z0-9._%+-]+@dmwebservices\.co\.uk/gi;
for(const file of publicPages){
  assert(fs.existsSync(file),`missing public page: ${file}`);
  const html=fs.readFileSync(file,'utf8');
  assert(!html.includes('info@dmwebservices.co.uk'),`stale info@ address in ${file}`);
  for(const address of html.match(addressPattern)||[])assert.equal(address.toLowerCase(),'danny@dmwebservices.co.uk',`unexpected contact address in ${file}: ${address}`);
}
// Cancellation and data-rights routes must be actionable mailto links, not plain text.
for(const file of ['refunds.html','privacy-policy.html','terms.html']){
  const doc=new JSDOM(fs.readFileSync(file,'utf8')).window.document;
  assert(doc.querySelector('a[href="mailto:danny@dmwebservices.co.uk"]'),`no actionable contact link in ${file}`);
}
// FormSubmit wiring: a form that posts the wrong thing fails silently, so pin it down.
{
  const formNames=[...form.elements].map(e=>e.name).filter(Boolean);
  // The honeypot silently drops any submission where it has a value, so it must
  // never be reachable by autofill or the keyboard.
  const honey=form.querySelector('[name="_honey"]');
  assert(honey,'honeypot missing');
  assert.equal(honey.getAttribute('tabindex'),'-1','honeypot must not be tabbable');
  assert.equal(honey.getAttribute('autocomplete'),'off','browser autofill must not fill the honeypot');
  assert.equal(honey.getAttribute('aria-hidden'),'true','honeypot must be hidden from assistive tech');
  // Every visible field must carry a name, or FormSubmit leaves it out of the email.
  for(const field of form.querySelectorAll('input,select,textarea')){
    if(field.type==='submit'||field.type==='button')continue;
    assert(field.getAttribute('name'),`field without a name would be dropped from the email: ${field.outerHTML.slice(0,80)}`);
  }
  assert(formNames.includes('name')&&formNames.includes('email')&&formNames.includes('message'),'core fields must be posted');
  // Settings that would swallow real enquiries.
  assert(!form.querySelector('[name="_honey"][value]'),'honeypot must have no value');
  assert(!form.querySelector('[name="_blacklist"]'),'no blacklist: it discards real enquiries silently');
}
// The export form must not CC the inbox it already sends to.
{
  const exportDoc=new JSDOM(fs.readFileSync('uk-export.html','utf8')).window.document;
  const f=exportDoc.querySelector('form[action*="formsubmit"]');
  assert(f,'export form missing');
  assert(!f.querySelector('[name="_cc"]'),'export form CCs its own inbox, doubling every enquiry');
  const honey=f.querySelector('[name="_honey"]');
  assert.equal(honey.getAttribute('autocomplete'),'off','export honeypot must not be autofilled');
}
// The UK export page is still linked and demoed; it must carry the same type and shape rules.
{
  const exportHtml=fs.readFileSync('uk-export.html','utf8');
  assert(exportHtml.includes('assets/fonts.css'),'uk-export must load the self-hosted fonts');
  assert(!exportHtml.includes('border-radius: 999px'),'uk-export still uses pill radii');
  assert(!exportHtml.includes('\u2014'),'uk-export still contains an em dash');
}
// The legacy UK export enquiry form must post to the monitored address.
const ukExport=new JSDOM(fs.readFileSync('uk-export.html','utf8')).window.document;
for(const f of ukExport.querySelectorAll('form[action]')){
  if(f.getAttribute('action').includes('formsubmit.co'))assert.equal(f.getAttribute('action'),'https://formsubmit.co/danny@dmwebservices.co.uk');
}
console.log('PASS: email-first labelled intake, optional qualification, provider/fallback preserved, bounded offers, no delivery guarantees. No requests sent.');
