/* DayZento website: the offline game (P2S9-4b, the v8 mockup's play.html script moved to a file). */
  {
  const $ = id => document.getElementById(id);
  if (!navigator.onLine) { $('offNote').classList.remove('hidden'); }
  const cv = $('cv'), cx = cv.getContext('2d');
  let spawnAt = 36; let W = 0, H = 380, dpr = 1, run = false, raf = 0, score = 0, best = 0, lives = 3, px = 0, L = false, R = false, items = [], tick = 0;
  const PW = 86, PH = 28;
  const itemW = (bad, l) => { const b = bad ? 104 : 72; if (W >= 420) return b; cx.font = 'bold 11px Inter, sans-serif'; return Math.min(b, Math.max(Math.round(b * .75), Math.ceil(cx.measureText(l).width) + 14)); };
  try { best = +localStorage.getItem('dz_off_best') || 0; } catch (e) {}
  $('best').textContent = best;
  const size = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 3); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0); px = Math.min(Math.max(8, px || W / 2 - PW / 2), W - PW - 8); };
  const ro = new ResizeObserver(size); ro.observe(cv);
  const rr = (x, y, w, h, r) => { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else { cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); } };
  const GOOD = [['🥛 ₹95', '#E59B38'], ['⚡ Bill', '#60A5FA'], ['🎁 Gift', '#34D399'], ['🧾 Scan', '#F7C97B']], BAD = [['⏰ Late fee', '#F87171'], ['🛍️ Impulse buy', '#FB7185']];
  const stop = () => { run = false; cancelAnimationFrame(raf); };
  const start = () => { stop(); size(); score = 0; lives = 3; items = []; tick = 0; spawnAt = 36; $('score').textContent = 0; $('lives').textContent = '❤️❤️❤️'; $('ov').classList.add('hidden'); run = true; loop(); cv.focus(); };
  const end = () => { stop(); if (score > best) { best = score; $('best').textContent = best; try { localStorage.setItem('dz_off_best', best); } catch (e) {} } $('ovT').textContent = `Score: ${score}`; $('ovS').textContent = 'Zero internet needed. DayZento keeps your expenses, bills and gifts working offline-first.'; $('go').textContent = 'Play again ↻'; $('ov').classList.remove('hidden'); $('go').focus(); };
  const loop = () => {
    if (!run) return;
    cx.fillStyle = '#111924'; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < W; x += 40) { cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, H); cx.stroke(); }
    if (L) px -= 7; if (R) px += 7; px = Math.max(8, Math.min(W - PW - 8, px));
    if (++tick >= spawnAt) { spawnAt = tick + Math.max(18, Math.round(36 - score / 50)); const bad = Math.random() < Math.min(.45, .3 + score / 4000), t = bad ? BAD[Math.random() * 2 | 0] : GOOD[Math.random() * 4 | 0]; items.push({ x: 0, y: -30, w: itemW(bad, t[0]), h: 30, vy: (2.3 + Math.random() * 1.1) * (1 + .05 * Math.floor(score / 100)), bad, l: t[0], c: t[1] }); const nw = items[items.length - 1]; nw.x = 12 + Math.random() * Math.max(20, W - 20 - nw.w); }
    const py = H - PH - 14;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.y += it.vy;
      cx.fillStyle = it.bad ? 'rgba(248,113,113,.22)' : 'rgba(250,246,239,.14)'; cx.strokeStyle = it.c; cx.lineWidth = 1.5; rr(it.x, it.y, it.w, it.h, 12); cx.fill(); cx.stroke();
      cx.fillStyle = '#FAF6EF'; cx.font = 'bold ' + (W < 420 ? 11 : 12) + 'px Inter, sans-serif'; cx.textAlign = 'center'; cx.fillText(it.l, it.x + it.w / 2, it.y + 19);
      if (it.y + it.h - 4 >= py && it.y <= py + PH && it.x + it.w - 8 >= px && it.x + 8 <= px + PW) {
        items.splice(i, 1);
        if (it.bad) { lives--; $('lives').textContent = '❤️'.repeat(Math.max(0, lives)) || '💔'; if (lives <= 0) return end(); }
        else { score += 10; $('score').textContent = score; }
        continue;
      }
      if (it.y > H + 30) items.splice(i, 1);
    }
    cx.fillStyle = '#263448'; cx.strokeStyle = '#E59B38'; cx.lineWidth = 2; rr(px, py, PW, PH, 10); cx.fill(); cx.stroke();
    cx.font = 'bold 12px "Plus Jakarta Sans", sans-serif'; cx.textAlign = 'left'; { const wa = cx.measureText('Day').width, wz = cx.measureText('Z').width, x0 = px + PW / 2 - (wa + wz + cx.measureText('ento').width) / 2; cx.fillStyle = '#FAF6EF'; cx.fillText('Day', x0, py + 18); cx.fillStyle = '#E59B38'; cx.fillText('Z', x0 + wa, py + 18); cx.fillStyle = '#FAF6EF'; cx.fillText('ento', x0 + wa + wz, py + 18); } cx.textAlign = 'center';
    raf = requestAnimationFrame(loop);
  };
  $('go').addEventListener('click', start);
  addEventListener('keydown', e => { if (!run) return; if (e.key === 'ArrowLeft') { L = true; e.preventDefault(); } if (e.key === 'ArrowRight') { R = true; e.preventDefault(); } });
  addEventListener('keyup', e => { if (e.key === 'ArrowLeft') L = false; if (e.key === 'ArrowRight') R = false; });
  const toX = x => { const r = cv.getBoundingClientRect(); px = Math.max(8, Math.min(W - PW - 8, x - r.left - PW / 2)); };
  cv.addEventListener('pointermove', e => { if (run) toX(e.clientX); });
  cv.addEventListener('touchmove', e => { if (run && e.touches[0]) { e.preventDefault(); toX(e.touches[0].clientX); } }, { passive: false });
  [['lb', v => L = v], ['rb', v => R = v]].forEach(([id, set]) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); set(true); }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => set(false))); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) { L = R = false; } });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.self === window.top) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }
