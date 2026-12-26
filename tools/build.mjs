// DayZento website build (P2S9-4, 13 Dec 2026). Run: node tools/build.mjs [--state soon|test|live] [--deploy]
//   --deploy  also refuse (exit 1) while a placeholder remains: see "deploy check" at the end (P2S9-4c)
// Writes the site from src/ to docs/, which GitHub Pages serves once Ronak says go (main, folder /docs).
//   --state soon  before the closed test: "Coming soon" lines, no join section, nothing to tap (P2S9-6)
//   --state test  closed test: "Join the test" lines stay (default)
//   --state live  on Google Play: "Get the app" lines stay
// The other states' elements (data-soon, data-test, data-live) are removed from the page, not only hidden,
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
const STATES = ['soon', 'test', 'live'];
if (!STATES.includes(STATE)) throw new Error(`--state must be soon, test or live, not ${STATE}`);
// The Home widget came in DayZento 1.0.2 (decisions.md, "Closed test versions, second revision"). True: the
// data-widget lines stay, data-nowidget lines go, and the scripts show the widget phone. Publish only once
// Play shows 1.0.2 as published.
const WIDGET = true;
const DROP = [...STATES.filter(s => s !== STATE), WIDGET ? 'nowidget' : 'widget'];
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
    for (const a of piece.matchAll(/\s(data-[a-z0-9-]+)/g)) if (!/^data-(soon|live|test|widget|nowidget)$/.test(a[1])) ids.push(`[${a[1]}`);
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
  const A = 'class="font-semibold text-amber-ink dark:text-amber-glow underline"';
  // Plain web addresses and email addresses become links first (P2S9-7), so the locked text needs no markup.
  // A trailing full stop, comma or bracket is not part of the address. Addresses already inside a [text](url)
  // link are skipped (they follow "[", "(" or "mailto:"). Web links carry rel="noopener".
  const inline = t => esc(t)
    .replace(/(?<![\[(:\w@/.>-])https?:\/\/[^\s<>()]*[^\s<>().,;:!?]/g, u => `<a ${A} href="${u}" rel="noopener">${u}</a>`)
    .replace(/(?<![\[(:\w@/.>-])[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g, e => `<a ${A} href="mailto:${e}">${e}</a>`)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(((?:https?|mailto):[^)]+)\)/g, (_, text, url) => `<a ${A} href="${url}"${url.startsWith('http') ? ' rel="noopener"' : ''}>${text}</a>`)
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

/* ---------- Content Security Policy (P2S9-4c) ---------- */
// GitHub Pages sets no headers, so the policy is a <meta> tag, first in <head> after the charset so it covers
// every block after it. Only this site's own files may load; the few inline blocks (the dark-mode script,
// offline's and 404's style, offline's script) are allowed by their sha256 hash, worked out here from the
// final page, so editing one needs no hand-kept hash. JSON-LD is data, never run, so it needs no hash.
// Not settable in a meta tag (browsers ignore it there): frame-ancestors. Scripts may still set element.style
// properties (CSSOM); only style="" in markup is blocked, and the checks below refuse any.
const sha = s => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
/** The page with its CSP meta tag added after <meta charset>. */
function withCsp(f, html) {
  if (/http-equiv="Content-Security-Policy"/i.test(html)) throw new Error(`${f}: has its own CSP; the build writes it`);
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(m => !/\ssrc=/.test(m[1]) && !/type="application\/ld\+json"/.test(m[1])).map(m => sha(m[2]));
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => sha(m[1]));
  const csp = ["default-src 'self'", `script-src 'self'${scripts.map(h => ' ' + h).join('')}`,
    `style-src 'self'${styles.map(h => ' ' + h).join('')}`, "img-src 'self'", "font-src 'self'",
    "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ');
  const at = html.search(/<meta charset="UTF-8" \/>\r?\n/);
  if (at < 0) throw new Error(`${f}: no <meta charset="UTF-8" /> to put the CSP after`);
  const line = html.slice(at).match(/^.*\r?\n/)[0], indent = html.slice(html.lastIndexOf('\n', at) + 1, at);
  return html.slice(0, at) + line + `${indent}<meta http-equiv="Content-Security-Policy" content="${csp}" />\n` + html.slice(at + line.length);
}

/* ---------- tw.css pruning (P2S9-4c) ---------- */
// src/css/tw.css is the mockup's Tailwind output, made for every mockup version. The build keeps only the rules
// a page can use: a rule stays if one of its selectors needs only classes found in the built pages and scripts
// (every word in them counts, so a class a script adds stays too); rules with no class selector always stay.
const unescapeCss = s => s.replace(/\\([0-9a-f]{1,6}) ?/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/\\(.)/g, '$1');
/** The classes a selector needs, leaving out those inside :not(), which need the class to be absent. */
const classesOf = sel => [...sel.replace(/:not\([^)]*\)/g, '').matchAll(/\.((?:\\.|[A-Za-z0-9_-])+)/g)].map(m => unescapeCss(m[1]));
/** Splits CSS into top-level pieces: [prelude, body] for blocks. Braces inside quotes are skipped. */
function cssBlocks(css) {
  const out = []; let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) { if (css.slice(i).trim()) throw new Error('tw.css: text after the last rule'); break; }
    let depth = 1, j = open + 1, q = null;
    for (; j < css.length && depth; j++) {
      const c = css[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = null; }
      else if (c === '"' || c === "'") q = c;
      else if (c === '{') depth++; else if (c === '}') depth--;
    }
    if (depth) throw new Error('tw.css: unclosed block');
    out.push([css.slice(i, open).trim(), css.slice(open + 1, j - 1)]); i = j;
  }
  return out;
}
/** tw.css with the rules no page uses taken out. */
function pruneCss(css, used) {
  return cssBlocks(css).map(([pre, body]) => {
    if (pre.startsWith('@media') || pre.startsWith('@supports')) { const inner = pruneCss(body, used); return inner ? `${pre}{${inner}}` : ''; }
    if (pre.startsWith('@')) return `${pre}{${body}}`; // @keyframes, @font-face and the like: kept whole
    const keep = pre.split(',').some(s => classesOf(s).every(c => used.has(c)));
    return keep ? `${pre}{${body}}` : '';
  }).join('');
}
/** Every class a selector anywhere in the CSS defines. */
const definedIn = css => new Set(cssBlocks(css).flatMap(([pre, body]) => pre.startsWith('@media') || pre.startsWith('@supports')
  ? [...definedIn(body)] : pre.startsWith('@') ? [] : pre.split(',').flatMap(classesOf)));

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
  html = html.replace(/<html lang="en"( class="([^"]*)")?>/, (_, __, c) => `<html lang="en" class="${c ? c + ' ' : ''}st-${STATE}${WIDGET ? '' : ' no-widget'}">`);
  if (!html.includes(`st-${STATE}`)) throw new Error(`${f}: no <html lang="en"> to mark`);
  let out = html; const gone = [];
  for (const s of DROP) {
    const [kept, ids] = removeState(out, s);
    out = kept; gone.push(...ids);
    if (new RegExp(`\\sdata-${s}\\b`).test(out)) throw new Error(`${f}: data-${s} left`);
  }
  // A script that needs a removed element would stop at its first null: every removed id must be
  // unused by the scripts, or looked up with a null guard (listed in GUARDED after a read).
  const js = walk(join(SRC, 'js')).map(j => read(join(SRC, 'js', j))).join('\n');
  // `gone` holds removed ids and "[data-x" attribute selectors; only those no longer on the page count.
  const left = id => id.startsWith('[') ? out.includes(` ${id.slice(1)}`) : out.includes(`id="${id}"`);
  const used = [...new Set(gone)].filter(id => !left(id) &&
    (id.startsWith('[') ? js.includes(id) : js.includes(`'${id}'`) || js.includes(`"${id}"`) || js.includes(`#${id}`)));
  const unguarded = used.filter(id => !GUARDED.has(id));
  if (unguarded.length) throw new Error(`${f}: scripts use removed ids ${unguarded.join(', ')}; read them, then add to GUARDED`);
  writeFileSync(join(OUT, f), withCsp(f, out));
}
for (const f of ['CNAME', '.nojekyll']) copyFileSync(join(ROOT, f), join(OUT, f));
// Some services look for the icon only at /favicon.ico.
copyFileSync(join(SRC, 'img', 'favicon.ico'), join(OUT, 'favicon.ico'));

