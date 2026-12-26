// The pen: how every line is drawn. Nothing here is ever straight, and every outline is drawn twice so it is thicker in some places.
// A character is a function that returns shapes inside a 300 by 300 box, feet at about y = 285.
const PALETTES = {
  harbour: {sun:'#ffd60a', clay:'#ff6a3d', rose:'#ff86b3', leaf:'#12c48b', sky:'#2fbcff', grape:'#9a94ff', stone:'#d9dee2', paper:'#ffffff', dark:'#2b3fd6'},
  orchard: {sun:'#ffc400', clay:'#ff4b33', rose:'#ff8f7d', leaf:'#7dd321', sky:'#1fd6bd', grape:'#cf7bff', stone:'#e0dccf', paper:'#ffffff', dark:'#7a1fa2'},
  sorbet:  {sun:'#ffe92e', clay:'#ff8347', rose:'#ff7dd3', leaf:'#4fe88b', sky:'#4fcaff', grape:'#bb85ff', stone:'#e2dde8', paper:'#ffffff', dark:'#8a2be2'},
  sunset:  {sun:'#ffb300', clay:'#ff5c1a', rose:'#ff7391', leaf:'#c6dc1f', sky:'#13c6db', grape:'#b57bff', stone:'#e3dcd6', paper:'#ffffff', dark:'#5b21b6'},
};
const K = {...PALETTES.harbour};   // the colours in use; the page fills this in from cards.js
const INK = '#0a0a0a';
const C = {};                      // C.name(options) returns the drawing of one character

const Pen = (() => {
  let seed = 1, W = 13, bare = false;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
  const pts = s => s.trim().split(/\s+/).map(p => p.split(',').map(Number));
  const f = n => n.toFixed(1);
  // Split long edges and nudge each point.
  function rough(p, closed, amt) {
    const out = [], n = p.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i], b = p[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      out.push([a[0] + rnd() * amt, a[1] + rnd() * amt]);
      const k = Math.floor(d / 70);
      for (let j = 1; j <= k; j++) { const t = j / (k + 1); out.push([a[0] + (b[0] - a[0]) * t + rnd() * amt * 1.5, a[1] + (b[1] - a[1]) * t + rnd() * amt * 1.5]); }
    }
    if (!closed) out.push(p[n - 1]);
    return out;
  }
  // A smooth curve through the points. k is how round: .05 boxy, .17 soft.
  function path(p, closed, k) {
    const n = p.length, g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
    let d = `M${f(p[0][0])} ${f(p[0][1])}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
      d += `C${f(b[0] + (c[0] - a[0]) * k)} ${f(b[1] + (c[1] - a[1]) * k)} ${f(c[0] - (e[0] - b[0]) * k)} ${f(c[1] - (e[1] - b[1]) * k)} ${f(c[0])} ${f(c[1])}`;
    }
    return d + (closed ? 'Z' : '');
  }
  const ink = w => `stroke="${INK}" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"`;
  // shape: a closed outline with a fill
  const shape = (s, fill, k = .17, amt = 8, w = W) => {
    const p = pts(s), a = path(rough(p, 1, amt), 1, k), b = path(rough(p, 1, amt), 1, k);
    return `<path d="${a}" fill="${bare ? '#fff' : fill}" ${ink(w)}/><path d="${b}" fill="none" ${ink(w * .72)}/>`;
  };
  // line: an open stroke. thin is 1 for full width
  const line = (s, thin = 1, k = .17, amt = 6) => {
    const p = pts(s), w = W * thin;
    return `<path d="${path(rough(p, 0, amt), 0, k)}" fill="none" ${ink(w)}/><path d="${path(rough(p, 0, amt), 0, k)}" fill="none" ${ink(w * .7)}/>`;
  };
  const dot = (x, y, r = 8) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${INK}"/>`;
  // eye: dx, dy is where it looks
  const eye = (x, y, r = 17, dx = 4, dy = 4) => {
    const keep = bare; bare = false;
    const s = shape(`${x - r},${y} ${x - r * .6},${y - r * 1.05} ${x + r * .6},${y - r * 1.05} ${x + r},${y} ${x + r * .6},${y + r * 1.05} ${x - r * .6},${y + r * 1.05}`, '#fff', .17, 2, W * .75);
    bare = keep; return s + dot(x + dx, y + dy, r * .42);
  };
  const shut = (x, y, r = 14) => line(`${x - r},${y - 3} ${x},${y + 6} ${x + r},${y - 3}`, .8);
  const smile = (x, y, r = 24, up = 14) => line(`${x - r},${y} ${x},${y + up} ${x + r},${y - 4}`, .8);
  const foot = (x, y, d = 1) => line(`${x},${y} ${x + 20 * d},${y + 3}`, 1.5, .17, 2);
  const leg = (x, y, x2, y2, d = 1) => line(`${x},${y} ${(x + x2) / 2 + 4 * d},${(y + y2) / 2} ${x2},${y2}`) + foot(x2, y2, d);
  // draw(name, seed, fn): adds a character. Same seed, same wobble.
  const draw = (name, sd, fn) => C[name] = (o = {}) => { seed = (o.seed || sd) * 7919; W = o.w || 13; bare = !!o.bare; return fn(o); };
  // box: a hand-drawn frame that stretches to fit whatever is inside
  const box = (fill, sd = 1, wide = 3) => {
    seed = sd * 7919; W = 13; bare = false;
    const w = 100 * wide, p = rough(pts(`6,8 ${w - 7},6 ${w - 6},92 7,94`), 1, 5);
    return `<svg class="bx" viewBox="0 0 ${w} 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path(p, 1, .05)}" fill="${fill}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  };
  return {shape, line, dot, eye, shut, smile, foot, leg, draw, box};
})();
