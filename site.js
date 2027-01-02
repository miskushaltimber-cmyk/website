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

/* ---- calculator: length ft x width in x thickness in / 144, and girth x girth x length (cm) x 2.2072 / 10,00,000 ---- */
const nf = n => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function setCalc(box) {
  const T = $$('[role=tab]', box), P = T.map(t => document.getElementById(t.getAttribute('aria-controls'))), v = i => clamp(parseFloat($('#' + i).value) || 0, 0, +$('#' + i).max); let at = 0;
  const calc = () => { const c = at ? v('lg') * v('lg') * v('ll') * 2.2072 / 1e6 * v('ln') : v('sl') * v('sw') * v('st') / 144 * v('sn'); $('#cft').textContent = nf(c); return c; };
  const pick = (i, f) => { at = i; T.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; P[k].hidden = k !== i; }); if (f) T[i].focus(); calc(); };
  T.forEach((t, i) => { t.onclick = () => pick(i); t.onkeydown = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(1 - i, true); } }; });
  box.addEventListener('input', calc); calc();
  $('#use').onclick = () => {
    const f = $('#quote-form'), n = at ? v('ln') : v('sn'); f.elements.material.value = at ? 'Round logs' : 'Sawn timber';
    f.elements.size.value = at ? v('ll') + ' cm long, ' + v('lg') + ' cm girth' : v('sl') + ' ft x ' + v('sw') + ' in x ' + v('st') + ' in'; f.elements.qty.value = nf(calc()) + ' CFT (' + n + (at ? ' logs)' : ' pieces)');
    jump('quote', true);
  };
}

