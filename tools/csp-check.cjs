// Real-browser check of the built site's Content Security Policy (P2S9-4c). jsdom ignores CSP, so this
// serves docs/ on 127.0.0.1 only (this computer; no firewall prompt) and opens each page in headless Brave,
// failing on any CSP violation or uncaught script error in the browser's console log.
// Usage: node tools/csp-check.cjs [docs folder] [--click]
//   --click  also runs tools/clickthru.js on the home page (added to the page as served, not to docs/),
//            at 1280 and 390 px wide, and fails unless it reports "done ... 0 errors".
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');
const args = process.argv.slice(2), CLICK = args.includes('--click');
const ROOT = path.resolve(args.find(a => !a.startsWith('--')) || 'docs');
const CT = path.join(__dirname, 'clickthru.js');
const BRAVE = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
const PAGES = ['', 'play', 'offline.html', 'privacy', 'terms', 'no-such-page'];
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2' };

/** Serves a file from ROOT the way GitHub Pages does: /x finds x.html; a missing file gets 404.html. */
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/__ct.js') { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(CT)); }
  if (p === '/' && req.url.includes('ct=1')) {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</body>', '<script src="/__ct.js"></script>\n</body>'));
  }
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(400); return res.end(); }
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404, { 'content-type': 'text/html' }); return res.end(fs.readFileSync(path.join(ROOT, '404.html'))); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'dz-csp-'));
  let fails = 0;
  (async () => {
    /** Opens one address in headless Brave at a width; returns the console lines of its log. */
    const open = (url, width, budget) => new Promise(done => execFile(BRAVE, ['--headless=new', '--disable-gpu', '--no-first-run',
      `--user-data-dir=${profile}`, '--enable-logging=stderr', '--v=0', `--window-size=${width},900`, `--virtual-time-budget=${budget}`,
      '--dump-dom', url], { timeout: 90000, maxBuffer: 1 << 24 }, (err, out, errOut) => done(String(errOut || '').split('\n'))));
    // Brave runs async to this process, so the server keeps answering while it loads the page.
    for (const p of PAGES) {
      const bad = (await open(`http://127.0.0.1:${port}/${p}`, 1280, 4000)).filter(l => /Content Security Policy|Uncaught/.test(l));
      if (bad.length) { fails++; console.log(`FAIL /${p}\n  ${bad.join('\n  ')}`); } else console.log(`ok   /${p}`);
    }
    for (const width of CLICK ? [1280, 390] : []) {
      const lines = await open(`http://127.0.0.1:${port}/?ct=1`, width, 20000);
      const ct = lines.filter(l => /"CT /.test(l)).map(l => l.match(/"CT (.*?)", source/)?.[1] || l);
      const bad = lines.filter(l => /Content Security Policy|Uncaught/.test(l));
      ct.forEach(l => console.log(`  ${width}px ${l}`));
      if (bad.length || !ct.some(l => /^done .* 0 errors$/.test(l))) { fails++; console.log(`FAIL click-through ${width}px\n  ${bad.join('\n  ')}`); }
      else console.log(`ok   click-through ${width}px`);
    }
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
    console.log(fails ? `${fails} pages failed` : 'CSP check passed');
    process.exit(fails ? 1 : 0);
  })();
});
