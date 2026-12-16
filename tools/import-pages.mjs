// One-time import of the game page and the offline page from the locked v8 mockup (P2S9-4b, 13 Dec 2026).
// Run once: node tools/import-pages.mjs. Reads the mockup's built out/play.html and out/offline.html
// (decisions.md "Website v8 locked", mockup version 1797071322-9f36) and writes src/play.html,
// src/js/play.js, src/css/play.css and src/offline.html. From then on src/ is the source and is edited
// directly; this script stays only as the record, like import-v8.mjs, and refuses to overwrite.
// Every change must match exactly once; the visible text and the game code are carried across unchanged.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOCK = 'C:/dev/_DayZento Data/Website/P2S9-3 mockup/out';
const SRC = join(ROOT, 'src');
const read = p => readFileSync(p, 'utf8');
for (const f of ['play.html', 'js/play.js', 'css/play.css', 'offline.html'])
  if (existsSync(join(SRC, f))) throw new Error(`src/${f} exists: the import has run already`);

/** Replaces oldText in page, which must occur exactly once, by newText. */
function once(name, page, oldText, newText) {
  const n = page.split(oldText).length - 1;
  if (n !== 1) throw new Error(`${name}: expected 1 match, found ${n}: ${oldText.slice(0, 90)}`);
  return page.replace(oldText, () => newText);
}
/** The text between `from` and `to` (each once), without them. */
function between(name, page, from, to) {
  const a = page.indexOf(from), b = page.indexOf(to, a + from.length);
  if (a < 0 || b < 0 || page.indexOf(from, a + 1) >= 0) throw new Error(`${name}: ${from.slice(0, 60)} not found once`);
  return page.slice(a + from.length, b);
}

/* ---------- play.html ---------- */
let play = read(join(MOCK, 'play.html'));
// 1. The page's own style becomes css/play.css (strict CSP: no inline style).
const style = between('play', play, '  <style>', '</style>\n');
// 2. The game script becomes js/play.js (strict CSP: no inline script).
const game = between('play', play, '  <script>\n', '  </script>\n');
// 3. A new head: brand icons and the share image from img/ (as index.html), css/ paths, no mockup parts
//    (review.css, the pill's launch-state script; the build marks <html> with the state).
const head = between('play', play, '<head>\n', '</head>\n');
for (const tie of ['review.css', "dz_mock_state", 'site-add.css', 'tw.css', 'fonts/fonts.css'])
  if (!head.includes(tie)) throw new Error(`play: head has no ${tie}; the mockup changed`);
play = once('play', play, head, `  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Offline Game — DayZento</title>
  <meta name="description" content="Catch household entries and dodge late fees and impulse buys. Works with zero internet, like DayZento." />
  <link rel="canonical" href="https://dayzento.com/play" />
  <meta name="theme-color" content="#111924" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="DayZento" />
  <meta property="og:title" content="DayZento Offline Game" />
  <meta property="og:description" content="Catch household entries and dodge late fees and impulse buys. Works with zero internet, like DayZento." />
  <meta property="og:url" content="https://dayzento.com/play" />
  <meta property="og:image" content="https://dayzento.com/img/og.png" />
  <meta property="og:image:width" content="1024" />
  <meta property="og:image:height" content="500" />
  <meta property="og:image:alt" content="DayZento: Your home, all in one app." />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="img/favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="img/favicon.ico" sizes="any" />
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png" />
  <link rel="stylesheet" href="fonts/fonts.css" />
  <link rel="stylesheet" href="css/site.css" />
  <link rel="stylesheet" href="css/tw.css" />
  <link rel="stylesheet" href="css/play.css" />
`);
play = once('play', play, '  <script>\n' + game + '  </script>\n', '  <script src="js/play.js"></script>\n');
play = once('play', play, '  <script src="review.js"></script>\n', '');
if (/review|dz_mock|<style|<script>/.test(play)) throw new Error('play: a mockup tie or inline block is left');
writeFileSync(join(SRC, 'play.html'), play);
writeFileSync(join(SRC, 'css', 'play.css'),
  "/* DayZento website: the game page's own rules (P2S9-4b, from the v8 mockup's play.html head style). Loaded after tw.css. */\n" +
  style.replace(/\}(?=.)/g, '}\n') + '\n');
writeFileSync(join(SRC, 'js', 'play.js'),
  '/* DayZento website: the offline game (P2S9-4b, the v8 mockup\'s play.html script moved to a file). */\n' + game);

/* ---------- offline.html ---------- */
// Self-contained on purpose (its own comment says why); only the mockup's chat notes are removed.
// The build hashes its inline style and script into the page's CSP.
let off = read(join(MOCK, 'offline.html'));
off = once('offline', off, `<!-- P2S9-3f (12 Dec 2026): name with an amber Z, tagline under the logo, headline "The DayZento app doesn't." (record 5e point 17). -->\n`, '');
off = once('offline', off, '  /* P2S9-3f point 17: the name in white with an amber Z, the tagline under it */\n', '');
if (/P2S9|review|dz_mock/.test(off)) throw new Error('offline: a mockup tie is left');
writeFileSync(join(SRC, 'offline.html'), off);
console.log('wrote src/play.html, src/js/play.js, src/css/play.css, src/offline.html');