/* ---- enquiry and visit forms ---- */
const slug = s => s.toLowerCase().replace(/ /g, '-');
function setMaterial(h) { const s = h && $('#quote-form select[name=material]'), o = s && [...s.options].find(o => slug(o.value) === h); if (o) s.value = o.value; return !!o; }
function setForm(form) {
  const E = form.elements, val = n => E[n] ? E[n].value.trim() : '', { api, wa, mail, kind } = form.dataset, st = $('.st', form), send = $('[type=submit]', form), alt = $('.alt', form), newKey = () => Math.random().toString(36).slice(2) + Date.now().toString(36); let sent = '', last = '', key = '';
  const say = (t, bad) => { st.textContent = t; st.classList.toggle('bad', !!bad); }, line = (l, n) => val(n) ? '\n' + l + ': ' + val(n) : '';
  const day = E.day; if (day) { const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), t = new Date(); day.min = iso(t); t.setDate(t.getDate() + 1); if (!t.getDay()) t.setDate(t.getDate() + 1); day.value = iso(t); }
  const text = () => 'Dear Kushal Timber Team,\n' + (kind === 'Quotation' ? 'We require ' + (/^(Frame|Laafa)/.test(val('material')) ? val('material') : val('material').toLowerCase()) + '.' + line('Size', 'size') + line('Quantity', 'qty') + line('Delivery city', 'city')
    : 'We would like to visit your yard on ' + (val('day') ? new Date(val('day') + 'T00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }) : 'a suitable day') + ', in the ' + val('time').toLowerCase() + '.') + line('Company', 'firm') + line('Contact person', 'name') + line('Telephone', 'phone') + (kind === 'Quotation' ? '\nKindly share your quotation.' : '\nKindly confirm whether this is convenient.');
  // with the enquiry system connected: Submit, and WhatsApp as the second way. Without it: WhatsApp first, email second
  const wl = () => 'https://wa.me/' + wa + '?text=' + encodeURIComponent(text()), ml = () => 'mailto:' + mail + '?subject=' + encodeURIComponent(kind + ' enquiry' + (val('firm') || val('name') ? ' from ' + (val('firm') || val('name')) : '')) + '&body=' + encodeURIComponent(text());
  send.firstChild.textContent = api ? (kind === 'Quotation' ? 'Submit enquiry' : 'Request a visit') : 'Send on WhatsApp'; alt.textContent = api ? 'WhatsApp' : 'Send by email'; if (api) { alt.target = '_blank'; alt.rel = 'noopener'; }
  const up = () => { alt.href = api ? wl() : ml(); }; form.addEventListener('input', up); up();
  form.addEventListener('submit', async e => {
    e.preventDefault(); const m = text(); if (sent === m) return say('This enquiry has already been submitted.');
    for (const [n, ok, t] of [['name', val('name').length > 1, 'Kindly enter the name of the contact person.'], ['phone', val('phone').replace(/\D/g, '').length >= 10, 'Kindly enter a valid telephone number.']]) { E[n].toggleAttribute('aria-invalid', !ok); if (!ok) { E[n].focus(); return say(t, true); } }
    if (!api) { window.open(wl(), '_blank', 'noopener'); return say('WhatsApp has been opened with your enquiry. Kindly press send there.'); }
    if (m !== last) { last = m; key = newKey(); }   // a retry keeps its key, a changed enquiry gets its own
    send.disabled = true; say('Submitting your enquiry.');
    try { const r = await fetch(api, { method: 'POST', body: JSON.stringify({ key, type: kind, ...Object.fromEntries(new FormData(form)) }) }), j = await r.json(); if (!j.ok) throw new Error(j.error); sent = m; say('Thank you. Your enquiry has been received' + (j.no ? ' (reference ' + j.no + ')' : '') + '. Our team will contact you.'); }
    catch (x) { say('The enquiry could not be submitted. Kindly use the WhatsApp button, call 098116 99021 or write to ' + mail + '.', true); }
    send.disabled = false;
  });
}
function setCount(s) { const to = +s.dataset.to; if (calm) return; seen(s, () => { const t0 = performance.now(); (function f(now) { const p = clamp((now - t0) / 900, 0, 1); s.textContent = Math.round(to * (1 - (1 - p) ** 3)); if (p < 1 && s.isConnected) requestAnimationFrame(f); })(t0); }, .5); }

/* ---- start whatever is on the page ---- */
function boot(hash) {
  watch.forEach(w => w.disconnect()); watch = []; live = []; const on = (s, f) => $$(s).forEach(f);
  on('.rv', e => { const s = [...e.parentElement.children].filter(x => x.classList.contains('rv')); e.style.setProperty('--i', innerWidth > 860 ? s.indexOf(e) % 4 : 0); seen(e, () => e.classList.add('vis'), .1); });
  on('[data-tabs]', setTabs); on('[data-calc]', setCalc); on('form', setForm); on('[data-to]', setCount); setMaterial(hash);
}
const prog = $('.prog'); (function frame() { for (const f of live) f(); const h = root.scrollHeight - innerHeight; prog.style.transform = 'scaleX(' + (h > 0 ? clamp(scrollY / h, 0, 1) : 0) + ')'; requestAnimationFrame(frame); })();

/* ---- click: a gold wave starts where you press, and the next page opens from the same point ---- */
let tap = [innerWidth / 2, innerHeight / 2];
document.addEventListener('pointerdown', e => {
  tap = [e.clientX, e.clientY]; const b = e.target.closest && e.target.closest('.btn,.tg button,.tl button,.dock a,.pc .im,.ind,.all a,.talk summary,.tk a'); if (!b || calm) return;
  const r = b.getBoundingClientRect(), d = 2 * Math.hypot(Math.max(tap[0] - r.left, r.right - tap[0]), Math.max(tap[1] - r.top, r.bottom - tap[1])), s = document.createElement('span');
  s.className = 'wave'; s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (tap[0] - r.left - b.clientLeft - d / 2) + 'px;top:' + (tap[1] - r.top - b.clientTop - d / 2) + 'px'; b.append(s); setTimeout(() => s.remove(), 700);
}, { passive: true, capture: true });

/* ---- cursor: a gold ring follows the mouse and grows on anything you can press. Only with a real mouse ---- */
if (!calm && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const ring = document.createElement('div'); ring.className = 'ring'; ring.setAttribute('aria-hidden', 'true'); document.body.append(ring); let x = 0, y = 0, cx = 0, cy = 0, run = false;
  const move = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; ring.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; if (Math.abs(x - cx) + Math.abs(y - cy) > .2) requestAnimationFrame(move); else run = false; };
  document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; if (!ring.classList.contains('show')) { cx = x; cy = y; ring.classList.add('show'); }
    const t = e.target.closest ? e.target : root; ring.classList.toggle('big', !!t.closest('a,button,summary')); ring.classList.toggle('see', !!t.closest('.pc .im')); ring.classList.toggle('gone', !!t.closest('input,select,iframe')); if (!run) { run = true; requestAnimationFrame(move); }
  }, { passive: true });
  document.addEventListener('pointerdown', () => ring.classList.add('press')); for (const ev of ['pointerup', 'pointercancel', 'dragend']) document.addEventListener(ev, () => ring.classList.remove('press')); root.addEventListener('pointerleave', () => ring.classList.remove('show'));
}

