// DayZento website build (P2S9-4, 13 Dec 2026). Run: node tools/build.mjs [--state test|live]
// Writes the site from src/ to docs/, which GitHub Pages serves once Ronak says go (main, folder /docs).
//   --state test  closed test: "Join the test" lines stay (default)
//   --state live  on Google Play: "Get the app" lines stay
// The other state's elements (data-live or data-test) are removed from the page, not only hidden,
// so visitors and search engines see one launch state. Plan: docs/review/2026-12-12_p2s9_4.md in the app repo.
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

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

/* ---------- legal pages from the app repo's docs (P2S9-4b) ---------- */
// privacy.html and terms.html are made word for word from the page part of each document (its title
// down); the notes above it are never published. Ronak locks each document; the site never edits it.
const RELEASE = 'C:/dev/Mobile App/Budget app/docs/release';
const LEGAL = [
  { file: 'privacy.html', md: 'privacy_policy.md', title: '# DayZento Privacy Policy', name: 'Privacy Policy', desc: 'How the DayZento app and website handle your information.' },
  { file: 'terms.html', md: 'terms.md', title: '# Terms of Use', name: 'Terms of Use', desc: 'Terms for using the DayZento app and website.' },
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** The mockup's buildPrivacy() converter: headings, paragraphs, bullets, bold, links; [placeholders] marked. */
function mdToHtml(md) {
  const inline = t => esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:https?|mailto):[^)]+)\)/g, '<a class="font-semibold text-amber-ink dark:text-amber-glow underline" href="$2">$1</a>')
    .replace(/\[(Developer name|Effective date|Country)\]/g, '<mark>[$1]</mark>')
    .replace(/`([^`]+)`/g, '$1');
  const out = []; let list = null;
  const flush = () => { if (list) { out.push('<ul>' + list.map(li => `<li>${inline(li)}</li>`).join('') + '</ul>'); list = null; } };
  for (const line of md.split(/\r?\n/)) {
    if (/^- /.test(line)) { (list ||= []).push(line.slice(2)); continue; }
    flush();
    if (!line.trim()) continue;
    if (line.startsWith('### ')) out.push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.startsWith('## ')) out.push(`<h2>${inline(line.slice(3))}</h2>`);
    else if (line.startsWith('# ')) out.push(`<h1 class="font-ui text-3xl sm:text-4xl font-extrabold text-ink-deep dark:text-white tracking-tight">${inline(line.slice(2))}</h1>`);
    else out.push(`<p>${inline(line)}</p>`);
  }
  flush();
  return out.join('\n      ');
}
/** One legal page: the template filled with the document's page part. */
function legal({ file, md, title, name, desc }) {
  const text = read(join(RELEASE, md));
  const at = text.indexOf('\n' + title + '\n');
  if (at < 0 || text.indexOf('\n' + title + '\n', at + 1) >= 0) throw new Error(`${md}: page title "${title}" not found once`);
  const page = text.slice(at + 1), body = mdToHtml(page);
  // Word for word: the page's text equals the document's, with only the markdown marks taken off.
  const plain = s => s.replace(/\s+/g, ' ').trim();
  const fromMd = plain(page.replace(/^#+ |^- /gm, '').replace(/\*\*|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'));
  const fromHtml = plain(body.replace(/<\/?(strong|a|mark)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
  if (fromMd !== fromHtml) throw new Error(`${file}: text differs from ${md}`);
  const vals = { TITLE: name, DESCRIPTION: desc, PATH: file.replace(/\.html$/, ''), BODY: body };
  return read(join(SRC, '_legal.html')).replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in vals)) throw new Error(`_legal.html: {{${k}}}`); return vals[k]; });
}

/* ---------- build ---------- */
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const pages = [];
for (const f of walk(SRC)) {
  if (f.startsWith('_')) continue; // templates
  mkdirSync(dirname(join(OUT, f)), { recursive: true });
  if (!f.endsWith('.html')) { copyFileSync(join(SRC, f), join(OUT, f)); continue; }
  pages.push([f, read(join(SRC, f))]);
}
for (const l of LEGAL) {
  if (existsSync(join(SRC, l.file))) throw new Error(`src/${l.file}: made by the build, not a source`);
  pages.push([l.file, legal(l)]);
}
for (let [f, html] of pages) {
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

/* ---------- search engines and the offline cache (P2S9-4b) ---------- */
// Point 23 of the mockup: the public pages, at the same addresses as their canonical links.
const PUB = ['', 'play', 'privacy', 'terms'];
writeFileSync(join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  PUB.map(p => `  <url><loc>https://dayzento.com/${p}</loc></url>\n`).join('') + '</urlset>\n');
writeFileSync(join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n\nSitemap: https://dayzento.com/sitemap.xml\n');
// sw.js: CORE is every file a visitor's browser uses (not the files for GitHub or search engines, and not
// 404.html, which is only for a wrong address); VERSION is a hash of them, so it changes only when one does.
const NOT_CORE = new Set(['sw.js', '404.html', 'CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml']);
const core = walk(OUT).filter(f => !NOT_CORE.has(f)).sort();
const hash = createHash('sha256');
for (const f of core) hash.update(f + '\0').update(readFileSync(join(OUT, f)));
const sw = read(join(SRC, 'sw.js'));
if (!sw.includes('__BUILD__') || !sw.includes('__CORE__')) throw new Error('src/sw.js: __BUILD__ or __CORE__ missing');
writeFileSync(join(OUT, 'sw.js'), sw.replace('__BUILD__', hash.digest('hex').slice(0, 12))
  .replace('__CORE__', JSON.stringify(['./', ...core]).replace(/","/g, '", "')));

/* ---------- checks ---------- */
// Every local file a page links to exists in docs/, and so does every file sw.js saves.
for (const u of core) if (!existsSync(join(OUT, u))) throw new Error(`sw.js: missing ${u}`);
for (const f of ['sw.js', 'offline.html', 'play.html']) if (!existsSync(join(OUT, f))) throw new Error(`missing ${f}`);
for (const f of walk(OUT).filter(f => f.endsWith('.html'))) {
  const html = read(join(OUT, f));
  for (const m of html.matchAll(/\s(?:href|src)="([^"#?]+)[^"]*"/g)) {
    const u = m[1];
    if (/^(https?:|mailto:|tel:|data:|\/\/)/.test(u)) continue;
    if (existsSync(join(OUT, dirname(f), u))) continue;
    throw new Error(`${f}: missing ${u}`);
  }
}
// Public text rules (decisions.md "Website mix v8 and v1.0" 1; P2S7-2: no Bank SMS at 1.0.0; founder_story.md).
// One exception, waiting for Ronak (P2S9-4b): the locked privacy policy's section 11 names Bank SMS as
// "not part of this version"; it is allowed on privacy.html only, word for word, until he decides.
const POLICY_SMS = 'Bank SMS, for example, is not part of this version; if it is added later, this policy will say so first.';
for (const f of walk(OUT).filter(f => /\.(html|js)$/.test(f))) {
  let t = read(join(OUT, f));
  if (f === 'privacy.html') t = t.split(POLICY_SMS).join('');
  // No style="" in a page or a script's markup (P2S9-4b): the CSP allows no inline styles; use a class in page.css.
  // qrcode.js is the library as shipped: only its table and img output (unused) write style; createSvgTag does not.
  if (f !== 'js/qrcode.js' && /\sstyle="/.test(t)) throw new Error(`${f}: an inline style="" attribute; move it to a class`);
  for (const m of t.matchAll(/ad-free(?! in v1\.0)/gi)) throw new Error(`${f}: "ad-free" without "in v1.0" at ${m.index}`);
  if (/bank sms|hisab kitab/i.test(t)) throw new Error(`${f}: Bank SMS or Hisab Kitab named`);
}
console.log(`built docs/ (state ${STATE}): ${walk(OUT).length} files`);
