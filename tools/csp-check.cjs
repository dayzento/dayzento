// Real-browser check of the built site's Content Security Policy (P2S9-4c). jsdom ignores CSP, so this
// serves docs/ on 127.0.0.1 only (this computer; no firewall prompt) and opens each page in headless Brave,
// failing on any CSP violation or uncaught script error in the browser's console log.
// Usage: node tools/csp-check.cjs [docs folder]
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');
const ROOT = path.resolve(process.argv[2] || 'docs');
const BRAVE = 'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
const PAGES = ['', 'play', 'offline.html', 'privacy', 'terms', 'no-such-page'];
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', ico: 'image/x-icon', woff2: 'font/woff2' };

/** Serves a file from ROOT the way GitHub Pages does: /x finds x.html; a missing file gets 404.html. */
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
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
    for (const p of PAGES) {
      const log = path.join(profile, 'log.txt');
      // Brave runs async to this process, so the server keeps answering while it loads the page.
      await new Promise(done => execFile(BRAVE, ['--headless=new', '--disable-gpu', '--no-first-run',
        `--user-data-dir=${profile}`, '--enable-logging=stderr', '--v=0', '--virtual-time-budget=4000', '--dump-dom',
        `http://127.0.0.1:${port}/${p}`], { timeout: 60000, maxBuffer: 1 << 24 }, (err, out, errOut) => { fs.writeFileSync(log, errOut || ''); done(); }));
      const bad = fs.readFileSync(log, 'utf8').split('\n').filter(l => /Content Security Policy|Uncaught/.test(l));
      if (bad.length) { fails++; console.log(`FAIL /${p}\n  ${bad.join('\n  ')}`); } else console.log(`ok   /${p}`);
    }
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
    console.log(fails ? `${fails} pages failed` : 'CSP check passed');
    process.exit(fails ? 1 : 0);
  })();
});