/* ---- chat panel: three ready messages. On phones the WhatsApp button in the bottom bar opens it ---- */
const talk = $('#talk'), wt = $('.dock .wt');
wt.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); talk.open = !talk.open; });
document.addEventListener('click', e => { if (talk.open && (!talk.contains(e.target) || e.target.closest('a'))) talk.open = false; }); addEventListener('keydown', e => { if (e.key === 'Escape' && talk.open) { talk.open = false; $('summary', talk).focus(); } });

/* ---- menu ---- */
const mb = $('.mb'), menu = o => { root.classList.toggle('menu', o); mb.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; };
mb.onclick = () => menu(!root.classList.contains('menu')); addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); }); matchMedia('(min-width:1280px)').addEventListener('change', () => menu(false));

/* ---- pages change without a reload. If anything fails, the normal link opens ---- */
const cache = {}, file = u => u.split('#')[0].split('?')[0].split('/').pop() || 'index.html';
const get = f => cache[f] || (cache[f] = fetch(f).then(r => { if (!r.ok) throw 0; return r.text(); }).catch(e => { delete cache[f]; throw e; }));
let here = file(location.pathname); if (!/\.html$/.test(here)) here = 'index.html';
const jump = (h, smooth) => { const e = h && document.getElementById(h); e ? e.scrollIntoView({ behavior: smooth && !calm ? 'smooth' : 'instant' }) : scrollTo({ top: 0, behavior: smooth && !calm ? 'smooth' : 'instant' }); };
async function go2(href, back) {
  const f = file(href) || here, h = href.split('#')[1] || ''; menu(false);
  if (f === here && !back) { jump(setMaterial(h) ? 'quote' : h, true); return; }
  let t; try { t = await get(f); } catch (e) { location.href = href; return; }
  const d = new DOMParser().parseFromString(t, 'text/html');
  const swap = () => { const m = document.importNode($('main', d), true); $$('script', m).forEach(s => s.remove()); $('main').replaceWith(m); document.title = d.title; here = f; $$('nav a').forEach(a => file(a.getAttribute('href')) === f ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); boot(h); back && back.y != null ? scrollTo({ top: back.y, behavior: 'instant' }) : jump(setMaterial(h) ? 'quote' : h); };
  if (!back) try { history.replaceState({ y: scrollY }, ''); history.pushState({}, '', href); } catch (e) {}
  if (!document.startViewTransition || calm) return swap();
  const [x, y] = tap, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(swap).ready.then(() => root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + R + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 560, easing: 'cubic-bezier(.5,0,.15,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
document.addEventListener('click', e => { const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return; const h = a.getAttribute('href'); if (/^[a-z]+:|^\/\//i.test(h) || h === '#main') return; e.preventDefault(); go2(h[0] === '#' ? here + h : h); });
for (const ev of ['pointerover', 'touchstart']) document.addEventListener(ev, e => { const a = e.target.closest && e.target.closest('a[href]'), h = a && a.getAttribute('href'); if (h && !a.target && /^[a-z-]+\.html/.test(h) && file(h) !== here) get(file(h)).catch(() => {}); }, { passive: true });
addEventListener('popstate', e => { const f = file(location.pathname); go2((/\.html$/.test(f) ? f : 'index.html') + location.hash, e.state || {}); });

boot(location.hash.slice(1)); if (setMaterial(location.hash.slice(1))) jump('quote');
})();
