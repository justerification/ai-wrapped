// The kinds of card. Each takes one entry from cards.js and returns the inside of the card.
// In any `text`, [1,250] makes a boxed number that counts up. *word* keeps words on one line.
// A card with skip: true stays in the file but is not shown.
WRAPPED.cards = WRAPPED.cards.filter(c => !c.skip);
Object.assign(K, PALETTES[new URLSearchParams(location.search).get('palette') || WRAPPED.palette] || {}, WRAPPED.colours || {});
const Kinds = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[m]));
  const fill = k => K[k] || k || K.paper;
  let nth = 0;
  // A character: how it enters (wl and wr walk, fall, pop, peek), and when, in seconds.
  const who = (k, how = 'pop', d = .6, o = {}, cls = '') => {
    if (!C[k]) throw new Error('No character called "' + k + '". Draw it in my-cast.js or pick one from cast.js.');
    return `<span class="c ${how} ${cls}" style="--d:${d}s;--n:${nth++ % 12}"><i>${[0, 1, 2].map(i => `<svg viewBox="-14 0 328 300" aria-hidden="true">${C[k]({...o, seed: k.length * 13 + k.charCodeAt(0) + i * 101})}</svg>`).join('')}</i></span>`;
  };
  const word = (t, d = .3) => `<svg class="word" viewBox="0 0 1080 330" role="img" aria-label="${esc(t)}" style="--d:${d}s"><text x="540" y="300" text-anchor="middle" font-family="Wrapped,Arial,sans-serif" font-weight="900" font-size="400" stroke="${INK}" stroke-width="10" stroke-linejoin="round" fill="${INK}">${esc(t)}</text></svg>`;
  // A big header names what the card is about: 'my hours', or two lines such as ['what I can', 'do better']. Each line fills the width by itself.
  const head = (t, d = .3) => { if (!t) throw new Error('This card needs a `word`: the big header that says what the card is about.'); return [].concat(t).map((w, i) => word(w, d + i * .25)).join(''); };
  const top = c => `<div class="top"><p>${esc(c.top?.[0])}</p><p>${esc(c.top?.[1])}</p></div>`;
  const l = (d, h, cls = 'say', tag = 'p') => h ? `<${tag} class="l ${cls}" style="--d:${d}s">${h}</${tag}>` : '';
  let box = 4;
  const rich = (t, c, at = 1000) => esc(t).replace(/\*([^*]+)\*/g, '<span style="white-space:nowrap">$1</span>').replace(/\[([^\]]+)\]/g, (_, n) => {
    const to = +n.replace(/[^0-9.]/g, ''), before = n.match(/^[^0-9]*/)[0], after = n.match(/[^0-9]*$/)[0];
    return `<span class="k">${Pen.box(fill(c.box), ++box, 2.6)}<span data-to="${to}" data-at="${at}" data-pre="${before}" data-post="${after}">${n}</span></span>`;
  });
  const line = (c, at) => l(.3, rich(c.text, c, at), 'line', 'h2');
  const mid = h => `<div class="mid">${h}</div>`;
  const fig = (k, b, s, how, d, o) => `<figure>${who(k, how, d, o)}<figcaption class="l" style="--d:${d + .8}s"><b>${esc(b)}</b>${esc(s)}</figcaption></figure>`;
  const dots = (days, gap, cols) => `<div class="dots" style="--cols:${cols};--gap:${gap}s" aria-hidden="true">${[...days].map((d, i) => `<i style="--n:${i};--c:${d == '2' ? K.clay : d == '1' ? INK : '#fff'}"></i>`).join('')}</div>`;
  // hours: 24 numbers, one for each hour from midnight
  const hours = h => { const m = Math.max(...h), hot = h.indexOf(m); return `<div class="day" aria-hidden="true">${h.map((v, i) => `<i style="--v:${v / m * 100};--n:${i};--c:${i == hot ? K.clay : i < 7 || i > 18 ? K.dark : '#fff'}"></i>`).join('')}</div>`; };
  const clock = h => h == 0 ? 'midnight' : h == 12 ? 'noon' : h < 12 ? h + 'am' : h - 12 + 'pm';
  const bars = (rows, colour) => { const m = Math.max(...rows.map(r => r[1])) * 1.16; return `<div class="bars">${rows.map(([n, v, t], i) => `<div class="bar l" style="--d:${1.2 + i * .16}s"><span>${esc(n)}</span><span class="track"><div style="--v:${v / m * 100};--d:${1.35 + i * .16}s">${Pen.box(i ? '#fff' : fill(colour), i + 3, Math.max(1.5, v / m * 9))}<i>${esc(t ?? v)}</i></div></span></div>`).join('')}</div>`; };
  // The eight kinds of prompter, the same for everyone, so that people can compare. In cards.js: type: 'detective'.
  const TYPES = [['map', 'planner'], ['hat', 'boss'], ['bag', 'student'], ['lens', 'detective'], ['scales', 'judge'], ['clover', 'gambler'], ['bubble', 'talker'], ['vase', 'sculptor']];
  // Everyone walks on in white, then the person's own type gets its colour
  const types = c => { const mine = TYPES.find(r => r[1] == c.type)?.[0]; if (!mine) throw new Error(`There is no kind of prompter called "${c.type}". The eight are: ${TYPES.map(r => r[1]).join(', ')}`);
    return `<div class="types">${TYPES.map(([k, n], i) => `<figure class="${k == mine ? 'mine' : ''}"><div>${who(k, 'peek', 1.5 + i * .1, {bare: 1})}${k == mine ? who(k, 'pop', 3, {}, 'ink') : ''}</div><figcaption class="l" style="--d:${1.9 + i * .1}s"><b>${esc(n)}</b></figcaption></figure>`).join('')}</div>`; };
  const arrow = d => `<svg viewBox="0 0 190 90" aria-hidden="true">${['M10 48 C50 34 90 60 172 42', 'M132 12 C146 24 160 34 174 42 C160 54 148 64 138 80'].map((p, i) => `<path style="--d:${d + i * .25}s" pathLength="1" d="${p}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;

  const make = {
    cover: c => top(c) + `<div class="cov">${c.words.map((w, i) => word(w, .15 + i * .3)).join('')}</div><div class="crowd">${c.cast.map((k, i) => who(k, (i % 4 < 2 ? 'wl' : 'wr') + ' hop', .9 + (i % 4 == 0 || i % 4 == 3 ? .24 : 0) + Math.floor(i / 4) * .26)).join('')}</div>` + l(2.1, esc(c.line), '', 'h2'),
    // days: one character a day. 0 nothing, 1 a day with Claude, 2 part of the longest run
    days: c => top(c) + mid(line(c) + dots(c.days, Math.min(.03, 2.6 / c.days.length), Math.max(12, Math.round(Math.sqrt(c.days.length * 1.7)))) + l(3.6, esc(c.note))),
    months: c => { const m = Math.max(...c.months.map(r => r[1])); return top(c) + mid(line(c, 1500) + `<div class="months" style="--cols:${c.months.length};--hot:${K.clay}">${c.months.map(([n, v], i) => `<div class="${v == m ? 'hot' : ''}"><span>${esc(n)}</span>${Array.from({length: Math.round(v / c.brick)}, (_, j) => `<i style="--m:${i};--n:${j}"></i>`).join('')}<b class="l" style="--d:${1.5 + i * .24}s">${v}</b></div>`).join('')}</div>` + l(3.6, esc(c.note), 'small')); },
    question: (c, id, of) => top({top: [`Guess ${id} of ${of}`, c.top]}) + `<div class="ask">${head(c.word)}</div>` + mid(`<h2 class="l" style="--d:.9s">${esc(c.ask)}</h2><div class="opts" style="--hover:${K.sun}">${c.options.map((o, i) => `<button class="opt l" data-i="${i}" style="--d:${1.25 + i * .13}s">${Pen.box('#fff', id * 7 + i, 10)}<span>${esc(o)}</span></button>`).join('')}</div><div class="ans" hidden tabindex="-1"><div class="lead"><div>${l(.38, ' ', 'say said')}${l(.6, esc(c.title), '', 'h2')}</div>${who(c.who || TYPES.find(r => r[1] == c.type)?.[0], 'wr', .5)}</div>${l(1, esc(c.text))}${c.bars ? bars(c.bars, c.bar) : ''}${c.hours ? `<div>${hours(c.hours)}<div class="ticks"><span>midnight</span><span>noon</span><span>11pm</span></div></div>` : ''}${c.type ? types(c) : ''}${l(2.4, esc(c.note), 'small')}</div>`),
    things: c => { const n = c.things.length, cols = n > 4 ? 3 : 2; return top(c) + head(c.word) + mid(`<div class="grid ${n == 3 ? 'odd' : ''}" style="--cols:${cols}">${c.things.map((r, i) => fig(...r, (cols == 2 ? (n == 3 && i == 2 ? ['peek'] : ['wl', 'wr']) : ['wl', 'peek', 'wr'])[n == 3 && i == 2 ? 0 : i % cols], .5 + i * .2)).join('')}</div>`); },
    race: c => { const m = Math.max(...c.lanes.map(r => r[2])); return top(c) + mid(line(c) + `<div class="race">${c.lanes.map(([k, n, v], i) => `<div class="lane"><span class="l" style="--d:.8s">${esc(n)}</span><div class="go" style="--v:${v / m * 88};--d:1s">${Pen.box(i ? K.sky : K.sun, 31 + i, 6)}${who(k, '', 0)}</div></div>`).join('')}</div>` + l(3.2, esc(c.note), 'small')); },
    night: c => top(c) + mid(line(c, 1100) + `<div class="night">${who(c.who, 'peek', .7)}<div class="march">${Array.from({length: 7}, () => `<span class="hop">${who(c.walker, '', 0)}</span>`).join('')}</div></div>` + l(2.2, esc(c.note), 'small')),
    many: c => { const n = c.count, cols = Math.max(3, Math.ceil(Math.sqrt(n * 1.4))); return top(c) + mid(line(c, 700) + `<div class="many" style="--cols:${Math.min(cols, 10)};--h:${Math.min(24, 46 / Math.ceil(n / Math.min(cols, 10))).toFixed(1)}vh">${Array.from({length: n}, (_, i) => who(c.who, 'pop hop', +(.7 + i * Math.min(.09, 1.6 / n)).toFixed(3))).join('')}</div>` + l(2.4, esc(c.note))); },
    grew: c => top(c) + mid(line(c) + `<div class="pairs">${c.pairs.map(([a, at, b, bt], i) => `<div class="pair">${fig(a, at, '', 'wl', .6 + i * .5)}${arrow(1.3 + i * .5)}${fig(b, bt, '', 'pop', 1.7 + i * .5)}</div>`).join('')}</div>` + l(3.6, esc(c.note), 'small')),
    better: c => top(c) + head(c.word) + mid(`<div class="tips">${l(.9, esc(c.title), '', 'h2')}${l(1.2, esc(c.text))}</div>` + (c.form ? `<div class="note l" style="--d:3s">${Pen.box('#fff', 77, 5)}<p>${esc(c.form[0])}</p><p class="say">${esc(c.form[1])}</p></div>` : '')),
    // plain: one sentence and one character, for anything that has no kind of its own
    plain: c => top(c) + mid(line(c) + `<div class="alone">${who(c.who, c.how || 'peek', .7)}</div>` + l(2.2, esc(c.note))),
    picture: c => mid(`<div class="post pop" style="--d:.45s;--paper:${K.paper}"><div class="pg"><div class="head"><h1>${c.words.map(esc).join('<br>')}</h1><p>${esc(c.side)}</p></div>${c.tiles.map(t => t.cast
      ? `<div class="wide" style="grid-column:1/7;background:${fill(t.bg)}"><p><b>${esc(t.big)}</b>${esc(t.text)}</p><div class="row" style="--cols:${Math.ceil(t.cast.length / (t.cast.length > 6 ? 2 : 1))}">${t.cast.map(k => who(k, '', 0)).join('')}</div></div>`
      : `<div class="half" style="grid-column:span 3;background:${fill(t.bg)}">${t.first ? esc(t.first) : ''}<b class="${t.big.length > 5 ? 'long' : ''}">${esc(t.big)}</b><span class="t" ${t.who ? '' : 'style="max-width:none"'}>${esc(t.text)}</span>${t.days ? dots(t.days, 0, Math.ceil(Math.sqrt(t.days.length * 4.6))) : ''}${t.hours ? hours(t.hours) : ''}${t.who ? who(t.who, '', 0, {}, 'art') : ''}</div>`).join('')}</div></div>`),
  };
  const plainText = s => String(s || '').replace(/[\[\]*]/g, '');
  const film = new URLSearchParams(location.search).has('film');   // in the video nobody can tap, so a question waits 3 seconds, not 9
  const LENGTH = {cover: 4000, days: 5000, months: 5000, question: film ? 3200 : 9000, things: 4200, race: 4400, night: 4800, many: 4600, grew: 5200, better: 6500, plain: 4200, picture: 5600};
  const of = WRAPPED.cards.filter(c => c.kind == 'question').length; let q = 0;
  return WRAPPED.cards.map((c, i) => {
    if (!make[c.kind]) throw new Error(`Card ${i + 1}: there is no kind called "${c.kind}". Kinds: ${Object.keys(make).join(', ')}`);
    const quiz = c.kind == 'question';
    return {id: c.id || 'card' + i, kind: c.kind, g: fill(c.bg), ms: c.ms || LENGTH[c.kind], html: make[c.kind](c, quiz ? ++q : 0, of),
      name: plainText(c.text && !quiz ? c.text : c.ask || c.title || c.line || [].concat(c.word).join(' ') || WRAPPED.title), quiz: quiz ? c.answer : null, hold: c.hold || 5000, last: i == WRAPPED.cards.length - 1};
  });
})();
