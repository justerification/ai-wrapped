// Plays the cards. Nothing about any one person lives here.
{
const cards = Kinds, $ = s => document.querySelector(s), stage = $('#stage'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EDGE = 'M26 -20 C10 60 34 120 20 200 C8 270 36 330 24 420 C14 500 38 560 22 640 C10 710 34 780 18 860 C10 930 30 980 24 1020';
document.title = WRAPPED.title;
if (new URLSearchParams(location.search).has('film')) document.body.classList.add('film');
stage.innerHTML = cards.map(k => `<section style="--g:${k.g}" aria-label="${k.name.replace(/"/g, '')}"><div class="in">${k.html}</div></section>`).join('') +
  `<div id="edge"><svg viewBox="0 0 64 1000" preserveAspectRatio="none"><path d="${EDGE} L66 1020 L66 -20 Z"/><path vector-effect="non-scaling-stroke" d="${EDGE}" fill="none" stroke="${INK}" stroke-width="14"/></svg></div>`;
$('#segs').innerHTML = cards.map(() => '<i></i>').join('');
const secs = [...stage.querySelectorAll('section')], segs = [...$('#segs').children], edge = $('#edge');
let at = -1, t = 0, dur = 1, paused = false, held = false, wait = 0;

const icon = () => { $('#play').innerHTML = `<svg viewBox="0 0 24 24">${paused ? `<path d="M5 3 L21 12 L5 21 Z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : `<path d="M7 4 V20 M17 4 V20" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`}</svg>`; $('#play').setAttribute('aria-label', paused ? 'Play' : 'Pause'); };
const freeze = () => document.body.classList.toggle('paused', paused || held);
const fresh = i => {
  const s = secs[i], k = cards[i]; if (k.quiz == null) return;
  s.querySelector('.ask').hidden = s.querySelector('.opts').hidden = false; s.querySelector('.ans').hidden = true;
  s.querySelector('.mid').classList.remove('picked'); s.querySelectorAll('.opt').forEach(b => b.classList.remove('me')); k.told = false;
};
// What leaves a card, in the order it sits on the page. Each is moved on top of its own entrance, so an early skip never makes anything jump.
const parts = s => [...s.querySelectorAll('.top,.word,.crowd>.c,figure,.pair>svg,.mid>.l,.in>.l,.ans>.l,.months,.day,.ticks,.race,.night,.many,.alone,.post,.dots,.opts,.lead,.bar,.tips>.l')].filter(e => !e.parentElement.closest('figure,.lead,.bar,.post') && e.getClientRects().length);
const EASE = 'cubic-bezier(.6,0,.25,1)'; let moves = [], tidy = 0;
const settle = () => { clearTimeout(tidy); moves.forEach(m => m.cancel()); moves = []; edge.classList.remove('go'); secs.forEach((x, j) => { if (j != at) x.classList.remove('out', 'live'); }); };
function go(i) {
  if (i < 0) i = 0; if (i >= cards.length || i == at) return;
  const old = secs[at], s = secs[i], way = i < at ? -1 : 1;
  clearTimeout(wait); settle(); secs.forEach(x => { x.classList.remove('on', 'live', 'out'); x.inert = x != s; }); fresh(i);
  if (old && !still) {
    old.classList.add('out', 'live'); const P = parts(old), n = P.length;
    P.forEach((e, j) => moves.push(e.animate([{translate: '0 0', rotate: '0deg'}, {translate: `${-112 * way}vw 0`, rotate: `${-5 * way}deg`}], {duration: 500, easing: EASE, delay: j / n * 70, fill: 'forwards'})));
    edge.classList.toggle('back', way < 0); edge.classList.add('go'); edge.querySelector('path').setAttribute('fill', cards[i].g);
    for (const e of [s, edge]) moves.push(e.animate([{translate: `calc(${way} * (100vw + 50px)) 0`}, {translate: '0 0'}], {duration: 540, easing: EASE, delay: 90, fill: 'backwards'}));
    tidy = setTimeout(settle, 680);
  }
  s.classList.add('on', 'live'); s.scrollTop = 0; at = i; t = 0; dur = cards[i].ms; nums();
  $('#live').textContent = cards[i].name; segs.forEach((g, j) => g.style.setProperty('--p', j < i ? 1 : 0)); $('#back').hidden = !i; $('#next').hidden = i == cards.length - 1;
}
function answer(pick) {
  const k = cards[at], s = secs[at], m = s.querySelector('.mid'); if (k.told || m.classList.contains('picked')) return;
  k.told = true; m.classList.add('picked'); const b = s.querySelector(`.opt[data-i="${pick ?? k.quiz}"]`); b.classList.add('me');
  s.querySelector('.said').textContent = pick == null ? 'It was' : pick == k.quiz ? 'You got it.' : `You said: ${b.textContent.split(',')[0]}. It was:`; t = 0; dur = k.hold + 520;
  // The question slides up to its new place while the big word leaves, so nothing jumps.
  const ask = s.querySelector('.ask'), q = m.querySelector('h2');
  if (!still) ask.animate([{translate: '0 0'}, {translate: '0 -60vh'}], {duration: 340, delay: 120, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards'});
  wait = setTimeout(() => {
    const y = q.getBoundingClientRect().top; ask.getAnimations().forEach(a => a.cancel()); ask.hidden = s.querySelector('.opts').hidden = true; s.querySelector('.ans').hidden = false; s.scrollTop = 0;
    const d = y - q.getBoundingClientRect().top; if (!still && d) q.animate([{translate: `0 ${d}px`}, {translate: '0 0'}], {duration: 420, easing: EASE});
    $('#live').textContent = s.querySelector('.ans').innerText.slice(0, 240);
  }, still ? 0 : 460);
}
const nums = () => secs[at].querySelectorAll('[data-to]').forEach(e => {
  const to = +e.dataset.to, p = still ? 1 : Math.max(0, Math.min(1, (t - e.dataset.at) / 1100)), by = to > 5000 ? 500 : to % 1 ? .1 : 1, v = p == 1 ? to : Math.round(to * (1 - (1 - p) ** 3) / by) * by;
  e.textContent = e.dataset.pre + v.toLocaleString('en', {maximumFractionDigits: 1}) + e.dataset.post;
});
function step() {
  const k = cards[at]; if (!still) nums(); segs[at].style.setProperty('--p', k.last ? 1 : Math.min(1, t / dur));
  if (t >= dur && !still) { if (k.quiz != null && !k.told) answer(null); else if (!k.last) go(at + 1); }
}
let was = 0; const loop = now => { const dt = Math.min(100, now - was); was = now; if (!paused && !held && at >= 0) { t += dt; step(); } requestAnimationFrame(loop); };
const skip = d => { if (d > 0 && cards[at].last) return; go(at + d); };

// Tap the left third to go back and anywhere else to go on. Hold to pause. Swipe works too.
let px = 0, py = 0, ht = 0, down = false;
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = true; px = e.clientX; py = e.clientY; ht = setTimeout(() => { held = true; freeze(); }, 260); });
const up = e => {
  clearTimeout(ht); const h = held; held = false; freeze(); if (!down) return; down = false; if (e.type == 'pointercancel') return;
  const dx = e.clientX - px, dy = e.clientY - py; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return skip(dx < 0 ? 1 : -1);
  if (h || Math.abs(dx) + Math.abs(dy) > 14) return; skip(e.clientX < innerWidth / 3 ? -1 : 1);
};
addEventListener('pointerup', up); addEventListener('pointercancel', up); stage.addEventListener('contextmenu', e => e.preventDefault());
stage.addEventListener('click', e => { const o = e.target.closest('.opt'); if (o) answer(+o.dataset.i); });
const toggle = () => { paused = !paused; freeze(); icon(); }; $('#play').onclick = toggle; $('#back').onclick = () => skip(-1); $('#next').onclick = () => skip(1);
addEventListener('keydown', e => { if (e.key == 'ArrowRight') skip(1); else if (e.key == 'ArrowLeft') skip(-1); else if (e.key == ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); } });
if (still) { document.body.classList.add('still'); $('#play').hidden = true; } icon();

// Once the typeface is in: make each big word fill the width, split it into letters so they land one by one, and give each number a fixed width.
const prepare = () => {
  document.querySelectorAll('.word').forEach(w => {
    const x = w.querySelector('text'), s = x.textContent, size = Math.min(440, 400 * 1000 / x.getComputedTextLength()), low = /[gjpqy,]/.test(s) ? .2 : 0, tall = /[A-Zbdfhklit0-9]/.test(s) ? .74 : .56;
    x.setAttribute('font-size', size); x.setAttribute('stroke-width', (size / 38).toFixed(1)); x.setAttribute('y', size * tall + 8); w.setAttribute('viewBox', `0 0 1080 ${Math.round(size * (tall + low) + 24)}`);
    const p = [...s].map((_, i) => x.getStartPositionOfChar(i).x);
    w.innerHTML = [...s].map((ch, i) => { const n = x.cloneNode(); n.setAttribute('x', p[i]); n.setAttribute('text-anchor', 'start'); n.textContent = ch; return `<g style="--i:${i}">${n.outerHTML}</g>`; }).join('');
  });
  document.querySelectorAll('[data-to]').forEach(e => { e.style.minWidth = (e.offsetWidth / parseFloat(getComputedStyle(e).fontSize) + .02).toFixed(2) + 'em'; });
};
const start = () => { if (at >= 0) return; prepare(); go(0); was = performance.now(); requestAnimationFrame(loop); };
Promise.race([document.fonts.load('900 100px Wrapped').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))]).then(start, start);
// For the checks and the video
self.wrapped = {go, answer, cards, parts, get at() { return at; }, get t() { return t; }};
}
