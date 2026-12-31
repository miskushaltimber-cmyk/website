/* Kushal Timber website */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { return null; } };
let live = [], watch = [];          // things that move, and watchers, on the page now showing

/* ---- seen(): run something once when it comes into view ---- */
function seen(el, fn, th = .2) {
  if (!('IntersectionObserver' in window)) return fn();
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: th });
  io.observe(el); watch.push(io);
}

/* ---- film: plays by itself, no click needed ---- */
const MARK = [0, .9, 3.2, 6, 8];   // second where each step starts
function setFilm(sec) {
  const v = $('#fv', sec), btn = $('.pp', sec), li = $$('.fsteps li', sec), bars = li.map(l => $('i', l)), wide = matchMedia('(min-width:861px)');
  let stop = false, vis = true, on = -1, still = null, t0 = 0;
  const src = () => {
    const n = wide.matches ? 'wide' : 'phone'; if (v.dataset.n === n && v.src) return;
    const t = v.currentTime || 0; v.dataset.n = n; v.poster = 'film/' + n + '.webp'; v.src = 'film/' + n + '.mp4';
    if (t) v.addEventListener('loadedmetadata', () => { v.currentTime = t; }, { once: true });
    go();
  };
  const icon = () => { const off = v.paused && !still; btn.classList.toggle('off', off); btn.setAttribute('aria-label', off ? 'Play film' : 'Pause film'); };
  // battery saver can refuse a video. Then a moving picture of the same film is shown, so it still runs by itself.
  const picture = () => { if (still || stop) return; still = new Image(); still.alt = ''; still.onload = () => { if (!still) return; t0 = performance.now(); v.after(still); icon(); }; still.onerror = () => { still = null; icon(); }; still.src = 'film/' + v.dataset.n + '-loop.webp'; };
  const video = () => { if (still) { still.remove(); still = null; } };
  function go() { if (stop || !vis || !v.isConnected) return; v.muted = true; const p = v.play(); if (p) p.then(video, e => { if (e && e.name === 'NotAllowedError') picture(); }); }
  v.muted = true; v.defaultMuted = true; src();
  v.addEventListener('playing', () => { video(); icon(); }); v.addEventListener('pause', icon); v.addEventListener('canplay', go);
  btn.onclick = () => { if (still) { video(); stop = true; v.pause(); icon(); } else if (v.paused) { stop = false; go(); } else { stop = true; v.pause(); } };
  li.forEach((l, i) => $('button', l).onclick = () => { const f = () => { v.currentTime = MARK[i] + .04; stop = false; go(); }; v.readyState ? f() : v.addEventListener('loadedmetadata', f, { once: true }); });
  // a server that cannot jump inside a video: fetch the whole file, so the steps still work
  v.addEventListener('loadeddata', () => {
    if (v.src.startsWith('blob:') || (v.seekable.length && v.seekable.end(0) > 1)) return; const n = v.dataset.n;
    fetch('film/' + n + '.mp4').then(r => r.ok ? r.blob() : null).then(b => { if (!b || v.dataset.n !== n) return; const t = v.currentTime; v.src = URL.createObjectURL(b); v.addEventListener('loadedmetadata', () => { v.currentTime = t; go(); }, { once: true }); }).catch(() => {});
  });
  const io = new IntersectionObserver(e => { vis = e[e.length - 1].isIntersecting; vis ? go() : v.pause(); }, { threshold: .08 }); io.observe(v); watch.push(io);
  const back = () => { if (!document.hidden) go(); }, resize = () => src();
  document.addEventListener('visibilitychange', back); wide.addEventListener('change', resize);
  watch.push({ disconnect() { document.removeEventListener('visibilitychange', back); wide.removeEventListener('change', resize); v.pause(); } });
  icon(); go();
  live.push(() => {
    const D = v.duration || 13, t = still ? (performance.now() - t0) / 1000 % D : v.currentTime; let n = MARK.length - 1; while (n && t < MARK[n]) n--;
    if (n !== on) { on = n; li.forEach((l, k) => l.classList.toggle('on', k === n)); }
    bars.forEach((b, k) => b.style.setProperty('--p', k < n ? 1 : k > n ? 0 : clamp((t - MARK[n]) / ((MARK[n + 1] || D) - MARK[n]), 0, 1).toFixed(3)));
  });
}

