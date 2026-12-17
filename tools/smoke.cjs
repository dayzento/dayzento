// jsdom smoke test of the built DayZento site (P2S9-4b; rewritten from P2S9-4's "Checked" line).
// Usage: node smoke.cjs <docs folder> <soon|test|live>
const { JSDOM, VirtualConsole } = require('C:/Users/gandh/AppData/Local/Temp/claude/s/458035851698/scratchpad/domtest/node_modules/jsdom');
const fs = require('fs'), path = require('path');
const [DOCS, STATE] = process.argv.slice(2);
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

/** Loads a built page with its local scripts inlined in order, at the given width. */
function load(file, width) {
  let html = fs.readFileSync(path.join(DOCS, file), 'utf8');
  html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, s) => `<script>${fs.readFileSync(path.join(DOCS, s.replace(/^\//, '')), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Not implemented|Could not parse CSS/.test(e.message)) errors.push(e.message); });
  vc.on('error', e => errors.push(String(e)));
  const dom = new JSDOM(html, {
    url: 'https://dayzento.com/' + (file === 'index.html' ? '' : file), runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      Object.defineProperty(w, 'innerWidth', { value: width, configurable: true });
      w.matchMedia = q => ({ matches: /min-width:\s*(\d+)/.test(q) ? width >= +q.match(/(\d+)/)[1] : /max-width:\s*(\d+)/.test(q) ? width <= +q.match(/(\d+)/)[1] : false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
      const noop = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 10 }) : () => {}, set: () => true });
      w.HTMLCanvasElement.prototype.getContext = () => noop;
    },
  });
  return { dom, w: dom.window, d: dom.window.document, errors };
}

for (const width of [1280, 390]) {
  const tag = `${STATE} ${width}px`;
  // index.html
  const { w, d, errors } = load('index.html', width);
  ok(!errors.length, `${tag} index: script errors ${errors.join(' | ')}`);
  ok(d.documentElement.classList.contains('st-' + STATE), `${tag} index: no st-${STATE}`);
  for (const other of ['soon', 'test', 'live'].filter(s => s !== STATE)) ok(!d.querySelector(`[data-${other}]`), `${tag} index: data-${other} left`);
  // Every in-page link has its target (the soon page has no #join or #get to go to).
  for (const a of d.querySelectorAll('a[href^="#"]')) ok(d.getElementById(a.getAttribute('href').slice(1)), `${tag} index: link to missing ${a.getAttribute('href')}`);
  if (STATE === 'soon') ok(!d.getElementById('join') && !d.getElementById('get') && !d.querySelector('a[href*="play.google.com"]'), `${tag} index: a join, get or Google Play link in the soon state`);
  // The closed test's three links, in step order (P2S9-6b); Ronak's links are in the app repo, 2026-12-18_p2s10_1g.md section 4.
  if (STATE === 'test') ok([...d.querySelectorAll('#join a[data-join-link]')].map(a => a.href).join(' ') ===
    'https://groups.google.com/g/dayzento-testers https://play.google.com/apps/testing/com.dayzento.app https://play.google.com/store/apps/details?id=com.dayzento.app',
    `${tag} index: the Join links are wrong or out of order`);
  if (d.documentElement.classList.contains('no-widget')) {
    const vis = d.body.cloneNode(true); vis.querySelectorAll('script').forEach(s => s.remove());
    ok(!/widget/i.test(vis.textContent), `${tag} index: the widget is named but the app has none`);
  }
  ok(/Check your Spam folder/.test(d.getElementById('faq').textContent), `${tag} index: no Spam folder line in the FAQs`);
  ok(d.querySelector(`[data-${STATE}]`), `${tag} index: no data-${STATE} lines`);
  ok(d.querySelector('.v8-filter') && d.querySelectorAll('summary span').length > 0, `${tag} index: v8.js did not run (no summary spans)`);
  const dark = d.documentElement.classList.contains('dark');
  d.getElementById('themeBtn').click();
  ok(d.documentElement.classList.contains('dark') !== dark, `${tag} index: theme did not toggle`);
  if (STATE === 'live') ok(d.querySelector('#qr svg'), `${tag} index: QR not drawn`);
  else ok(!d.getElementById('qr'), `${tag} index: QR left in test state`);
  const q = d.getElementById('v8q'), all = [...d.querySelectorAll('#faq details')];
  q.value = 'install'; q.dispatchEvent(new w.Event('input', { bubbles: true }));
  const shown = all.filter(x => !x.hidden && x.style.display !== 'none');
  ok(all.length > 3 && shown.length > 0 && shown.length < all.length, `${tag} index: FAQ filter (${shown.length} of ${all.length})`);
  w.close();
  // play.html: the game starts and ends
  const p = load('play.html', width);
  ok(!p.errors.length, `${tag} play: script errors ${p.errors.join(' | ')}`);
  p.d.getElementById('go').click();
  ok(p.d.getElementById('ov').classList.contains('hidden'), `${tag} play: game did not start`);
  p.w.close();
  for (const f of ['offline.html', '404.html', 'privacy.html', 'terms.html'].filter(f => fs.existsSync(path.join(DOCS, f)))) {
    const o = load(f, width);
    ok(!o.errors.length, `${tag} ${f}: script errors ${o.errors.join(' | ')}`);
    ok(o.d.querySelector('h1'), `${tag} ${f}: no h1`);
    o.w.close();
  }
}
console.log(fails ? `${fails} failed (${STATE})` : `all passed (${STATE})`);
process.exit(fails ? 1 : 0);
