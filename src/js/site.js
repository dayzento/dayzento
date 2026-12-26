/* DayZento website page script (P2S9-4, v8's inline script moved to a file). Loaded after qrcode.js, before v8.js. */
  {
  /* PLAY_URL: the real listing address (app ID confirmed, P2S10-1). Set after launch: RATING, only real Google Play numbers, e.g. { stars: 4.6, count: 120 }. */
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.dayzento.app';
  const RATING = null;
  const EMAIL = 'dayzento@gmail.com';

  const $ = id => document.getElementById(id);
  const inr = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let toastT;
  const toast = m => { const t = $('toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), 2200); };

  /* Theme */
  const root = document.documentElement;
  const paintTheme = () => { const d = root.classList.contains('dark'); $('themeIcon').textContent = d ? '☀️' : '🌙'; $('themeLabel').textContent = d ? 'Light' : 'Dark'; $('themeBtn').setAttribute('aria-label', d ? 'Switch to light theme' : 'Switch to dark theme'); };
  paintTheme();
  $('themeBtn').addEventListener('click', () => { const d = !root.classList.contains('dark'); root.classList.toggle('dark', d); try { localStorage.setItem('dz_site_theme', d ? 'dark' : 'light'); } catch (e) {} paintTheme(); });

  /* Google Play links, platform notes, rating, QR */
  const ua = navigator.userAgent;
  const isAndroid = /Android/i.test(ua), isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  document.querySelectorAll('[data-play]').forEach(a => { a.href = PLAY_URL; a.target = '_blank'; a.rel = 'noopener'; });
  // These lines are on the page only in the live build: tools/build.mjs removes the other launch state's
  // elements, so in the test build every lookup below finds nothing and must be skipped, not fail.
  const one = s => document.querySelector(s);
  const note = one('[data-platform-note]'), iosNote = one('[data-ios-note]'), qrCard = one('[data-qr-card]');
  if (note && isIOS) { note.textContent = 'Android only for now · iPhone? See Get the app'; if (iosNote) iosNote.hidden = false; }
  else if (note && !isAndroid) note.textContent = 'Free on Google Play · on a computer, scan the code below';
  if (qrCard && isAndroid) qrCard.classList.add('hidden', 'sm:flex');
  if (RATING && RATING.stars) {
    const t = `★ ${RATING.stars} on Google Play · ${Number(RATING.count).toLocaleString('en-IN')} reviews`;
    const r = one('[data-rating]'); if (r) { r.textContent = t + ' · '; r.hidden = false; }
    const g = one('[data-rating-get]'); if (g) { g.textContent = t; g.hidden = false; }
  }
  const qr = $('qr');
  if (qr) {
    try { const q = qrcode(0, 'M'); q.addData(PLAY_URL); q.make(); qr.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); qr.querySelector('svg').setAttribute('class', 'w-full h-full'); }
    catch (e) { qr.textContent = 'Search "DayZento" on Google Play'; qr.className = 'w-44 h-44 grid place-items-center text-sm font-bold'; }
  }

  /* Copy email */
  const copyEmail = async () => { try { await navigator.clipboard.writeText(EMAIL); toast('Copied ' + EMAIL); } catch (e) { toast('Email: ' + EMAIL); } };
  document.querySelectorAll('[data-copy-email]').forEach(b => b.addEventListener('click', copyEmail));

  /* Mobile menu */
  const menu = $('mobileMenu');
  $('menuBtn').addEventListener('click', () => { const open = menu.classList.toggle('hidden') === false; $('menuBtn').setAttribute('aria-expanded', open); });
  document.querySelectorAll('.m-link').forEach(l => l.addEventListener('click', () => { menu.classList.add('hidden'); $('menuBtn').setAttribute('aria-expanded', 'false'); }));

  /* Before & After tabs */
  const tabs = [...document.querySelectorAll('#compare [role=tab]')];
  const ON = 'bg-ink-deep text-cream border-ink-deep dark:bg-amber-warm dark:text-ink-deep dark:border-amber-warm';
  const OFF = 'bg-white text-ink border-cream-border hover:border-amber-warm dark:bg-ink dark:text-slate-200 dark:border-white/15';
  const selectTab = (t, focus) => { tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; x.classList.remove(...(on ? OFF : ON).split(' ')); x.classList.add(...(on ? ON : OFF).split(' ')); $(x.getAttribute('aria-controls')).hidden = !on; }); if (focus) t.focus(); };
  tabs.forEach((t, i) => { t.addEventListener('click', () => selectTab(t)); t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); selectTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); } }); });
  selectTab(tabs[0]);

  /* ---------- Phone screens ---------- */
  const sbar = () => `<div class="sbar"><span>9:41</span><span aria-hidden="true">5G ▮▮▮</span></div>`;
  const appbar = (t, r = '') => `<div class="flex items-center justify-between px-5 pt-2 pb-3"><b class="font-ui text-[17px] font-extrabold">${t}</b><span class="text-xs font-semibold text-ink-muted dark:text-slate-400">${r}</span></div>`;
  const card = 'mx-4 rounded-2xl bg-white dark:bg-ink-deep border border-cream-border dark:border-white/10';
  const later = (el, fn, ms) => { el._t.push(setTimeout(fn, ms)); };
  const clearT = el => { (el._t || []).forEach(clearTimeout); el._t = []; };

  const SCREENS = {
    calc: {
      html: () => sbar() + appbar('Add expense', 'Cash') + `
        <div class="${card} p-4"><div class="text-xs text-ink-muted dark:text-slate-400 font-semibold">Amount</div>
          <div class="mt-1 font-mono text-[22px] font-bold"><input data-ex class="v8-amt" value="140" autocomplete="off" spellcheck="false" aria-label="Amount: type a sum, for example 60+50" /></div>
          <div data-tot class="mt-1 text-lg font-extrabold text-amber-ink dark:text-amber-glow num">= ₹140</div></div>
        <div class="mx-4 mt-3 flex flex-wrap gap-1.5 text-xs font-bold"><span class="px-2.5 py-1.5 rounded-full bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep">🥬 Vegetables</span><span class="px-2.5 py-1.5 rounded-full bg-cream-soft dark:bg-white/10">🥛 Milk</span><span class="px-2.5 py-1.5 rounded-full bg-cream-soft dark:bg-white/10">🛒 Groceries</span></div>
        <div class="mx-4 mt-3 flex flex-wrap gap-1.5 text-xs font-semibold text-ink-muted dark:text-slate-300"><span class="px-2.5 py-1 rounded-full border border-cream-border dark:border-white/15">Cash</span><span class="px-2.5 py-1 rounded-full border border-cream-border dark:border-white/15">UPI</span><span class="px-2.5 py-1 rounded-full border border-cream-border dark:border-white/15">Card</span><span class="px-2.5 py-1 rounded-full border border-cream-border dark:border-white/15">Bank</span></div>
        <div class="${card} mt-3 px-4 py-3 text-ink-muted dark:text-slate-400">Note · three stall buys</div>
        <button type="button" data-save class="mt-auto m-4 h-12 rounded-2xl bg-amber-warm text-ink-deep font-extrabold grid place-items-center">Save</button>`,
      bind(el) {
        const ex = el.querySelector('[data-ex]'), tot = el.querySelector('[data-tot]');
        /* v8 point 9: only digits, a point, + and - are kept, and the parts are added up (never evaluated). */
        const sumOf = v => (v.match(/[+-]?\s*\d+(\.\d+)?/g) || []).reduce((a, t) => a + Number(t.replace(/\s/g, '')), 0);
        ex.addEventListener('input', () => { const c = ex.value.replace(/[^0-9.+\- ]/g, ''); if (c !== ex.value) ex.value = c; tot.textContent = '= ' + inr(sumOf(c)); });
        el.querySelector('[data-save]').addEventListener('click', () => { const t = sumOf(ex.value); toast(t > 0 ? 'Saved ' + inr(t) : 'Type an amount first'); });
      },
      play(el) {
        const ex = el.querySelector('[data-ex]'), tot = el.querySelector('[data-tot]');
        const steps = [['140', 140], ['140 + 85', 225], ['140 + 85 + 60', 285]];
        const set = ([e, t]) => { ex.value = e; tot.textContent = '= ' + inr(t); };
        if (RM) return set(steps[2]);
        steps.forEach((s, i) => later(el, () => set(s), 300 + i * 1000));
      }
    },
    item: {
      html: () => sbar() + appbar('Add expense', 'Itemized') + `
        <div class="${card} p-4"><div class="flex justify-between font-bold"><span>🥬 Vegetables &amp; Fruits</span><span data-tot class="num text-amber-ink dark:text-amber-glow">₹0</span></div>
          <div class="text-xs text-ink-muted dark:text-slate-400 mt-0.5" data-cnt>0 items · 1 entry</div>
          <div data-rows class="mt-3 space-y-1.5 dz-minh164"></div></div>
        <div class="mx-4 mt-3 flex gap-2"><button type="button" data-add class="flex-1 h-11 rounded-xl bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep text-sm font-bold">+ Add next item</button></div>
        <div class="mt-auto m-4 h-12 rounded-2xl bg-amber-warm text-ink-deep font-extrabold grid place-items-center">Save one entry</div>`,
      data: [['Potatoes (2 kg)', 40], ['Tomatoes (1 kg)', 60], ['Watermelon', 80], ['Mangoes (1 kg)', 180]],
      show(el, n) {
        const ty = el._ty || [], all = SCREENS.item.data.slice(0, n).concat(ty), sum = all.reduce((a, b) => a + b[1], 0), c = all.length;
        el.querySelector('[data-rows]').innerHTML = all.map((r, i) => `<div class="rowin flex justify-between px-3 py-2 rounded-xl bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/10"><span>${i < n ? r[0] : ''}</span><b class="num">${i < n ? inr(r[1]) : ''}</b></div>`).join('');
        el.querySelectorAll('[data-rows] > div').forEach((x, i) => { if (i >= n) { x.firstElementChild.textContent = all[i][0]; x.lastElementChild.textContent = inr(all[i][1]); } });
        el.querySelector('[data-tot]').textContent = inr(sum);
        el.querySelector('[data-cnt]').textContent = `${c} ${c === 1 ? 'item' : 'items'} · 1 entry`;
        el.querySelector('[data-add]').textContent = n >= 4 || c >= 6 ? `✓ All ${c} under 1 entry · start over` : '+ Add next item';
        el._n = n;
      },
      bind(el) { el.querySelector('[data-add]').addEventListener('click', () => { clearT(el); const over = el._n >= 4 || el._n + (el._ty || []).length >= 6; if (over) el._ty = null; SCREENS.item.show(el, over ? 1 : el._n + 1); }); },
      play(el) { if (RM) return SCREENS.item.show(el, 4); SCREENS.item.show(el, 1); [2, 3, 4].forEach((n, i) => later(el, () => SCREENS.item.show(el, n), 800 * (i + 1))); }
    },
    quick: {
      html: () => sbar() + appbar('Home', 'Today') + `
        <div class="${card} p-4"><div class="text-xs font-semibold text-ink-muted dark:text-slate-400">Spent today</div><div data-today class="font-ui text-2xl font-extrabold num">₹245</div>
          <div class="mt-3 text-xs font-semibold text-ink-muted dark:text-slate-400">Quick Add</div>
          <div class="mt-1.5 flex flex-wrap gap-1.5"><button type="button" data-q="Milk|95" class="h-9 px-3 rounded-full bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/15 text-xs font-bold">🥛 Milk ₹95</button><button type="button" data-q="Auto|60" class="h-9 px-3 rounded-full bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/15 text-xs font-bold">🛺 Auto ₹60</button><button type="button" data-q="Tea|40" class="h-9 px-3 rounded-full bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/15 text-xs font-bold">☕ Tea ₹40</button></div>
          <div data-qmsg class="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-300" aria-live="polite">Tap a pill to log it</div></div>
        <div class="${card} mt-3 p-3 flex gap-3 items-center">
          <div class="relative w-[46%] rounded-xl bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/10 p-2.5 overflow-hidden font-mono text-[11px] leading-5"><div class="laser" data-laser></div>
            <div class="text-center font-bold border-b border-dashed border-cream-border dark:border-white/15">SUPERMARKET</div>
            <div class="flex justify-between"><span>Rice</span><span>420</span></div><div class="flex justify-between"><span>Oil</span><span>190</span></div><div class="flex justify-between"><span>Dal</span><span>160</span></div>
            <div class="flex justify-between font-bold border-t border-dashed border-cream-border dark:border-white/15 text-amber-ink dark:text-amber-glow"><span>TOTAL</span><span>₹770</span></div></div>
          <div class="flex-1"><div class="text-xs font-semibold text-ink-muted dark:text-slate-400">Bill scan</div><div data-scan class="font-bold">Scanning…</div><div class="text-xs text-ink-muted dark:text-slate-400 mt-1">Read on this phone</div></div></div>`,
      bind(el) { let today = 245; el.querySelector('[data-q]').parentNode.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; const [n, a] = b.dataset.q.split('|'); today += +a; el.querySelector('[data-today]').textContent = inr(today); el.querySelector('[data-qmsg]').textContent = `Logged ${n} ${inr(a)} ✓`; }); },
      play(el) { const l = el.querySelector('[data-laser]'), s = el.querySelector('[data-scan]'); if (RM) { s.textContent = 'Total ₹770 ✓'; return; } s.textContent = 'Scanning…'; l.classList.remove('go'); void l.offsetWidth; l.classList.add('go'); later(el, () => { s.textContent = 'Total ₹770 ✓'; }, 3200); }
    },
    pace: {
      html: () => sbar() + appbar('Budget', 'December') + `
        <div class="mx-4 rounded-2xl bg-ink-deep text-cream p-4"><div class="flex justify-between text-xs text-slate-300"><span>Spent this month</span><span>Safe to spend</span></div>
          <div class="flex justify-between items-end"><b data-sp class="font-ui text-2xl num">₹7,450</b><b data-sf class="font-ui text-lg text-amber-glow num">₹10,550</b></div>
          <div class="mt-2 h-2.5 rounded-full bg-white/15 overflow-hidden"><div data-m class="h-full bg-amber-warm bar-fill dz-w0"></div></div>
          <div data-ml class="mt-1.5 text-xs text-slate-300">41% of ₹18,000 · last 7 days ₹2,310</div></div>
        <div class="${card} mt-3 p-4 space-y-2"><div class="flex justify-between text-xs font-semibold"><span>Groceries · ₹6,000 limit</span><span data-amt class="num font-bold">₹3,600</span></div>
          <div class="h-3 rounded-full bg-cream-soft dark:bg-white/15 overflow-hidden"><div data-c class="h-full rounded-full bg-emerald-500 bar-fill dz-w0"></div></div>
          <div data-pill class="text-xs font-bold text-emerald-700 dark:text-emerald-300">On track · 60%</div>
          <div class="flex gap-1.5 pt-1"><button type="button" data-p="60|3600" class="flex-1 h-9 rounded-lg border border-cream-border dark:border-white/15 text-xs font-bold">60%</button><button type="button" data-p="85|5100" class="flex-1 h-9 rounded-lg border border-cream-border dark:border-white/15 text-xs font-bold text-amber-ink dark:text-amber-glow">85%</button><button type="button" data-p="105|6300" class="flex-1 h-9 rounded-lg border border-cream-border dark:border-white/15 text-xs font-bold text-red-700 dark:text-red-300">105%</button></div></div>
        <div class="${card} mt-3 px-4 py-3 flex justify-between text-xs"><span class="font-semibold">Dine out · ₹2,500 limit</span><span class="num font-bold">₹900</span></div>`,
      set(el, p, a) { const sp = 3850 + a, mp = Math.round(sp / 180); el.querySelector('[data-sp]').textContent = inr(sp); el.querySelector('[data-sf]').textContent = inr(Math.max(0, 18000 - sp)); el.querySelector('[data-m]').style.width = Math.min(100, mp) + '%'; el.querySelector('[data-ml]').textContent = mp + '% of ₹18,000 · last 7 days ' + inr(2310 + Math.max(0, a - 3600));
        const c = el.querySelector('[data-c]'), pill = el.querySelector('[data-pill]'); el.querySelector('[data-amt]').textContent = inr(a); c.style.width = Math.min(100, p) + '%';
        c.className = 'h-full rounded-full bar-fill ' + (p >= 100 ? 'bg-red-500' : p >= 80 ? 'bg-amber-warm' : 'bg-emerald-500');
        pill.className = 'text-xs font-bold ' + (p >= 100 ? 'text-red-700 dark:text-red-300' : p >= 80 ? 'text-amber-ink dark:text-amber-glow' : 'text-emerald-700 dark:text-emerald-300');
        pill.textContent = p >= 100 ? '100% alert · over limit by ' + inr(a - 6000) : p >= 80 ? '80% heads-up · ' + inr(6000 - a) + ' left' : 'On track · ' + p + '%'; },
      bind(el) { el.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { const [p, a] = b.dataset.p.split('|').map(Number); SCREENS.pace.set(el, p, a); })); },
      play(el) { const go = () => { el.querySelector('[data-m]').style.width = '41%'; SCREENS.pace.set(el, 60, 3600); }; RM ? go() : later(el, go, 150); }
    },
    gifts: {
      html: () => sbar() + appbar('Gifts &amp; occasions') + `
        <div class="mx-4 inline-flex self-start rounded-full bg-cream-soft dark:bg-white/10 p-1 text-xs font-bold"><span class="px-3 py-1.5 rounded-full bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep">Upcoming</span><span class="px-3 py-1.5">Given</span><span class="px-3 py-1.5">Received</span></div>
        <div data-list class="mt-3 space-y-2"></div>`,
      rows: [['🎂', "Mom's birthday", 'Every year · reminder in 5 days', '10 Dec', 'bg-cream-soft dark:bg-white/10'], ['💍', "Cousin's wedding", 'Only once · with a note', '↗ ₹2,100', 'bg-amber-light text-amber-ink dark:bg-amber-warm/20 dark:text-amber-glow'], ['🪔', 'Diwali family gift', 'Silver coin · from Uncle', '↙ Received', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'], ['🪢', 'Raksha Bandhan', 'Every year', 'Aug', 'bg-cream-soft dark:bg-white/10']],
      play(el) { const list = el.querySelector('[data-list]'); const R = SCREENS.gifts.rows; const draw = n => { list.innerHTML = R.slice(0, n).map(r => `<div class="rowin ${card} px-3 py-2.5 flex items-center justify-between gap-2"><span class="flex items-center gap-2.5"><span class="w-9 h-9 rounded-xl bg-cream dark:bg-ink-midnight grid place-items-center">${r[0]}</span><span><b class="block">${r[1]}</b><span class="text-xs text-ink-muted dark:text-slate-400">${r[2]}</span></span></span><span class="px-2 py-1 rounded-full text-xs font-bold whitespace-nowrap ${r[4]}">${r[3]}</span></div>`).join(''); };
        if (RM) return draw(4); draw(1); [2, 3, 4].forEach((n, i) => later(el, () => draw(n), 600 * (i + 1))); }
    },
    dues: {
      html: () => sbar() + appbar('To get &amp; to pay', 'To get ₹3,000') + `
        <div class="${card} p-4 space-y-2.5"><div class="flex justify-between font-bold"><span>Friend · lent ₹5,000</span><span data-left class="num text-emerald-700 dark:text-emerald-300">₹3,000 left</span></div>
          <div class="h-2.5 rounded-full bg-cream-soft dark:bg-white/10 overflow-hidden"><div data-bar class="h-full rounded-full bg-emerald-600 bar-fill dz-w40"></div></div>
          <div data-hist class="space-y-1 text-xs text-ink-muted dark:text-slate-400"></div>
          <div class="flex gap-2 pt-1"><button type="button" data-log class="flex-1 h-10 rounded-xl bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep text-xs font-bold">+ Log ₹1,000 back</button><button type="button" data-settle class="h-10 px-3 rounded-xl border border-cream-border dark:border-white/15 text-xs font-bold">Settle</button></div></div>
        <div class="${card} mt-3 px-4 py-3 flex justify-between text-xs"><span class="font-semibold">Settle · Write off</span><span class="text-ink-muted dark:text-slate-400">one tap each</span></div>`,
      bind(el) { let paid = 2000; const pays = [['2 Dec', 2000]]; const draw = () => { const left = 5000 - paid; el.querySelector('[data-bar]').style.width = paid / 50 + '%'; el.querySelector('[data-left]').textContent = left ? inr(left) + ' left' : '✓ Settled'; el.querySelector('[data-hist]').innerHTML = pays.slice(-4).map(p => `<div class="rowin flex justify-between"><span>Received back · ${p[0]}</span><b class="num">${inr(p[1])}</b></div>`).join(''); el.querySelectorAll('[data-log], [data-settle]').forEach(b => { b.disabled = !left; b.classList.toggle('opacity-50', !left); }); };
        const got = v => { v = Math.min(Math.round(v), 5000 - paid); if (v > 0) { paid += v; pays.push(['today', v]); draw(); } return v; };
        el._yt = got;
        el.querySelector('[data-log]').addEventListener('click', () => got(1000));
        el.querySelector('[data-settle]').addEventListener('click', () => got(5000 - paid)); draw(); },
      play() {}
    },
    todo: {
      html: () => sbar() + appbar('To-do', '🔍') + `
        <div data-drag class="v8-drag mx-4 flex gap-1.5 text-xs font-bold"><span class="v8-add px-3 py-1.5 rounded-full">+ List</span><span class="px-3 py-1.5 rounded-full bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep">Supermarket run</span><span class="px-3 py-1.5 rounded-full bg-cream-soft dark:bg-white/10">Home errands</span><span class="px-3 py-1.5 rounded-full bg-cream-soft dark:bg-white/10">Pharmacy</span><span class="px-3 py-1.5 rounded-full bg-cream-soft dark:bg-white/10">Festival prep</span></div>
        <div class="${card} mt-3 p-3"><div data-list class="space-y-1.5 dz-minh150"></div>
          <div class="mt-2 flex justify-between"><button type="button" data-clear class="h-9 px-3 rounded-lg text-xs font-bold text-amber-ink dark:text-amber-glow">Clear done</button></div></div>`,
      bind(el) { const base = () => [['Cooking oil 1 L', 0], ['Toor dal & spices', 0], ['Bath soap pack', 1], ['Detergent', 0]]; let items = base();
        const draw = () => { el.querySelector('[data-list]').innerHTML = items.length ? items.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="${!!t[1]}" class="w-full min-h-10 px-3 rounded-xl bg-cream dark:bg-ink-midnight border border-cream-border dark:border-white/10 flex items-center gap-2.5 text-left ${t[1] ? 'opacity-60' : ''}"><span class="w-5 h-5 rounded-full grid place-items-center text-[11px] shrink-0 ${t[1] ? 'bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep' : 'border-2 border-cream-border dark:border-white/25'}">${t[1] ? '✓' : ''}</span><span class="${t[1] ? 'line-through' : 'font-medium'}" data-t></span></button>`).join('') : '<p class="text-center text-ink-muted dark:text-slate-400 py-6">All clear!</p>'; el.querySelectorAll('[data-list] [data-t]').forEach((n, i) => { n.textContent = items[i][0]; }); };
        el._yt = t => { if (items.length >= 6) return false; items.push([t, 0]); draw(); return true; };
        el.querySelector('[data-list]').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const t = items[+b.dataset.i]; t[1] = t[1] ? 0 : 1; draw(); } });
        el.querySelector('[data-clear]').addEventListener('click', () => { items = items.filter(t => !t[1]); draw(); }); draw(); },
      play() {}
    },
    widget: {
      html: () => `<div class="absolute inset-0 dz-ink-grad"></div><div class="relative text-cream flex flex-col h-full">` + sbar() + `
        <div class="mx-4 mt-6 rounded-3xl bg-cream text-ink-deep p-4 shadow-lg"><div class="flex items-center justify-between gap-3">
          <button type="button" data-amt class="text-left"><span class="flex items-center gap-1.5 text-xs font-bold text-ink-muted"><span class="w-2 h-2 rounded-full bg-amber-warm"></span>Today</span><span class="block font-ui text-3xl font-extrabold num">₹340</span></button>
          <button type="button" data-add class="h-11 px-4 rounded-2xl bg-ink-deep text-cream font-bold text-sm">+ Add</button></div>
          <div class="mt-3 h-1.5 rounded-full bg-amber-warm"></div>
          <div data-hint class="mt-2 text-xs font-semibold text-ink-muted" aria-live="polite">Tap ₹340 or + Add</div></div>
        <div class="v8-file mx-4 mt-6"><span class="v8-file-ic" aria-hidden="true">💾</span><span><b>Backup saved</b><small>Settings › Backup and data › Export backup</small></span><span class="v8-file-ok" aria-hidden="true">✓</span></div>
        <div data-scwrap class="v8-sc">
          <div data-sc-menu class="v8-sc-menu" role="group" aria-label="DayZento shortcuts" hidden>
            <button type="button" data-sc-go="→ Shortcut: Add expense opens">➕ Add expense</button>
            <button type="button" data-sc-go="→ Shortcut: the camera opens to read a bill">📸 Scan bill</button>
            <button type="button" data-sc-go="→ Shortcut: a new to-do opens">☑️ New to-do</button></div>
          <button type="button" data-sc class="v8-sc-app" aria-expanded="false"><img src="img/favicon-96.png" alt="" width="48" height="48"><span>DayZento</span><small>Tap or hold</small></button></div>
        <div class="mt-auto m-4 flex justify-center"><button type="button" data-lock class="h-11 px-5 rounded-full bg-white/15 border border-white/20 text-sm font-bold">🔒 Test App Lock</button></div></div>
        <div data-curtain class="curtain absolute inset-0 bg-ink-midnight text-cream flex flex-col items-center justify-center text-center p-6 -translate-y-full z-10"><div class="text-3xl">🔒</div><div class="font-ui font-extrabold mt-2">DayZento is locked</div><div class="text-xs text-slate-400 mt-1">Hidden in recent apps · fingerprint or PIN</div><button type="button" data-unlock class="mt-5 h-11 px-5 rounded-full bg-amber-warm text-ink-deep text-sm font-bold">Unlock preview</button></div>`,
      bind(el) { const h = el.querySelector('[data-hint]'), c = el.querySelector('[data-curtain]');
        el.querySelector('[data-amt]').addEventListener('click', () => h.textContent = '→ Opens Summary with Today filter on');
        el.querySelector('[data-add]').addEventListener('click', () => h.textContent = '→ Opens Add Expense straight away');
        /* App icon shortcuts: a tap or a long press on the icon opens the menu; choosing one says what opens. */
        const sc = el.querySelector('[data-sc]'), menu = el.querySelector('[data-sc-menu]');
        const show = open => { menu.hidden = !open; sc.setAttribute('aria-expanded', String(open)); };
        sc.addEventListener('click', () => show(menu.hidden));
        sc.addEventListener('contextmenu', e => { e.preventDefault(); show(true); });
        menu.querySelectorAll('[data-sc-go]').forEach(b => b.addEventListener('click', () => { h.textContent = b.dataset.scGo; show(false); }));
        el.querySelector('[data-lock]').addEventListener('click', () => c.classList.remove('-translate-y-full'));
        el.querySelector('[data-unlock]').addEventListener('click', () => c.classList.add('-translate-y-full')); },
      play() {}
    }
  };
  const kept = {};
  const mount = (el, key, fresh) => {
    clearT(el);
    const tourEl = el.id === 'tourScr', old = el.dataset.key;
    if (tourEl && old && old !== key) { const f = document.createDocumentFragment(); f.append(...el.childNodes); kept[old] = { f, yt: el._yt, ty: el._ty, n: el._n }; }
    const back = tourEl && !fresh && kept[key]; delete kept[key];
    if (back) { el.replaceChildren(back.f); el._yt = back.yt; el._ty = back.ty; el._n = back.n; el.dataset.key = key; return; }
    el._yt = null; el._ty = null; el.innerHTML = SCREENS[key].html(); el.dataset.key = key; SCREENS[key].bind && SCREENS[key].bind(el); SCREENS[key].play(el); el.onpointerdown = el.onfocusin = () => clearT(el); };

  /* Steps */
  /* v8 point 11: short lines with icons, each taken from that step's own text. */
  const PTS = {
    calc: [['➕', 'Add or subtract inside the amount box'], ['🧮', 'No jumping to a calculator app'], ['✅', 'Save one clean total']],
    item: [['🧾', 'Many items under one expense'], ['🔍', 'Each item searchable later'], ['✍️', 'Plain text, no forms']],
    quick: [['⚡', 'Daily repeats as one-tap pills on Home'], ['📸', 'Point the camera at a paper receipt'], ['📱', 'The total is read on your phone']],
    pace: [['📊', 'Monthly pace bar and Safe to Spend'], ['🗓️', 'Your last 7 days'], ['🔔', 'A heads-up at 80% and 100%']],
    gifts: [['🎁', 'Cash or items, given and received'], ['💍', 'Weddings, Diwali, Raksha Bandhan, birthdays'], ['⏰', 'Every year or Only once reminders']],
    dues: [['🤝', 'Lent and borrowed, apart from spending'], ['🧮', 'Log part payments'], ['✅', 'Settle or Write off']],
    todo: [['🛒', 'Separate lists for each kind of errand'], ['🔍', 'Search and tick off'], ['🧹', 'Clear done items in one tap']],
    widget: [['📲', 'Widget: today\'s spend and + Add'], ['👆', 'Hold the app icon: Add expense, Scan bill, New to-do'], ['🔒', 'App Lock before you hand over the phone'], ['💾', 'Back up to a file or Excel']]
  };
  const STEPS = [
    ['calc', 'f-calc', '01 · Built-in Math', 'Built-in + calculator', 'Add or subtract right inside the amount box. No jumping to a calculator app and typing the total twice.', 'Type <b>140 + 85 + 60</b> for three quick stall buys and save one clean total.'],
    ['item', 'f-item', '02 · Itemized Bills', 'Plain-text itemized entries', 'Keep potatoes, tomatoes, watermelon and mangoes under one expense instead of four separate ones.', '<b>Potatoes ₹40, Tomatoes ₹60, Watermelon ₹80, Mangoes ₹180</b> become one Vegetables &amp; Fruits entry of ₹360, searchable later.'],
    ['quick', 'f-quick', '03 · Zero Typing', '1-tap Quick Add &amp; bill scan', 'Save daily repeat buys as Quick Add pills on Home, or point the camera at a paper receipt and read its total on your phone.', 'Tap <b>Milk ₹95</b> every morning in one second, or scan a supermarket or pharmacy receipt without typing a digit.'],
    ['pace', 'f-pace', '04 · Smart Pace', 'Safe to Spend &amp; 80%/100% alerts', 'A monthly pace bar, a live Safe to Spend figure, your last 7 days, and a gentle heads-up before a category runs out.', 'Set <b>₹6,000</b> for Groceries: a nudge at 80% (₹4,800 spent) and again at 100%.'],
    ['gifts', 'f-gifts', '05 · Thoughtful', 'Gifts &amp; occasions', 'Log cash or items given and received for weddings, Diwali, Raksha Bandhan and birthdays, with Every year or Only once reminders.', 'See in seconds what you gave at a cousin\'s wedding, or what came in at Diwali last year.'],
    ['dues', 'f-dues', '06 · Clean Ledgers', 'To get &amp; to pay', 'Money lent or borrowed stays apart from your spending. Log part payments, watch the balance update, then Settle or Write off.', 'Lent <b>₹5,000</b>, got ₹2,000 back on 2 Dec. Each tap logs ₹1,000 more until it\'s settled.'],
    ['todo', 'f-todo', '07 · Daily Lists', 'Categorized to-do lists', 'Separate lists for supermarket runs and home errands, with search, tick-off and one-tap cleanup of done items.', '<b>Supermarket run</b> for oil, dal and soap; <b>Home errands</b> for the gas cylinder and electrician.'],
    ['widget', 'f-widget', '08 · Privacy &amp; Control', 'Widget, shortcuts, app lock &amp; backups', 'Tap today\'s spend on the widget to open Today\'s summary, or + to add straight away. Hold the app icon for Add expense, Scan bill or New to-do. Lock the app before handing over your phone. Back up to a local file or Excel whenever you like.', 'Tap <b>+ Add</b> on the widget to jump into Add Expense, or turn on App Lock before lending your phone.']
  ];
  /* Until the app has its Home widget (html.no-widget, set by WIDGET in tools/build.mjs), step 8 is app lock and
     backups only. It keeps the key and id "widget", so links and the Your turn box still find it. */
  if (root.classList.contains('no-widget')) {
    PTS.widget = PTS.widget.slice(2);
    STEPS[7] = ['widget', 'f-widget', '08 · Privacy &amp; Control', 'App lock &amp; backups', 'Lock the app before handing over your phone. Back up to a local file or Excel whenever you like.', 'Turn on App Lock before lending your phone, and export a backup before you change phones.'];
    const full = SCREENS.widget.html;
    SCREENS.widget.html = () => {
      const t = document.createElement('template'); t.innerHTML = full();
      t.content.querySelector('[data-scwrap]').remove(); // The shortcuts came with the widget (1.0.2).
      t.content.querySelector('[data-amt]').closest('.rounded-3xl').innerHTML = `<b class="block font-ui font-extrabold">Backup and data</b>
        <div class="flex gap-2 mt-3"><button type="button" data-bk="Backup saved to a file you choose ✓" class="flex-1 h-10 rounded-xl bg-ink-deep text-cream text-xs font-bold">Export backup</button><button type="button" data-bk="Excel file saved ✓" class="flex-1 h-10 rounded-xl border border-cream-border text-xs font-bold">Export to Excel</button></div>
        <div data-hint class="mt-2 text-xs font-semibold text-ink-muted" aria-live="polite">Your data stays yours</div>`;
      return t.innerHTML;
    };
    SCREENS.widget.bind = el => { const h = el.querySelector('[data-hint]'), c = el.querySelector('[data-curtain]');
      el.querySelectorAll('[data-bk]').forEach(b => b.addEventListener('click', () => { h.textContent = b.dataset.bk; }));
      el.querySelector('[data-lock]').addEventListener('click', () => c.classList.remove('-translate-y-full'));
      el.querySelector('[data-unlock]').addEventListener('click', () => c.classList.add('-translate-y-full')); };
  }
  $('steps').innerHTML = STEPS.map(s => `
    <li id="${s[1]}" data-step="${s[0]}" class="step scroll-mt-24 lg:min-h-[78vh] lg:flex lg:items-center">
      <article class="w-full rounded-[28px] bg-white dark:bg-ink-deep border border-cream-border dark:border-white/10 p-6 sm:p-7 lg:border-transparent lg:bg-transparent lg:dark:bg-transparent lg:p-0 transition-colors">
        <span class="badge inline-flex px-3 py-1 rounded-full bg-amber-light dark:bg-white/10 text-amber-ink dark:text-amber-glow text-[13px] font-bold transition-colors">${s[2]}</span>
        <h3 class="mt-3 font-ui text-2xl sm:text-3xl font-extrabold text-ink-deep dark:text-white">${s[3]}</h3>
        <ul class="v8-pts">${PTS[s[0]].map(([i, t]) => `<li><span aria-hidden="true">${i}</span><span>${t}</span></li>`).join('')}</ul>
        <p data-eg class="v8-yt-p"><strong class="text-ink-deep dark:text-white">e.g.</strong> ${s[5]}</p>
        <button type="button" data-replay class="mt-3 h-10 px-3 -ml-3 rounded-xl text-sm font-semibold text-amber-ink dark:text-amber-glow hover:underline" aria-label="Reset this phone">↻ Reset</button>
        <div class="lg:hidden mt-5 flex justify-center"><div class="phone sm"><div class="scr" data-mscr></div></div></div>
      </article>
    </li>`).join('');

  const desk = matchMedia('(min-width: 1024px)');
  const tour = $('tourScr');
  const steps = [...document.querySelectorAll('.step')];
  const activate = li => {
    const key = li.dataset.step;
    steps.forEach(s => s.dataset.active = s === li);
    if (tour.dataset.key !== key) mount(tour, key);
  };
  /* Desktop: the step whose text sits nearest the middle of the screen drives the phone */
  const pick = () => {
    if (!desk.matches) return;
    const mid = innerHeight / 2; let best = null, bd = Infinity;
    steps.forEach(s => { const r = s.querySelector('article').getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = s; } });
    if (best && best.dataset.active !== 'true') activate(best);
  };
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; pick(); }); } }, { passive: true });
  addEventListener('resize', pick);
  const seen = new WeakSet();
  const ioM = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !desk.matches && !seen.has(e.target)) { seen.add(e.target); mount(e.target.querySelector('[data-mscr]'), e.target.dataset.step); } }), { threshold: .25 });
  steps.forEach(s => ioM.observe(s));
  activate(steps[0]); pick();
  steps.forEach(s => s.querySelector('[data-replay]').addEventListener('click', () => { if (desk.matches) { activate(s); mount(tour, s.dataset.step, true); } else { seen.add(s); mount(s.querySelector('[data-mscr]'), s.dataset.step, true); } }));
  /* P2S9-3j: the phone a step drives. Wide screens: the one tour phone, switched to that step.
     Phones: the step's own phone, drawn if it is not yet. A demo still running stops. */
  const screenFor = s => { const k = s.dataset.step; let el; if (desk.matches) { activate(s); el = tour; } else { el = s.querySelector('[data-mscr]'); if (el.dataset.key !== k) { seen.add(s); mount(el, k); } } clearT(el); return el; };
  /* P2S9-3j: the Your turn boxes in v8.js reach the phones only through this. */
  window.V8T = { screenFor, S: SCREENS };

  /* Hero: its Quick Add card is run by v8.js (point 10), so there is no hero script here. */

  /* Investment estimator */
  let mode = 'monthly';
  const amt = $('cAmt'), yrs = $('cYrs'), rate = $('cRate');
  const calc = () => { const P = +amt.value, y = +yrs.value, r = +rate.value; $('cAmtOut').textContent = inr(P); $('cYrsOut').textContent = y + (y === 1 ? ' yr' : ' yrs'); $('cRateOut').textContent = r + '%';
    let inv, tot; if (mode === 'monthly') { const n = y * 12, m = r / 1200; inv = P * n; tot = m ? P * ((Math.pow(1 + m, n) - 1) / m) * (1 + m) : inv; } else { inv = P; tot = P * Math.pow(1 + r / 100, y); }
    const ip = Math.max(8, Math.min(92, Math.round(inv / tot * 100))); $('cTotal').textContent = inr(tot); $('cInv').textContent = inr(inv); $('cGain').textContent = inr(Math.max(0, tot - inv)); $('cBarInv').style.width = ip + '%'; $('cBarGain').style.width = (100 - ip) + '%'; };
  const SON = 'bg-ink-deep text-cream dark:bg-amber-warm dark:text-ink-deep', SOFF = 'text-ink-muted dark:text-slate-300';
  const setMode = m => { mode = m; const mo = m === 'monthly'; $('cMonthly').setAttribute('aria-pressed', mo); $('cOnce').setAttribute('aria-pressed', !mo);
    [[$('cMonthly'), mo], [$('cOnce'), !mo]].forEach(([b, on]) => { b.classList.remove(...(on ? SOFF : SON).split(' ')); b.classList.add(...(on ? SON : SOFF).split(' ')); });
    Object.assign(amt, mo ? { min: 500, max: 50000, step: 500 } : { min: 5000, max: 500000, step: 5000 }); amt.value = mo ? 5000 : 100000; $('cAmtLabel').textContent = mo ? 'Amount a month' : 'One-time amount'; calc(); };
  $('cMonthly').addEventListener('click', () => setMode('monthly')); $('cOnce').addEventListener('click', () => setMode('once'));
  [amt, yrs, rate].forEach(i => i.addEventListener('input', calc)); setMode('monthly');

  /* Airplane toggle */
  let plane = false;
  $('planeBtn').addEventListener('click', () => { plane = !plane; $('planeBtn').setAttribute('aria-pressed', plane); $('planeText').textContent = plane ? 'Airplane Mode: ON' : 'Test Airplane Mode: OFF'; document.querySelectorAll('.plane').forEach(b => b.textContent = plane ? '✓ Works offline' : 'Ready'); });

  /* Back to top */
  const top = $('toTop');
  const showTop = () => { const s = scrollY > 600; top.classList.toggle('opacity-0', !s); top.classList.toggle('pointer-events-none', !s); top.classList.toggle('translate-y-3', !s); };
  addEventListener('scroll', showTop, { passive: true }); top.addEventListener('click', () => scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' })); showTop();

  /* Offline: keep the site on the phone after the first visit (works on dayzento.com, not inside previews) */
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {}));
  }
  }