/* ---- switches (tabs) ---- */
function setTabs(box) {
  const T = $$('[role=tab]', box), P = T.map(t => document.getElementById(t.getAttribute('aria-controls'))), bar = $('.tl i', box), list = $('.tl', box); let cur = 0;
  const place = () => { const t = T[cur]; bar.style.width = t.offsetWidth + 'px'; bar.style.transform = 'translateX(' + t.offsetLeft + 'px)'; };
  const pick = (i, focus) => {
    cur = i; T.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; P[k].hidden = k !== i; }); place();
    const t = T[i]; if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
    if (focus) t.focus({ preventScroll: true }); box.dispatchEvent(new CustomEvent('pick', { detail: i }));
  };
  T.forEach((t, i) => { t.onclick = () => pick(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + T.length) % T.length, true); } }; });
  const ro = new ResizeObserver(place); ro.observe(list); T.forEach(t => ro.observe(t)); watch.push(ro); box.pick = pick; place();
}

/* ---- calculator with a drawing that follows the size ---- */
const TH = 35 * Math.PI / 180, PH = 25 * Math.PI / 180, AX = [Math.cos(TH), -Math.sin(TH) * Math.sin(PH)], WX = [Math.sin(TH), Math.cos(TH) * Math.sin(PH)], ZX = Math.cos(PH);
const pt = (l, w, z) => [l * AX[0] + w * WX[0], l * AX[1] + w * WX[1] - z * ZX];
const nf = n => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function setCalc(sec) {
  const svg = $('#cv', sec), v = {}, sh = {}; let mode = 0, dirty = true;
  const paint = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  $$('.fld', sec).forEach(f => {
    const n = $('input[type=number]', f), r = $('input[type=range]', f), k = n.id, lo = +n.min, hi = +n.max, st = +r.step || 1; v[k] = +n.value; paint(r);
    const set = (x, box) => { v[k] = clamp(x, lo, hi); if (box) n.value = v[k]; r.value = v[k]; paint(r); dirty = true; };
    r.oninput = () => set(+r.value, true); n.oninput = () => { if (+n.value > 0) set(+n.value); }; n.onchange = () => set(+n.value > 0 ? +n.value : v[k], true);
    $$('button', f).forEach(b => b.onclick = () => set(Math.round((v[k] + b.dataset.step * st) / st) * st, true));
  });
  const each = () => mode ? Math.round(v.ll * v.lg * v.lg * 2.2072 / 1e4) / 100 : v.sl * v.sw * v.st / 144, total = () => each() * v[mode ? 'ln' : 'sn'];
  $('[data-tabs]', sec).addEventListener('pick', e => { mode = e.detail; for (const k in sh) delete sh[k]; dirty = true; });
  const P = (a, c) => '<path class="' + c + '" d="M' + a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z"/>';
  const dim = (p, q, o, t, an) => { const a = [p[0] + o[0], p[1] + o[1]], b = [q[0] + o[0], q[1] + o[1]], m = Math.hypot(o[0], o[1]), u = [o[0] / m, o[1] / m]; let s = ''; for (const [f, e] of [[p, a], [q, b]]) s += `<path class="dl" d="M${f[0] + u[0] * 6} ${f[1] + u[1] * 6}L${e[0] + u[0] * 6} ${e[1] + u[1] * 6}"/><path class="dl" d="M${e[0] - 5} ${e[1] + 5}l10-10"/>`; return { s: s + `<path class="dl" d="M${a}L${b}"/><text x="${(a[0] + b[0]) / 2 + u[0] * 14}" y="${(a[1] + b[1]) / 2 + u[1] * 18 + 6}" text-anchor="${an}">${t}</text>`, b: [a, b, [(a[0] + b[0]) / 2 + u[0] * 14 + (an === 'end' ? -86 : an === 'start' ? 86 : 0), (a[1] + b[1]) / 2 + u[1] * 18 + 10]] }; };
  function draw(L, a, b) {
    let s = '', B = [], D = [];
    if (!mode) {
      const w = a * 19, t = b * 19, f = (l, q, z) => { const p = pt(l, q, z); B.push(p); return p; };
      s += P([f(0, 0, t), f(L, 0, t), f(L, w, t), f(0, w, t)], 'ln c') + P([f(0, w, 0), f(L, w, 0), f(L, w, t), f(0, w, t)], 'ln b') + P([f(0, 0, 0), f(0, w, 0), f(0, w, t), f(0, 0, t)], 'ln a');
      for (const k of [.25, .5, .78]) { const p = pt(L * .05, w * k, t), q = pt(L * .95, w * k, t); s += `<path class="ln th" d="M${p}L${q}"/>`; }
      D = [dim(pt(0, w, 0), pt(L, w, 0), [18, 28], v.sl + ' ft', 'start'), dim(pt(0, 0, 0), pt(0, w, 0), [-18, 27], v.sw + ' in', 'end'), dim(pt(0, 0, 0), pt(0, 0, t), [-30, 0], v.st + ' in', 'end')];
    } else {
      const r = a, ring = (l, k) => Array.from({ length: 48 }, (_, i) => { const q = i / 48 * Math.PI * 2; return pt(l, r + Math.cos(q) * r * k, r + Math.sin(q) * r * k); }), e = Math.atan2(ZX * AX[0], -(AX[0] * WX[1] - AX[1] * WX[0]));
      const A = ring(0, 1), Z = ring(L, 1); B.push(...A, ...Z);
      // outline of the log: half of each end, joined by the two straight edges
      const cr = p => p[0] * AX[1] - p[1] * AX[0], c = A.map(cr), i0 = c.indexOf(Math.min(...c)), i1 = c.indexOf(Math.max(...c)), arc = (R, x, y) => { const o = []; for (let i = x; ; i = (i + 1) % 48) { o.push(R[i]); if (i === y) break; } return o; };
      const mid = R => R.reduce((m, p) => m + p[0], 0) / R.length, h1 = arc(Z, i0, i1), h2 = arc(Z, i1, i0), far = mid(h1) > mid(h2);
      s += P(far ? [...h1, ...arc(A, i1, i0)] : [...h2, ...arc(A, i0, i1)], 'ln k') + P(A, 'ln a'); for (const k of [.8, .6, .4, .2]) s += P(ring(0, k), 'ln th');
      const g = ring(L * .4, 1.02), gg = []; for (let i = 0; i < 48; i++) { const q = i / 48 * 360; if (q <= 119 || q >= 300) gg.push([q >= 300 ? q - 360 : q, g[i]]); } gg.sort((x, y) => x[0] - y[0]); s += `<path class="sr" d="M${gg.map(x => x[1].map(n => n.toFixed(1)).join(' ')).join('L')}"/>`;
      const tp = pt(L * .4, r, r * 2); s += `<text x="${tp[0]}" y="${tp[1] - 16}" text-anchor="middle">${v.lg} cm</text>`; B.push([tp[0], tp[1] - 36]);
      D = [dim(pt(0, r * 2, r * .2), pt(L, r * 2, r * .2), [16, 34], v.ll + ' cm', 'start')];
    }
    for (const d of D) { s += d.s; B.push(...d.b); }
    const X = B.map(p => p[0]), Y = B.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), k = Math.min(1, 604 / (x1 - x0), 344 / (y1 - y0));
    svg.innerHTML = `<g transform="translate(${310 - (x0 + x1) / 2 * k} ${180 - (y0 + y1) / 2 * k}) scale(${k})">${s}</g>`;
  }
  live.push(() => {
    if (!dirty) return; const to = mode ? { L: 230 + 230 * (v.ll - 100) / 1100, a: 22 + v.lg * .25, b: 0, c: total() } : { L: 240 + 220 * (v.sl - 2) / 18, a: v.sw, b: v.st, c: total() }; let more = false;
    for (const k in to) { const d = to[k] - (sh[k] === undefined ? to[k] : sh[k]); if (!calm && Math.abs(d) > Math.abs(to[k]) * .002 + .004) { sh[k] += d * .22; more = true; } else sh[k] = to[k]; }
    dirty = more; draw(sh.L, sh.a, sh.b); $('#cft', sec).textContent = nf(sh.c); $('#one', sec).textContent = mode ? nf(each()) + ' CFT in one log' : each().toFixed(3) + ' CFT in one piece';
  });
  $('#use', sec).onclick = () => { store('ktAsk', JSON.stringify(mode ? { q: nf(total()) + ' CFT (' + v.ln + ' logs)', s: v.ll + ' cm long, ' + v.lg + ' cm girth' } : { q: nf(total()) + ' CFT (' + v.sn + ' pieces)', s: v.sl + ' ft x ' + v.sw + ' in x ' + v.st + ' in' })); go2(mode ? 'contact.html#logs' : 'contact.html#sawn'); };
}

