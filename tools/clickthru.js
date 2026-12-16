/* Click-through of the home page in a real browser (P2S9-4c), loaded only by tools/csp-check.cjs --click,
   which adds it to index.html as served (never to docs/). For each of the eight feature steps: ↻ Reset, fill and
   submit every "Your turn" box, then tap every button on that step's phone; then the four occasion tabs, the
   calculator tabs and the theme button. Reports by console.log lines starting "CT ", which csp-check reads. */
(() => {
  const log = m => console.log('CT ' + m);
  let errs = 0;
  addEventListener('error', e => { errs++; log('ERR ' + e.message); });
  addEventListener('securitypolicyviolation', e => { errs++; log('CSP ' + e.violatedDirective + ' ' + e.blockedURI); });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const value = i => i.type === 'password' ? '1234' : i.inputMode === 'numeric' ? '500' : /\+/.test(i.placeholder) ? '140+85+60' : 'Tomato 60';
  addEventListener('load', async () => {
    try {
      const T = window.V8T, steps = [...document.querySelectorAll('#steps .step')];
      if (!T || steps.length !== 8) { errs++; log(`ERR V8T ${!!T}, steps ${steps.length}`); }
      for (const s of steps) {
        const k = s.dataset.step;
        s.querySelector('[data-replay]').click(); await wait(50);
        const scr = T.screenFor(s);
        if (!scr || !scr.textContent.trim()) { errs++; log(`ERR ${k}: phone empty after Reset`); continue; }
        let forms = 0;
        for (const f of s.querySelectorAll('form.v8-yt-f')) {
          for (const b of f.querySelectorAll('button[type=submit]')) {
            f.querySelectorAll('input').forEach(i => { i.value = value(i); i.dispatchEvent(new Event('input')); });
            f.requestSubmit(b); forms++; await wait(30);
          }
        }
        const out = s.querySelector('.v8-yt-o');
        let taps = 0;
        for (const b of [...T.screenFor(s).querySelectorAll('button')]) { if (b.isConnected && !b.disabled) { b.click(); taps++; await wait(10); } }
        log(`ok ${k}: ${forms} submits, ${taps} phone taps, says "${out ? out.textContent.slice(0, 50) : ''}"`);
      }
      for (const t of document.querySelectorAll('[role=tab]')) { t.click(); await wait(10); }
      document.getElementById('themeBtn').click();
      log(`ok tabs and theme; location ${location.pathname}${location.search}`);
    } catch (e) { errs++; log('ERR ' + e.message); }
    log(`done ${innerWidth}px, ${errs} errors`);
  });
})();
