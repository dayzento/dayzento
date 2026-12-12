// DayZento website build (P2S9-4, 13 Dec 2026). Run: node tools/build.mjs [--state test|live]
// Writes the site from src/ to docs/, which GitHub Pages serves once Ronak says go (main, folder /docs).
//   --state test  closed test: "Join the test" lines stay (default)
//   --state live  on Google Play: "Get the app" lines stay
// The other state's elements (data-live or data-test) are removed from the page, not only hidden,
// so visitors and search engines see one launch state. Plan: docs/review/2026-12-12_p2s9_4.md in the app repo.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src'), OUT = join(ROOT, 'docs');
const read = p => readFileSync(p, 'utf8');
const arg = process.argv.indexOf('--state');
const STATE = arg > 0 ? process.argv[arg + 1] : 'test';
if (!['test', 'live'].includes(STATE)) throw new Error(`--state must be test or live, not ${STATE}`);
const OTHER = STATE === 'test' ? 'live' : 'test';
// Ids inside a launch-state block that the scripts look up with a null guard (checked by reading the script).
// site.js "Google Play links, platform notes, rating, QR" (guarded in P2S9-4; querySelectorAll needs no guard).
const GUARDED = new Set(['qr', '[data-play', '[data-rating', '[data-rating-get', '[data-platform-note', '[data-ios-note', '[data-qr-card']);

/** Every file under dir, as paths relative to it. */
const walk = dir => readdirSync(dir).flatMap(f => statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)).map(g => `${f}/${g}`) : [f]);

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** Removes every element carrying the attribute `data-<state>`, with all it contains. Returns [html, removed ids]. */
function removeState(html, state) {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*\\sdata-${state}\\b[^>]*>`, 'i');
  const ids = [];
  for (let m; (m = open.exec(html));) {
    const name = m[1].toLowerCase(), start = m.index;
    let end = start + m[0].length;
    if (!VOID.has(name)) {
      const tag = new RegExp(`<(/?)${name}\\b[^>]*>`, 'gi');
      tag.lastIndex = end;
      let depth = 1, t;
      while (depth && (t = tag.exec(html))) depth += t[1] ? -1 : 1;
      if (depth) throw new Error(`unclosed <${name} data-${state}> at ${start}`);
      end = tag.lastIndex;
    }
    const piece = html.slice(start, end);
    for (const i of piece.matchAll(/\sid="([^"]+)"/g)) ids.push(i[1]);
    for (const a of piece.matchAll(/\s(data-[a-z0-9-]+)/g)) if (!/^data-(live|test)$/.test(a[1])) ids.push(`[${a[1]}`);
    html = html.slice(0, start) + html.slice(end).replace(/^[ \t]*\r?\n/, '');
  }
  return [html, ids];
}

/* ---------- build ---------- */
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of walk(SRC)) {
  mkdirSync(dirname(join(OUT, f)), { recursive: true });
  if (!f.endsWith('.html')) { copyFileSync(join(SRC, f), join(OUT, f)); continue; }
  let html = read(join(SRC, f));
  // The launch state is one class on <html>; site.css hides the other state's lines as a second guard.
  html = html.replace(/<html lang="en"( class="([^"]*)")?>/, (_, __, c) => `<html lang="en" class="${c ? c + ' ' : ''}st-${STATE}">`);
  if (!html.includes(`st-${STATE}`)) throw new Error(`${f}: no <html lang="en"> to mark`);
  const [out, gone] = removeState(html, OTHER);
  if (out.includes(`data-${OTHER}`)) throw new Error(`${f}: data-${OTHER} left`);
  // A script that needs a removed element would stop at its first null: every removed id must be
  // unused by the scripts, or looked up with a null guard (listed in GUARDED after a read).
  const js = walk(join(SRC, 'js')).map(j => read(join(SRC, 'js', j))).join('\n');
  // `gone` holds removed ids and "[data-x" attribute selectors; only those no longer on the page count.
  const left = id => id.startsWith('[') ? out.includes(` ${id.slice(1)}`) : out.includes(`id="${id}"`);
  const used = [...new Set(gone)].filter(id => !left(id) &&
    (id.startsWith('[') ? js.includes(id) : js.includes(`'${id}'`) || js.includes(`"${id}"`) || js.includes(`#${id}`)));
  const unguarded = used.filter(id => !GUARDED.has(id));
  if (unguarded.length) throw new Error(`${f}: scripts use removed ids ${unguarded.join(', ')}; read them, then add to GUARDED`);
  writeFileSync(join(OUT, f), out);
}
for (const f of ['CNAME', '.nojekyll']) copyFileSync(join(ROOT, f), join(OUT, f));

/* ---------- checks ---------- */
// Every local file a page links to exists in docs/. PENDING: pages P2S9-4b adds; empty it then.
const PENDING = new Set(['play.html', 'privacy.html', 'terms.html', 'sw.js']);
const pending = new Set();
for (const f of walk(OUT).filter(f => f.endsWith('.html'))) {
  const html = read(join(OUT, f));
  for (const m of html.matchAll(/\s(?:href|src)="([^"#?]+)[^"]*"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)) continue;
    if (existsSync(join(OUT, dirname(f), u))) continue;
    if (PENDING.has(u)) { pending.add(u); continue; }
    throw new Error(`${f}: missing ${u}`);
  }
}
if (pending.size) console.log(`not built yet (P2S9-4b): ${[...pending].join(', ')}`);
// Public text rules (decisions.md "Website mix v8 and v1.0" 1; P2S7-2: no Bank SMS at 1.0.0; founder_story.md).
for (const f of walk(OUT).filter(f => /\.(html|js)$/.test(f))) {
  const t = read(join(OUT, f));
  for (const m of t.matchAll(/ad-free(?! in v1\.0)/gi)) throw new Error(`${f}: "ad-free" without "in v1.0" at ${m.index}`);
  if (/bank sms|hisab kitab/i.test(t)) throw new Error(`${f}: Bank SMS or Hisab Kitab named`);
}
console.log(`built docs/ (state ${STATE}): ${walk(OUT).length} files`);