/* ---- weighbridge: truck drives on, is weighed, loaded, weighed again ---- */
function setWeigh(box) {
  const dd = $$('dd', box), N = dd.map(d => +d.dataset.n), kg = n => Math.round(n).toLocaleString('en-IN') + ' kg'; if (calm) return;
  box.classList.add('w0'); dd.forEach(d => d.textContent = '0 kg');
  const count = (i, from, ms = 800) => { const s = performance.now(), f = now => { const p = clamp((now - s) / ms, 0, 1); dd[i].textContent = kg(from + (N[i] - from) * (1 - (1 - p) ** 3)); if (p < 1 && box.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  seen(box, () => { box.classList.replace('w0', 'w1'); setTimeout(() => count(0, 0), 1300); setTimeout(() => { box.classList.remove('w1'); count(1, N[0]); }, 2500); setTimeout(() => count(2, 0), 3400); }, .45);
}

/* ---- quote and visit forms ---- */
function output(form, id, text) {
  const wa = $('#' + id + 'wa'), msg = $('#' + id + 'msg'), cp = $('#' + id + 'copy'), lab = $('span', cp);
  const upd = () => { const m = text(); msg.textContent = m; wa.href = 'https://wa.me/' + (form.dataset.wa || '') + '?text=' + encodeURIComponent(m); };
  form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
  cp.onclick = async () => { try { await navigator.clipboard.writeText(msg.textContent); lab.textContent = 'Copied'; } catch (e) { getSelection().selectAllChildren(msg); lab.textContent = 'Selected'; } setTimeout(() => { lab.textContent = 'Copy'; }, 2000); };
  return upd;
}
let fillQuote = null;
function setQuote(form) {
  const F = $$('fieldset', form), pr = $$('.pr li', form), [back, next] = $$('.mv button', form), val = i => $('#' + i).value.trim(); let at = 0;
  const show = (i, focus) => { at = clamp(i, 0, F.length - 1); F.forEach((f, k) => f.classList.toggle('on', k === at)); pr.forEach((p, k) => p.classList.toggle('on', k <= at)); back.hidden = at === 0; next.hidden = at === F.length - 1; if (focus) { const e = $('input:not([type=radio])', F[at]); if (e && matchMedia('(hover:hover)').matches) e.focus(); } };
  back.onclick = () => show(at - 1); next.onclick = () => show(at + 1, true); form.addEventListener('submit', e => { e.preventDefault(); if (at < F.length - 1) show(at + 1, true); });
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); if (at < F.length - 1) show(at + 1, true); } });
  const line = (l, i) => val(i) ? '\n' + l + ': ' + val(i) : '';
  const upd = output(form, '', () => { const w = $('input[name=what]:checked').value; return 'Hello Kushal Timber,\nI need ' + (/^(Frame|Laafa)/.test(w) ? w : w.toLowerCase()) + '.' + line('Size', 'size') + line('Quantity', 'qty') + line('Deliver to', 'city') + line('Firm', 'firm') + '\nPlease send me your rate.'; });
  fillQuote = hash => {
    const m = { logs: 'round-logs', sawn: 'sawn-timber', core: 'core-veneer', fuel: 'saw-dust', 'm-size': 'sawn-timber', 'm-core': 'core-veneer' }[hash] || (hash || '').replace(/^m-/, ''), r = m && document.getElementById('what-' + m); if (r) r.checked = true;
    let ask = null; try { ask = JSON.parse(store('ktAsk')); } catch (e) {} if (ask) { $('#qty').value = ask.q; $('#size').value = ask.s; store('ktAsk', null); }
    upd(); show(r ? 1 : 0);
  };
}
function setVisit(form) {
  const day = $('#vday'), iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), t = new Date(); day.min = iso(t); t.setDate(t.getDate() + 1); if (t.getDay() === 0) t.setDate(t.getDate() + 1); day.value = iso(t);
  form.addEventListener('submit', e => e.preventDefault());
  output(form, 'v', () => { const n = $('#vname').value.trim(), f = $('#vfirm').value.trim(), d = day.value ? new Date(day.value + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : ''; return 'Hello Kushal Timber,\nI would like to visit your yard' + (d ? ' on ' + d : '') + ', in the ' + $('input[name=vt]:checked').value.toLowerCase() + '.' + (n ? '\nName: ' + n : '') + (f ? '\nFirm: ' + f : '') + '\nPlease tell me if this time is fine.'; });
}