// tw.css: only the rules the built pages and scripts use (P2S9-4c).
{
  const texts = walk(OUT).filter(f => /\.(html|js)$/.test(f)).map(f => read(join(OUT, f))).join('\n');
  const used = new Set();
  for (const w of texts.split(/[^A-Za-z0-9_:/.%[\]-]+/)) if (w) { used.add(w); used.add(w.replace(/^[.:]+|[.:]+$/g, '')); }
  const full = read(join(SRC, 'css', 'tw.css')), pruned = pruneCss(full, used);
  // Check: every class written in a class="" attribute of a built page that the full tw.css defines is still defined.
  const kept = definedIn(pruned), had = definedIn(full);
  const attr = new Set(walk(OUT).filter(f => f.endsWith('.html')).flatMap(f => [...read(join(OUT, f)).matchAll(/\sclass="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/))));
  const lost = [...attr].filter(c => had.has(c) && !kept.has(c));
  if (lost.length) throw new Error(`tw.css pruning lost classes in use: ${lost.join(' ')}`);
  writeFileSync(join(OUT, 'css', 'tw.css'), pruned);
  console.log(`tw.css: ${full.length} to ${pruned.length} bytes, ${had.size} to ${kept.size} classes`);
}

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
    // One address per page: links use the clean form (/play), which GitHub Pages serves from play.html.
    if (u.endsWith('.html')) throw new Error(`${f}: link to ${u}; use the clean address`);
    const target = u.startsWith('/') ? join(OUT, u) : join(OUT, dirname(f), u);
    if (existsSync(target) || existsSync(`${target}.html`)) continue;
    throw new Error(`${f}: missing ${u}`);
  }
}
// Public text rules (decisions.md "Website mix v8 and v1.0" 1; P2S7-2: no Bank SMS at 1.0.0; founder_story.md).
// No exceptions: Ronak took the Bank SMS sentence out of the privacy policy on 16 Dec 2026 (P2S9-6).
for (const f of walk(OUT).filter(f => /\.(html|js)$/.test(f))) {
  const t = read(join(OUT, f));
  // No style="" in a page or a script's markup (P2S9-4b): the CSP allows no inline styles; use a class in page.css.
  // qrcode.js is the library as shipped: only its table and img output (unused) write style; createSvgTag does not.
  if (f !== 'js/qrcode.js' && /\sstyle="/.test(t)) throw new Error(`${f}: an inline style="" attribute; move it to a class`);
  for (const m of t.matchAll(/ad-free(?! in v1\.0)/gi)) throw new Error(`${f}: "ad-free" without "in v1.0" at ${m.index}`);
  if (/bank sms|hisab kitab/i.test(t)) throw new Error(`${f}: Bank SMS or Hisab Kitab named`);
}
console.log(`built docs/ (state ${STATE}): ${walk(OUT).length} files`);

/* ---------- deploy check (P2S9-4c) ---------- */
// node tools/build.mjs --state test|live --deploy refuses to finish while anything below is still a placeholder,
// so a half-ready site cannot be pushed to main by mistake. Without --deploy the same list is printed as a note.
const blockers = [];
for (const f of ['privacy.html', 'terms.html']) {
  for (const m of read(join(OUT, f)).matchAll(/\[(Developer name|Effective date|Country)\]/g)) blockers.push(`${f}: placeholder [${m[1]}]`);
}
for (const m of read(join(OUT, 'index.html')).matchAll(/class="soon">([^<]*)</g)) blockers.push(`index.html: placeholder "${m[1]}"`);
// PLAY_URL is used only by the live state's links and QR code; the soon page has no Google Play link at all.
if (STATE !== 'soon' && /APP_ID_PENDING/.test(read(join(OUT, 'js', 'site.js')))) blockers.push('js/site.js: the app ID in PLAY_URL is not confirmed (APP_ID_PENDING marker)');
if (/Status: \*\*not locked/.test(read(join(RELEASE, 'terms.md')))) blockers.push('terms.md: not locked by Ronak');
if (process.argv.includes('--deploy')) {
  if (blockers.length) { console.error(`NOT READY TO DEPLOY (${blockers.length}):\n  ${blockers.join('\n  ')}`); process.exit(1); }
  console.log('deploy check passed');
} else if (blockers.length) console.log(`deploy blockers (${blockers.length}; --deploy refuses):\n  ${blockers.join('\n  ')}`);
