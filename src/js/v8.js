/* Draft v8 "the mix" (P2S9-3g, 12 Dec 2026): the interactive parts of Ronak's locked points (record 5e).
   Runs after the page script. That script is wrapped in a block, so this file keeps its own helpers.
   Every part checks that its markup exists, honours reduced motion, and never evaluates typed text. */
{
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 767px)');
  const inr = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  let toastT;
  /** Shows a short message in the page's own toast box (the same #toast the page script uses). */
  const toast = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2200); };
  /** Calls fn once, the first time el is half on screen. */
  const onceSeen = (el, fn) => { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: .5 }); io.observe(el); };

  /* Point 10: the hero card's Quick Add. Spent goes up, Safe to spend goes down, the bar follows. */
  const card = $('[data-v8card]');
  if (card) {
    let spent = 7450, safe = 45550;
    const BAR = 41 / 7450; // the bar shows 41 % at the opening figure
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-v8q]'); if (!b) return;
      const [name, amt] = b.dataset.v8q.split('|'); spent += +amt; safe = Math.max(0, safe - amt);
      card.querySelector('[data-v8spent]').textContent = inr(spent);
      card.querySelector('[data-v8safe]').textContent = inr(safe);
      card.querySelector('[data-v8bar]').style.width = Math.min(100, spent * BAR) + '%';
      card.querySelector('[data-v8said]').textContent = 'Logged ' + name + ' ' + inr(amt) + ' ✓';
    });
  }

  /* Point 28: pill rows fade at the edge only while more pills are hidden. */
  const rows = $$('.v8-row');
  const fade = r => r.classList.toggle('v8-more', r.scrollWidth - r.clientWidth - r.scrollLeft > 4);
  rows.forEach(r => { fade(r); r.addEventListener('scroll', () => fade(r), { passive: true }); });
  addEventListener('resize', () => rows.forEach(fade));

  /* Point 26: on phones each Before and After panel gets a "Before | With DayZento" switch.
     It opens on Before, flips once by itself when first seen, and a sideways swipe flips it. */
  $$('#compare .panel').forEach(p => {
    const sw = document.createElement('div');
    sw.className = 'v8-ba'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Show before or with DayZento');
    sw.innerHTML = '<button type="button" data-v8s="0">Before</button><button type="button" data-v8s="1">With DayZento</button>';
    p.prepend(sw);
    let touched = false;
    const set = v => { p.dataset.v8s = v; sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v8s === String(v))); };
    set(0);
    sw.addEventListener('click', e => { const b = e.target.closest('[data-v8s]'); if (b) { touched = true; set(+b.dataset.v8s); } });
    let x0 = null;
    p.addEventListener('pointerdown', e => { x0 = e.clientX; });
    p.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40 && phone.matches) { touched = true; set(dx < 0 ? 1 : 0); } });
    if (!RM) onceSeen(p, () => setTimeout(() => { if (!touched && !p.hidden) set(1); }, 1800));
  });

  /* Point 12: the To-do list pills drag sideways with a mouse too (touch scrolls natively).
     Delegated, because the page script re-draws the phone screens. */
  let drag = null;
  document.addEventListener('pointerdown', e => { const d = e.target.closest('[data-drag]'); if (d && e.pointerType === 'mouse') { drag = { d, x: e.clientX, s: d.scrollLeft }; d.classList.add('v8-grab'); } });
  document.addEventListener('pointermove', e => { if (drag) drag.d.scrollLeft = drag.s - (e.clientX - drag.x); });
  document.addEventListener('pointerup', () => { if (drag) { drag.d.classList.remove('v8-grab'); drag = null; } });

  /* Point 27: the feature steps as a swipe carousel on phones, with dots and "1 of 8". */
  const list = $('#steps');
  if (list) {
    const items = [...list.children];
    const dots = document.createElement('div');
    dots.className = 'v8-dots';
    dots.innerHTML = items.map((li, i) => '<button type="button" aria-label="Feature ' + (i + 1) + ' of ' + items.length + '"></button>').join('') + '<span aria-live="polite"></span>';
    list.after(dots);
    const btns = [...dots.querySelectorAll('button')], label = dots.querySelector('span');
    const paint = () => {
      const mid = list.scrollLeft + list.clientWidth / 2;
      let at = 0; items.forEach((li, i) => { if (Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid) < Math.abs(items[at].offsetLeft + items[at].offsetWidth / 2 - mid)) at = i; });
      btns.forEach((b, i) => b.setAttribute('aria-current', i === at));
      label.textContent = (at + 1) + ' of ' + items.length;
    };
    btns.forEach((b, i) => b.addEventListener('click', () => list.scrollTo({ left: items[i].offsetLeft - (list.clientWidth - items[i].offsetWidth) / 2, behavior: RM ? 'auto' : 'smooth' })));
    list.addEventListener('scroll', paint, { passive: true });
    paint();
  }

  /* Point 14: the studio's Recurring tab. Wi-Fi is fixed and paid; House help is marked paid;
     Electricity is variable, so its amount is typed when it is marked paid. */
  const studio = $('[data-v8tab]');
  if (studio) {
    const tabs = [...studio.querySelectorAll('.v8-tabs [role=tab]')];
    const show = k => { studio.dataset.v8tab = k; tabs.forEach(t => { const on = t.dataset.k === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); };
    tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.k)));
    let paid = 799;
    const sum = () => { studio.querySelector('[data-v8sum]').textContent = 'Paid this month: ' + inr(paid); };
    /* P2S9-3i point 3: Reset puts the Recurring rows back as they first loaded (our own markup, saved once). */
    const acts = [...studio.querySelectorAll('.v8-rec .v8-act')], start = acts.map(a => a.innerHTML);
    const reset = studio.querySelector('[data-v8reset]');
    if (reset) reset.addEventListener('click', () => { acts.forEach((a, i) => { a.innerHTML = start[i]; }); paid = 799; studio.querySelector('[data-v8hint]').textContent = ''; sum(); });
    const done = (row, amt) => { paid += amt; row.querySelector('.v8-act').innerHTML = '<span class="v8-paid">Paid ' + inr(amt) + '</span>'; sum(); toast('Marked paid: ' + inr(amt)); };
    studio.addEventListener('click', e => {
      const b = e.target.closest('[data-v8pay]'); if (!b) return;
      const row = b.closest('.v8-bill'), box = row.querySelector('input');
      if (!box) return done(row, +b.dataset.v8pay);
      const v = Math.round(+box.value.replace(/[^0-9.]/g, ''));
      const hint = studio.querySelector('[data-v8hint]');
      if (!v) { hint.textContent = 'Type this month\'s electricity amount first.'; box.focus(); return; }
      hint.textContent = ''; done(row, v);
    });
    // Its example box: open Recurring and put the cursor in the Electricity amount.
    const ex = $('[data-v8try-rec]');
    if (ex) ex.addEventListener('click', () => { show('rec'); const box = studio.querySelector('.v8-bill input'); if (box) box.focus(); });
    sum();
  }

  /* Point 25: on phones, story steps 2 and 3 open with "Read the whole story". */
  const read = $('[data-v8read]');
  if (read) read.addEventListener('click', () => $('#story').classList.add('v8-open'));

  /* Point 19: the Moving card's picture is static now (P2S9-3i points 6 and 14), so no script. */

  /* Point 21: the FAQs filter. Matches question and answer text; no match offers the email.
     P2S9-3i point 7: matches are marked. Each item is first put back from its saved markup (our own HTML),
     then text nodes are split around the match and wrapped in <mark> by DOM calls; typed text is never parsed as HTML. */
  const q = $('#v8q');
  if (q) {
    const faqs = $$('#faq details'), none = $('#v8none');
    // P2S9-3l (5k point 3): a summary is a flex row, so a split text node would become several flex items
    // and break the question line. Each summary's own text goes in a span first (DOM calls), and marks stay inline.
    faqs.forEach(d => { const sm = d.querySelector('summary'); if (sm) [...sm.childNodes].forEach(n => { if (n.nodeType === 3 && n.nodeValue.trim()) { const sp = document.createElement('span'); n.replaceWith(sp); sp.appendChild(n); } }); });
    const saved = faqs.map(d => d.innerHTML);
    /** Wraps every case-insensitive match of t (lower case) inside root's text nodes in <mark>. */
    const markIn = (root, t) => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), nodes = [];
      while (w.nextNode()) nodes.push(w.currentNode);
      nodes.forEach(n => {
        let i = n.nodeValue.toLowerCase().indexOf(t);
        while (i > -1) {
          const hit = n.splitText(i); n = hit.splitText(t.length);
          const m = document.createElement('mark'); hit.replaceWith(m); m.appendChild(hit);
          i = n.nodeValue.toLowerCase().indexOf(t);
        }
      });
    };
    q.addEventListener('input', () => {
      const t = q.value.trim().toLowerCase();
      let n = 0;
      faqs.forEach((d, k) => {
        d.innerHTML = saved[k];
        const hit = !t || d.textContent.toLowerCase().includes(t); d.hidden = !hit; if (hit) n++;
        if (t && hit) { d.open = true; if (t.length > 1) markIn(d, t); }
      });
      none.hidden = n > 0;
    });
  }

  /* P2S9-3j (record 5i, point 2): "Your turn" on each feature phone, one or two boxes per step; the step's e.g. line is its first line (P2S9-3l).
     The boxes are our own markup. What is typed is cleaned, then reaches the phone only as textContent, as a
     number, or through the phone's own code (el._yt on the dues and to-do phones); it is never evaluated or
     parsed as HTML. The page script gives V8T.screenFor (the phone a step drives) and V8T.S (its SCREENS).
     "↻ Reset" (the page script's old Replay) re-draws the phone; here it also empties the boxes.
     A taste of each feature, not the app: every list stops at what fits on the phone. */
  const T = window.V8T;
  if (T && $('#steps')) {
    const MAX = 999999;
    /** A typed amount as whole rupees: 0 when there is none, never more than MAX. */
    const num = v => Math.min(MAX, Math.round(Number(String(v).replace(/[^0-9.]/g, '')) || 0));
    /** Typed text without control characters or '|' (the pills' separator), trimmed, at most 30 characters. */
    const clean = v => String(v).replace(/[\u0000-\u001f\u007f|]/g, '').trim().slice(0, 30);
    /** "Tomato 60", "Tomato ₹60" or "60 Tomato" as [name, amount]; null when no amount is given.
        The price is read from the whole text first, then only the name is cut (a cut must never shorten the price). */
    const pair = v => {
      const t = String(v).replace(/[\u0000-\u001f\u007f|]/g, '').trim();
      let m = t.match(/^(.*?)[\s:,-]*₹?\s*(\d[\d,]*(?:\.\d+)?)$/); if (m) return [clean(m[1]), num(m[2])];
      m = t.match(/^₹?\s*(\d[\d,]*(?:\.\d+)?)\s+(.+)$/); return m ? [clean(m[2]), num(m[1])] : null;
    };
    /** The rupees shown in a phone element, such as "₹3,600 left". */
    const shown = n => num(n ? n.textContent : 0);
    /** A message that something was not done; the boxes keep what was typed. */
    const no = m => ({ no: m });

    /** Locks the widget phone with a typed 4-digit PIN. It opens again only with that PIN, or with Reset. */
    const lock = (el, v) => {
      const pin = String(v).replace(/\D/g, ''); if (pin.length !== 4) return no('Type 4 digits for the PIN.');
      const c = el.querySelector('[data-curtain]'), u = c.querySelector('[data-unlock]');
      const old = c.querySelector('.v8-pin'); if (old) old.remove();
      const w = document.createElement('div'); w.className = 'v8-pin';
      w.innerHTML = '<input class="v8-in" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="PIN" aria-label="PIN to unlock" /><button type="button" class="v8-yt-b">Unlock</button><div class="v8-pin-m" aria-live="polite"></div>';
      const box = w.querySelector('input'), msg = w.querySelector('.v8-pin-m');
      const open = () => {
        if (box.value.replace(/\D/g, '') === pin) { c.classList.add('-translate-y-full'); w.remove(); u.hidden = false; return; }
        msg.textContent = 'Wrong PIN. Try again, or ↻ Reset.'; box.value = ''; box.focus();
      };
      w.querySelector('button').addEventListener('click', open);
      box.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
      u.hidden = true; u.after(w); c.classList.remove('-translate-y-full');
      setTimeout(() => box.focus({ preventScroll: true }), 400);
      return 'Locked. Type your PIN in the phone to open it.';
    };

    /* What each step's boxes do to its phone: (phone, [box values], button) -> message, or no(message). */
    const DO = {
      calc(el, [v], act) {
        const ex = el.querySelector('[data-ex]');
        ex.value = v.replace(/[−–]/g, '-'); ex.dispatchEvent(new Event('input')); // the phone keeps digits, a point, + and - only
        if (act === 'save') el.querySelector('[data-save]').click();
        return 'The phone shows ' + el.querySelector('[data-tot]').textContent;
      },
      item(el, [v]) {
        const p = pair(v); if (!p || !p[1]) return no('Type an item and its price, like Tomato 60.');
        // P2S9-3l (5k B): typed rows live in el._ty, so the phone's "+ Add next item" keeps them.
        const ty = el._ty || (el._ty = []), d = el._n || 0;
        if (d + ty.length >= 6) return no('Six items fill this phone. Tap ↻ Reset to start over.');
        const name = p[0] || 'Item'; ty.push([name, p[1]]); T.S.item.show(el, d);
        const n = d + ty.length, sum = shown(el.querySelector('[data-tot]'));
        return 'Added ' + name + ' ' + inr(p[1]) + ': ' + n + ' items, ' + inr(sum) + ', still one entry.';
      },
      quick(el, [v]) {
        const p = pair(v); if (!p || !p[0] || !p[1]) return no('Type a name and a price, like Bread 45.');
        const first = el.querySelector('[data-q]'), row = first.parentNode;
        if (row.children.length >= 6) return no('Six pills fill this row. Tap ↻ Reset to start over.');
        const b = first.cloneNode(false); b.dataset.q = p[0] + '|' + p[1]; b.textContent = '⭐ ' + p[0] + ' ' + inr(p[1]); row.append(b);
        return 'Pill made. Tap ⭐ ' + p[0] + ' in the phone to log it.';
      },
      pace(el, [v]) {
        const add = num(v); if (!add) return no('Type an amount, like 700.');
        const a = Math.min(MAX, shown(el.querySelector('[data-amt]')) + add);
        T.S.pace.set(el, Math.round(a / 60), a); // Groceries has a ₹6,000 limit, so 1 % is ₹60
        return 'Groceries ' + inr(a) + ' of ₹6,000. ' + el.querySelector('[data-pill]').textContent;
      },
      gifts(el, [name, v], act) {
        const n = clean(name); if (!n) return no('Type who or what the gift was for.');
        const list = el.querySelector('[data-list]'), src = list.firstElementChild;
        if (!src) return no('Tap ↻ Reset, then try again.');
        const amt = num(v), given = act === 'given', r = src.cloneNode(true);
        const [ic, txt] = r.firstElementChild.children, badge = r.lastElementChild;
        ic.textContent = '🎁'; txt.firstElementChild.textContent = n;
        txt.lastElementChild.textContent = (given ? 'Given' : 'Received') + (amt ? ' · cash' : ' · an item') + ' · today';
        badge.textContent = (given ? '↗ ' : '↙ ') + (amt ? inr(amt) : given ? 'Given' : 'Received');
        badge.className = 'px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ' + T.S.gifts.rows[given ? 1 : 2][4];
        list.prepend(r); while (list.children.length > 6) list.lastElementChild.remove();
        return (given ? 'Given: ' : 'Received: ') + n + (amt ? ' ' + inr(amt) : ', an item') + '. It is at the top of the list.';
      },
      dues(el, [v]) {
        const add = num(v); if (!add) return no('Type an amount, like 500.');
        if (!el._yt) return no('Tap ↻ Reset, then try again.');
        const got = el._yt(add); if (!got) return no('Already settled. Tap ↻ Reset to start over.');
        return 'Logged ' + inr(got) + ' back' + (got < add ? ' (only what was left)' : '') + '. ' + el.querySelector('[data-left]').textContent + '.';
      },
      todo(el, [v]) {
        const t = clean(v); if (!t) return no('Type an item, like Milk 2 L.');
        if (!el._yt) return no('Tap ↻ Reset, then try again.');
        return el._yt(t) ? 'Added ' + t + '. Tap it in the phone to tick it off.' : no('Six items fill this list. Tick some, then tap Clear done.');
      },
      widget(el, [v], act) {
        if (act === 'lock') return lock(el, v);
        const add = num(v); if (!add) return no('Type an amount, like 50.');
        const big = el.querySelector('[data-amt] .num'), today = Math.min(MAX, shown(big) + add);
        big.textContent = inr(today); el.querySelector('[data-hint]').textContent = 'Added ' + inr(add) + ' from the widget ✓';
        return 'Today is now ' + inr(today) + '.';
      }
    };

    /* Each step's boxes: placeholder, label, n (an amount), pin, live (follows each key); then [button, action]. */
    const SPEC = {
      calc: { hint: 'Type a sum. The phone adds it up; only digits, + and − count.', rows: [{ boxes: [{ ph: '60 + 50 − 20', label: 'A sum, for example 60 + 50 − 20', live: 1 }], btns: [['Save', 'save']] }] },
      item: { hint: 'Type an item and its price. It joins the same entry.', rows: [{ boxes: [{ ph: 'Tomato 60', label: 'An item and its price, for example Tomato 60' }], btns: [['Add', 'add']] }] },
      quick: { hint: 'Make your own Quick Add pill, then tap it in the phone.', rows: [{ boxes: [{ ph: 'Bread 45', label: 'A pill name and price, for example Bread 45' }], btns: [['Make pill', 'add']] }] },
      pace: { hint: 'Spend on Groceries. Watch the bar, Safe to spend and the 80% heads-up.', rows: [{ boxes: [{ ph: '₹ 700', label: 'Amount spent on Groceries', n: 1 }], btns: [['Spend', 'add']] }] },
      gifts: { hint: 'Add a gift. Leave the amount empty for an item, like a silver coin.', rows: [{ boxes: [{ ph: 'Ronak\'s wedding', label: 'Occasion or person' }, { ph: '₹ 1,100', label: 'Amount, empty for an item', n: 1 }], btns: [['↗ Given', 'given'], ['↙ Received', 'received']] }] },
      dues: { hint: 'Type what your friend paid back. Settle in the phone logs the rest.', rows: [{ boxes: [{ ph: '₹ 500', label: 'Amount received back', n: 1 }], btns: [['Received', 'add']] }] },
      todo: { hint: 'Add to the Supermarket run list, then tick it off in the phone.', rows: [{ boxes: [{ ph: 'Milk 2 L', label: 'A to-do item' }], btns: [['Add', 'add']] }] },
      widget: { hint: 'Add from the widget, or set a PIN and lock the app.', rows: [{ boxes: [{ ph: '₹ 50', label: 'Amount to add from the widget', n: 1 }], btns: [['+ Add', 'add']] }, { boxes: [{ ph: '4-digit PIN', label: 'A 4-digit PIN for App Lock', pin: 1 }], btns: [['🔒 Lock', 'lock']] }] }
    };
    // No Home widget in the app yet (see site.js, html.no-widget): only the App Lock row is left.
    if (document.documentElement.classList.contains('no-widget')) SPEC.widget = { hint: 'Set a PIN and lock the app.', rows: SPEC.widget.rows.slice(1) };

    $$('#steps .step').forEach(s => {
      const k = s.dataset.step, spec = SPEC[k], reset = s.querySelector('[data-replay]');
      if (!spec || !reset) return;
      const wrap = document.createElement('div'); wrap.className = 'v8-yt';
      wrap.innerHTML = '<span class="v8-try-l">Your turn</span>';
      // P2S9-3l (5k point 1): the step's own e.g. line (our markup) is the first line of Your turn.
      const eg = s.querySelector('[data-eg]'); if (eg) wrap.append(eg);
      const hint = document.createElement('p'); hint.className = 'v8-yt-p'; hint.textContent = spec.hint; wrap.append(hint);
      const out = document.createElement('p'); out.className = 'v8-yt-o'; out.setAttribute('aria-live', 'polite');
      const say = r => { const bad = typeof r !== 'string'; out.textContent = bad ? r.no : r; out.classList.toggle('no', bad); return !bad; };
      spec.rows.forEach(row => {
        const f = document.createElement('form'); f.className = 'v8-yt-f'; f.noValidate = true;
        const boxes = row.boxes.map(b => {
          const i = document.createElement('input');
          i.className = 'v8-in v8-yt-i'; i.placeholder = b.ph; i.setAttribute('aria-label', b.label);
          i.autocomplete = 'off'; i.spellcheck = false; i.maxLength = b.pin ? 4 : b.n ? 9 : 30;
          if (b.n || b.pin) i.inputMode = 'numeric';
          if (b.pin) i.type = 'password';
          // The calculator box follows each key, and shows what the phone kept.
          if (b.live) i.addEventListener('input', () => { const el = T.screenFor(s); say(DO[k](el, [i.value], 'live')); const ex = el.querySelector('[data-ex]'); if (ex.value !== i.value) i.value = ex.value; });
          f.append(i); return i;
        });
        row.btns.forEach(([t, v]) => { const b = document.createElement('button'); b.type = 'submit'; b.value = v; b.className = 'v8-yt-b'; b.textContent = t; f.append(b); });
        f.addEventListener('submit', e => {
          e.preventDefault();
          const act = (e.submitter && e.submitter.value) || row.btns[0][1];
          const ok = say(DO[k](T.screenFor(s), boxes.map(i => i.value), act));
          if (ok && k !== 'calc') boxes.forEach(i => { i.value = ''; });
          if (act !== 'lock') boxes[0].focus({ preventScroll: true });
        });
        wrap.append(f);
      });
      wrap.append(out);
      reset.before(wrap);
      reset.addEventListener('click', () => { wrap.querySelectorAll('input').forEach(i => { i.value = ''; }); say(''); });
    });
  }
}