/* ---- start whatever is on the page ---- */
function boot(hash) {
  watch.forEach(w => w.disconnect()); watch = []; live = []; fillQuote = null; const on = (s, f) => $$(s).forEach(f);
  on('main .dr', d => { if (d.id === 'cv' || d.closest('.weigh')) return; d.dataset.d = ''; seen(d, () => requestAnimationFrame(() => d.classList.add('in'))); });
  on('#film', setFilm); on('[data-tabs]', setTabs); on('.calc', setCalc); on('[data-weigh]', setWeigh); on('#qf', setQuote); on('#vf', setVisit);
  on('.acc', a => $$('details', a).forEach(d => d.addEventListener('toggle', () => { if (d.open) $$('details', a).forEach(o => { if (o !== d) o.open = false; }); })));
  on('[data-line]', l => live.push(() => { const r = l.getBoundingClientRect(); l.style.setProperty('--p', clamp((innerHeight * .6 - r.top) / r.height, 0, 1).toFixed(3)); }));
  ask(hash);
}
const ask = hash => { const c = $('.form [data-tabs]'); if (c) { c.pick(hash === 'visit' ? 1 : 0); if (fillQuote) fillQuote(hash === 'visit' ? '' : hash); } };
(function frame() { for (const f of live) f(); requestAnimationFrame(frame); })();

