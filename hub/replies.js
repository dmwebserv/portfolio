/* Reply desk — paste an enquiry, copy a ready prompt or a drafted reply.
   No network, no storage, no API key, no sending. Everything stays on this device. */
(() => {
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // The pricing and boundary rules, kept in one place so the prompt cannot drift from the offer.
  const PACKAGES = [
    'Starter, from £200 one-off: one-page custom design, mobile-first, contact form set up, domain connected (domain renews yearly from about £10, paid by the customer).',
    'Business, from £450 one-off: everything in Starter, multi-section site (services, gallery, reviews), business email on the domain, SEO basics.',
    'Business + Care, from £450 plus £30/month: the Business site plus a separately agreed allowance of ongoing updates.',
    'Web apps: quoted separately after written scope. Never priced from the website list.'
  ];

  const SCOPE_QUESTIONS = [
    'Roughly how many pages? One page is Starter; more than one is Business.',
    'Do they have their words and photos ready, or will the job wait on them?',
    'Does it do anything interactive — booking, payments, logins, a customer area? If yes it is not a standard website job.',
    'When do they need it live? If the answer is urgent, decline now rather than fail later.'
  ];

  const DECLINE = [
    'Same-day work or a daytime/urgent support promise. The work happens in evenings.',
    "Storing other people's sensitive data (health, financial, children) without a proper scoping conversation and a written data agreement.",
    "Rescuing someone else's half-built site at a fixed price. Look at it first, then quote.",
    'Guaranteed search rankings, lead volumes or sales figures.'
  ];

  const EARLY_START = 'If you would like me to start before the 14-day cancellation period ends, please reply confirming: "Please start now; I understand I lose my right to cancel once work begins."';

  const COMMON_RULES = `CONTEXT
I am Danny, one person running DM Web Services. I build small websites and simple browser tools for local businesses, working in the evenings, by email only. No calls required, no emergency support, no unlimited revisions.

RULES FOR YOUR WRITING
- British English. Plain and warm. No "I hope this email finds you well", no sales language, no exclamation marks.
- Do not invent facts about them, me, my availability, my past clients or my timings.
- Never ask for passwords, card details, or other people's personal data.
- Never promise search rankings, lead numbers, sales figures, same-day work or daytime support.
- One clear next step. No attachments, no marketing, no upselling.

WHAT I SELL
${PACKAGES.map(p => '- ' + p).join('\n')}

FOUR THINGS THAT DECIDE THE PRICE (ask only the ones I do not already know)
${SCOPE_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')}

DECLINE OR RESCOPE, POLITELY, IF
${DECLINE.map(d => '- ' + d).join('\n')}`;

  const PROMPTS = {
    first: () => `Help me write my first reply to a website enquiry.

${COMMON_RULES}

HARD RULE FOR THIS REPLY
- Do NOT quote a price, a range, or "from £200". The first reply only gathers scope and shows I read their message.
- Under 180 words unless the enquiry genuinely needs more.

OUTPUT
Give me exactly two things:
1. SUBJECT: one short line.
2. BODY: the reply, ready to paste.
Then one line starting "NOTES:" telling me anything I should check before sending — missing information, a red flag, or a reason to decline.`,

    quote: () => `Help me write a written quote for a website enquiry. This is my second reply.

${COMMON_RULES}

WHAT THE QUOTE MUST CONTAIN
- The agreed deliverables and the agreed number of revision rounds.
- Exclusions, stated plainly, so the scope cannot drift.
- The price for the agreed work.
- Payment: 50% before I start, 50% on approval before launch. On a £200 Starter that is £100 then £100.
- Target timing, expressed realistically around evening work.
- Third-party costs the customer pays directly, such as the domain renewal.
- The cancellation position and, if they want me to start inside 14 days, this exact sentence:
  ${EARLY_START}
- A line saying work is not booked until they confirm the scope and price in writing and the deposit clears.

HARD RULE
- Never state a price lower than the package minimum unless I have told you why.
- If something is genuinely unknown, write [CONFIRM] rather than guessing.

OUTPUT
Give me exactly two things:
1. SUBJECT: one short line.
2. BODY: the quote, ready to paste.
Then one line starting "NOTES:" with anything I must decide before sending.`,

    chase: () => `Help me write one short, polite follow-up. They have not replied to my previous email.

${COMMON_RULES}

HARD RULES FOR THIS REPLY
- One follow-up only. Never a sequence, never automated, never more than one nudge.
- Assume they are busy, not rude. Give them an easy way to say no.
- Under 90 words.
- Do not repeat the whole quote or re-pitch. Just re-open the door and offer to close it.

OUTPUT
Give me exactly two things:
1. SUBJECT: one short line.
2. BODY: the reply, ready to paste.
Then one line starting "NOTES:" with anything I should check.`,

    decline: () => `Help me write a short, warm decline to an enquiry I am not going to take on. It may be out of scope, or I may not be the right person.

${COMMON_RULES}

HARD RULES FOR THIS REPLY
- Do not blame them and do not over-explain.
- Do not offer a discount or a partial version to soften it.
- If there is an honest reason to point them elsewhere, mention it in one clause at most.
- Under 80 words.

OUTPUT
Give me exactly two things:
1. SUBJECT: one short line.
2. BODY: the reply, ready to paste.
Then one line starting "NOTES:" with anything I should check.`
  };

  const EXPLAIN = {
    first: 'First reply to a new enquiry. Gathers scope, never quotes a price.',
    quote: 'The written quote: scope, exclusions, price, 50/50 split, cancellation.',
    chase: 'One polite nudge. Never a sequence.',
    decline: 'A warm no, so nothing goes unanswered.'
  };

  function promptFor(kind) { return PROMPTS[kind] ? PROMPTS[kind]() : PROMPTS.first(); }

  // A full message ready for a fresh chat: rules first, their email underneath.
  function fullMessage(kind, email) {
    const body = (email || '').trim();
    return `${promptFor(kind)}\n\n---\n\nTHEIR EMAIL (sent to me, paste as received):\n${body || '[paste their email here]'}`;
  }

  function render() {
    const tabs = Object.keys(PROMPTS).map((k, i) =>
      `<button type="button" class="secondary reply-tab${i === 0 ? ' active' : ''}" data-reply-kind="${k}" aria-pressed="${i === 0}">${esc(k === 'chase' ? 'Follow-up' : k === 'decline' ? 'Decline' : k === 'quote' ? 'Quote' : 'First reply')}</button>`
    ).join('');

    return `<section class="panel reply-desk">
      <div class="reply-head">
        <p>Paste what arrived, choose what you are writing, then copy one message into a chat.</p>
      </div>

      <div class="reply-step">
        <span class="reply-step-n">1</span>
        <div class="reply-step-body">
          <div class="reply-tabs" role="group" aria-label="What are you writing?">${tabs}</div>
          <p class="reply-explain" id="reply-explain">${esc(EXPLAIN.first)}</p>
        </div>
      </div>

      <div class="reply-step">
        <span class="reply-step-n">2</span>
        <div class="reply-step-body">
          <label for="reply-input">Their email <span class="reply-hint">optional — paste it and the prompt travels with it</span></label>
          <textarea id="reply-input" rows="5" maxlength="20000" placeholder="Paste the customer's email exactly as it arrived. Leave blank if you only want the prompt on its own."></textarea>
        </div>
      </div>

      <div class="reply-step">
        <span class="reply-step-n">3</span>
        <div class="reply-step-body">
          <div class="tools reply-actions">
            <button class="primary" type="button" id="reply-copy-full">Copy prompt + their email</button>
            <button class="secondary" type="button" id="reply-copy-prompt">Copy prompt only</button>
            <button class="reply-clear" type="button" id="reply-clear">Clear</button>
          </div>
        </div>
      </div>

      <div class="reply-step reply-step-output">
        <span class="reply-step-n">4</span>
        <div class="reply-step-body">
          <label for="reply-output">Preview <span class="reply-hint">exactly what gets copied</span></label>
          <textarea id="reply-output" readonly aria-label="Prompt preview"></textarea>
        </div>
      </div>

      <div class="reply-more">
        <p><strong>Running ads?</strong> The first Google test — keywords, headlines, descriptions, negative keywords and settings — is written out in <code>operations/ads/google-ads-first-test.md</code>.</p>
      </div>

      <div class="notice reply-warn">
        <p><strong>Read it before you send it.</strong> The draft comes back from the chat, not from here. You are the one signing the email.</p>
        <p>Do not paste a customer's email anywhere you would not want it stored. No passwords, card details or other people's personal data.</p>
      </div>
    </section>`;
  }

  function mount() {
    const input = document.getElementById('reply-input');
    const output = document.getElementById('reply-output');
    if (!input || !output) return;
    let kind = 'first';

    const refresh = () => { output.value = fullMessage(kind, input.value); };
    const setKind = k => {
      kind = PROMPTS[k] ? k : 'first';
      document.querySelectorAll('[data-reply-kind]').forEach(b => {
        const on = b.dataset.replyKind === kind;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      const ex = document.getElementById('reply-explain');
      if (ex) ex.textContent = EXPLAIN[kind] || '';
      refresh();
    };

    document.querySelectorAll('[data-reply-kind]').forEach(b => {
      b.onclick = () => setKind(b.dataset.replyKind);
    });

    input.oninput = refresh;

    const copy = async (text, ok) => {
      try {
        await navigator.clipboard.writeText(text);
        return ok;
      } catch {
        output.focus();
        output.select();
        return 'Select and copy the preview manually.';
      }
    };

    const full = document.getElementById('reply-copy-full');
    if (full) full.onclick = async () => {
      refresh();
      const msg = await copy(output.value, 'Copied. Open a new chat and paste it in.');
      window.StudioReply?.toast?.(msg);
      const t = document.getElementById('toast');
      if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); }
    };

    const only = document.getElementById('reply-copy-prompt');
    if (only) only.onclick = async () => {
      const msg = await copy(promptFor(kind), 'Prompt copied without their email.');
      const t = document.getElementById('toast');
      if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3200); }
    };

    const clear = document.getElementById('reply-clear');
    if (clear) clear.onclick = () => { input.value = ''; setKind('first'); input.focus(); };

    setKind('first');
  }

  window.StudioReply = { render, mount, promptFor, fullMessage, kinds: Object.keys(PROMPTS) };
})();
