// Studio-to-Sellbird seam test: does hub/app.js actually accept a bridged import?
//
// Builds a Sellbird-shaped CSV in a temp dir, runs scripts/sellbird-to-studio.py
// on it, then drives Studio's real import handler and validate() in jsdom and
// checks the records render. No network, no Sellbird install, no real data.
//
//     node scripts/test-sellbird-import.cjs     (needs: npm install --no-save jsdom)
'use strict';
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-import-'));

// Sellbird's real export columns (sellbird/export.py CSV_COLUMNS), CRLF line
// endings, and reserved .test domains so no real business is ever in the test.
const COLUMNS = ['email', 'first_name', 'last_name', 'company_name', 'title', 'website',
  'linkedin_url', 'industry', 'personalization', 'email_status', 'score', 'seniority',
  'source', 'status', 'created_at'];
const ROWS = [
  ['jo@acme-roofing.test', 'Jo', 'Bloggs', 'Acme Roofing Ltd', 'Owner',
    'https://acme-roofing.test/contact', 'https://www.linkedin.com/in/example',
    'roofing contractor', 'No online quote form.', 'verified', '78', 'owner',
    'dataforseo', 'new', '2026-11-24T08:00:00'],
  ['sam@bright-electrical.test', 'Sam', 'Reid', 'Bright Electrical', 'Director',
    'https://bright-electrical.test/contact', '', 'electrical contractor',
    'No service areas listed.', 'verified', '66', 'owner', 'dataforseo', 'new',
    '2026-11-24T08:00:00'],
  ['no@declined-decorating.test', 'No', 'Thanks', 'Declined Decorating', 'Owner',
    'https://declined-decorating.test/', '', 'painting and decorating', '', 'verified',
    '61', 'owner', 'dataforseo', 'opted_out', '2026-11-24T08:00:00'],
];

const csvPath = path.join(tmp, 'prospects.csv');
const quote = v => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
fs.writeFileSync(csvPath, [
  COLUMNS.join(','),
  ...ROWS.map(r => r.map(quote).join(',')),
].join('\r\n') + '\r\n');

const jsonPath = path.join(tmp, 'studio-import.json');
execFileSync('python3', [
  path.join(root, 'scripts/sellbird-to-studio.py'),
  csvPath, '--out', jsonPath, '--date', '2026-11-24',
], {stdio: 'pipe'});

const bridged = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
assert.equal(bridged.length, 2, 'the opted-out row must not reach Studio');

// --- Studio's own code, in a DOM -------------------------------------------
const dom = new JSDOM(fs.readFileSync(path.join(root, 'hub/index.html'), 'utf8'), {
  url: 'https://dmwebservices.co.uk/hub/',
  runScripts: 'outside-only',
  pretendToBeVisual: true,
});
const {window} = dom;
const {document} = window;

window.structuredClone = window.structuredClone || (o => JSON.parse(JSON.stringify(o)));
// jsdom supplies crypto in current versions; only shim if it is genuinely absent.
if (!window.crypto || !window.crypto.randomUUID) {
  Object.defineProperty(window, 'crypto', {
    value: require('node:crypto').webcrypto, configurable: true,
  });
}
window.HUB_CONFIG = {server: false, demo: false};
window.matchMedia = window.matchMedia || (() => ({
  matches: false, addEventListener() {}, removeEventListener() {},
}));
// No network: this test must never reach a server, a mailbox or an API.
window.fetch = async () => { throw new Error('network disabled in this check'); };
// jsdom does not implement confirm() and its stub returns undefined, which
// would silently cancel the import. Accept it like a user clicking OK.
window.confirm = () => true;

window.eval(fs.readFileSync(path.join(root, 'hub/config.js'), 'utf8'));
window.eval(fs.readFileSync(path.join(root, 'hub/app.js'), 'utf8'));

const input = document.querySelector('#import-file');
assert(input, 'Studio import control must exist');
assert.equal(JSON.parse(window.localStorage.getItem('dm-studio-v1') || '[]').length, 0);

// Same path the Import button takes: a FileList, then a change event.
const file = new window.File([JSON.stringify(bridged)], 'studio-import.json',
  {type: 'application/json'});
Object.defineProperty(input, 'files', {value: [file], configurable: true});
input.dispatchEvent(new window.Event('change', {bubbles: true}));

setTimeout(() => {
  const stored = JSON.parse(window.localStorage.getItem('dm-studio-v1') || '[]');
  assert.equal(stored.length, bridged.length, 'every record must survive validate()');

  const acme = stored.find(p => p.domain === 'acme-roofing.test');
  assert(acme, 'imported record must keep its domain');
  assert.equal(acme.stage, 'Research', 'a Sellbird import must not arrive pre-advanced');
  assert.equal(acme.package, 695);
  assert.deepEqual(Object.values(acme.checks), [false, false, false, false, false],
    'no review check may arrive pre-ticked');
  assert.equal(acme.outreachDraft, '', 'no Sellbird wording may arrive as approved copy');
  assert.match(acme.notes, /unverified/i, 'Sellbird wording must be marked unverified');
  assert(acme.resources.some(r => r.label === 'Company website'),
    'homepage resource must be present');

  assert(!stored.some(p => /declined/i.test(p.name)),
    'an opted-out company must never appear in Studio');

  // Prove the records actually display, not merely parse.
  const html = document.querySelector('#content').innerHTML;
  assert(html.includes('Acme Roofing Ltd'), 'imported company must render');
  assert(!html.includes('Declined Decorating'), 'opted-out company must not render');

  console.log(`PASS: Sellbird CSV -> bridge -> Studio validate() -> rendered UI (${stored.length} records)`);
  console.log('PASS: stage Research, all review checks false, Sellbird wording only in notes');
  console.log('PASS: opted-out prospect excluded end to end');
  fs.rmSync(tmp, {recursive: true, force: true});
}, 300);