/* ---- menu ---- */
const mb = $('.mb'), menu = o => { root.classList.toggle('menu', o); mb.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
mb.onclick = () => menu(!root.classList.contains('menu')); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); }); matchMedia('(min-width:1081px)').addEventListener('change', () => menu(false));

/* ---- pages change without a reload. If anything fails, the normal link opens ---- */
const cache = {}, file = u => u.split('#')[0].split('?')[0].split('/').pop() || 'index.html';
const get = f => cache[f] || (cache[f] = fetch(f).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(e => { delete cache[f]; throw e; }));
let here = file(location.pathname); if (!/\.html$/.test(here)) here = 'index.html';
const jump = (h, smooth) => { const e = h && document.getElementById(h); e ? e.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'instant' }) : scrollTo({ top: 0, behavior: smooth && !calm ? 'smooth' : 'instant' }); };
async function go2(href, back) {
  const f = file(href) || here, h = href.split('#')[1] || ''; menu(false);
  if (f === here && !back) { if (f === 'contact.html') ask(h); jump(h, true); return; }
  let t; try { t = await get(f); } catch (e) { location.href = href; return; }
  const d = new DOMParser().parseFromString(t, 'text/html');
  const swap = () => { const m = document.importNode($('main', d), true); $$('script', m).forEach(s => s.remove()); $('main').replaceWith(m); document.title = d.title; here = f; $$('nav a').forEach(a => file(a.getAttribute('href')) === f ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); boot(h); back && back.y != null ? scrollTo({ top: back.y, behavior: 'instant' }) : jump(h); };
  if (!back) try { history.replaceState({ y: scrollY }, ''); history.pushState({}, '', href); } catch (e) {}
  if (document.startViewTransition && !calm) document.startViewTransition(swap); else swap();
}
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const h = a.getAttribute('href'); if (/^[a-z]+:|^\/\//i.test(h) || h === '#main') return; e.preventDefault(); go2(h[0] === '#' ? here + h : h); });
for (const ev of ['pointerover', 'touchstart']) document.addEventListener(ev, e => { const a = e.target.closest && e.target.closest('a[href]'), h = a && a.getAttribute('href'); if (h && !a.target && /^[a-z-]+\.html/.test(h) && file(h) !== here) get(file(h)).catch(() => {}); }, { passive: true });
addEventListener('popstate', e => { const f = file(location.pathname); go2((/\.html$/.test(f) ? f : 'index.html') + location.hash, e.state || {}); });

boot(location.hash.slice(1));
})();
