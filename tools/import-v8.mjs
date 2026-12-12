// One-time import of the locked website v8 (P2S9-4, 13 Dec 2026). Run once: node tools/import-v8.mjs
// Reads the built v8 page of the mockup (decisions.md "Website v8 locked", mockup version 1797071322-9f36)
// and writes the clean sources in src/. From then on src/ is the source and is edited directly;
// this script stays only as the record of how the clean page was made. It refuses to overwrite src/index.html.
// Every change below must match exactly once, and the page's visible text must come out equal to v8's
// minus the draft banner, so the locked content cannot drift.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOCK = 'C:/dev/_DayZento Data/Website/P2S9-3 mockup';
const read = p => readFileSync(p, 'utf8');
const SRC = join(ROOT, 'src');
if (existsSync(join(SRC, 'index.html'))) throw new Error('src/index.html exists: the import has run already');

const v8 = read(join(MOCK, 'out', 'v8.html'));
let page = v8;

/** Replaces oldText, which must occur exactly once, by newText. */
function once(oldText, newText) {
  const n = page.split(oldText).length - 1;
  if (n !== 1) throw new Error(`expected 1 match, found ${n}: ${oldText.slice(0, 90)}`);
  page = page.replace(oldText, () => newText);
}
/** Cuts the text from `from` up to and including `to` (each once) and returns it. */
function cut(from, to) {
  const a = page.indexOf(from), b = page.indexOf(to, a);
  if (a < 0 || b < 0 || page.indexOf(from, a + 1) >= 0) throw new Error(`cut: ${from.slice(0, 60)}`);
  const piece = page.slice(a, b + to.length);
  page = page.slice(0, a) + page.slice(b + to.length);
  return piece;
}

// 1. Mockup-only parts: the search note for the review tool, the review pill's CSS and script,
//    the pill's launch-state script (the build sets html.st-test or html.st-live) and the draft banner.
const search = page.match(/  <meta name="claude:search"[^\n]*\n/)[0];
once(search, '');
once('  <!-- MOCKUP ONLY: review pill styles and the launch state from the pill (real site: LAUNCH_STATE sets the class) -->\n  <link rel="stylesheet" href="review.css" />\n', '');
const state = page.match(/  <script>\(function\(\)\{var s='test';try\{s=localStorage\.getItem\('dz_mock_state'\)[^\n]*\n/)[0];
once(state, '');
const banner = page.match(/<div class="rv-banner">[^\n]*\n/)[0];
once(banner, '');
once('  <script src="review.js"></script>\n', '');

// 2. Icons from the brand files (brand/web, byte-equal to the Coming soon page's assets) and the share image:
//    feature graphic G7 (Play upload, 1024 x 500) in place of the old og.png (decisions.md "Play graphics" 1).
const icon = page.match(/  <link rel="icon" type="image\/svg\+xml" href="data:[^\n]*\n/)[0];
once(icon, '  <link rel="icon" href="img/favicon.svg" type="image/svg+xml" />\n  <link rel="icon" href="img/favicon.ico" sizes="any" />\n');
once('<link rel="apple-touch-icon" href="icon-180.png" />', '<link rel="apple-touch-icon" href="img/apple-touch-icon.png" />');
once('<meta property="og:image" content="https://dayzento.com/og.png" />', '<meta property="og:image" content="https://dayzento.com/img/og.png" />');
once('<meta property="og:image:width" content="1200" />', '<meta property="og:image:width" content="1024" />');
once('<meta property="og:image:height" content="630" />', '<meta property="og:image:height" content="500" />\n  <meta property="og:image:alt" content="DayZento: Your home, all in one app." />');
once('"image":"https://dayzento.com/og.png"', '"image":"https://dayzento.com/img/og.png"');

// 3. CSS, in the same cascade order as v8: additions, v8.css, Tailwind, then the page's own head style.
//    site.css = site-add.css (real-site additions) + the v7.css rules v8 still uses (v8.css names them, so
//    their v7- names stay). page.css = v8's inline <style>.
const headStyle = cut('  <style>\n    body{font-family', '  </style>\n');
once('  <link rel="stylesheet" href="fonts/fonts.css" />\n  <link rel="stylesheet" href="site-add.css" />\n  <link rel="stylesheet" href="v7.css" />\n  <link rel="stylesheet" href="v8.css" />\n',
  '  <link rel="stylesheet" href="fonts/fonts.css" />\n  <link rel="stylesheet" href="css/site.css" />\n  <link rel="stylesheet" href="css/v8.css" />\n');
once('  <link rel="stylesheet" href="tw.css" />\n', '  <link rel="stylesheet" href="css/tw.css" />\n  <link rel="stylesheet" href="css/page.css" />\n');
const v7 = read(join(MOCK, 'out', 'v7.css')).split('\n');
const v7Used = [v7[4], ...v7.slice(24, 39)]; // lines 5 and 25 to 39: .v7-h1, .v7-cur, .v7-wrap, .v7-cur-list
if (!v7Used[0].includes('.v7-h1') || !v7Used[1].startsWith('.v7-cur{') || !v7Used.at(-1).includes('.v7-cur-list span')) throw new Error('v7.css lines moved');
const siteAdd = read(join(MOCK, 'out', 'site-add.css')).replace(/^\/\*[^*]*\*\/\n/, '');
writeFileSync(join(SRC, 'css', 'site.css'),
  '/* DayZento website: rules outside the compiled Tailwind (P2S9-4, from mockup v8). Loaded before v8.css and tw.css. */\n' +
  siteAdd.trimEnd() + '\n\n/* From draft v7, still used by v8: the narrow-phone heading and the "Your currency" strip (v8.css adjusts it). */\n' +
  v7Used.join('\n') + '\n');
const css = headStyle.replace('  <style>\n', '').replace('  </style>\n', '').split('\n').map(l => l.replace(/^    /, '')).join('\n');
writeFileSync(join(SRC, 'css', 'page.css'), "/* DayZento website: the page's own rules (P2S9-4, v8's head style). Loaded after tw.css, as in v8. */\n" + css);

// 4. Scripts: v8's inline page script becomes js/site.js, so a strict CSP can be used; the small
//    dark-mode script before first paint stays inline (its hash goes in the CSP).
const body = cut('  <script>\n', '\n  </script>\n');
once('  <script src="qrcode.js"></script>\n', '  <script src="js/qrcode.js"></script>\n  <script src="js/site.js"></script>\n');
once('  <script src="v8.js"></script>\n', '  <script src="js/v8.js"></script>\n');
const js = body.replace(/^  <script>\n/, '').replace(/\n  <\/script>\n$/, '\n');
writeFileSync(join(SRC, 'js', 'site.js'), '/* DayZento website page script (P2S9-4, v8\'s inline script moved to a file). Loaded after qrcode.js, before v8.js. */\n' + js);

// 5. Proof: the visible text equals v8's minus the banner, and no mockup tie is left.
const text = h => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
if (text(page) !== text(v8.replace(banner, ''))) throw new Error('visible text differs from v8');
for (const bad of ['review.css', 'review.js', 'rv-', 'dz_mock', 'claude:search', 'v4.html', 'v6', 'v7.html', 'Draft']) if (page.includes(bad)) throw new Error(`mockup tie left: ${bad}`);
writeFileSync(join(SRC, 'index.html'), page);
console.log('imported: src/index.html', page.length, 'bytes; site.js', js.length, '; page.css', css.length);
