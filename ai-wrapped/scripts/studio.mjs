#!/usr/bin/env node
// studio.mjs: makes and checks an AI Wrapped. Needs Node 22 or newer and Google Chrome (or Chromium, or Edge).
//   node studio.mjs new <folder> [--sample]        a fresh folder with the page in it
//   node studio.mjs fit <folder>                    is every piece of text and every picture inside the screen?
//   node studio.mjs leave <folder>                  when a card goes, does everything on it go too?
//   node studio.mjs strip <folder> <out.png> 1:900 3:2500 3:5000   exact moments side by side (card:milliseconds, cards count from 0)
//        COLS=4 WIDTH=300 before the command sets how many side by side and how wide. A question shows its answer after 3200 ms, all of it by about 7500.
//   node studio.mjs film <folder> <out.png> 4:3000:next 5:700:next 3:2500:1   changes as they really play (card:wait:next, back, or an answer). W=390 H=780 before the command films a phone
//   node studio.mjs controls <folder>               tap, hold, swipe, keys, reduced motion
//   node studio.mjs colours <folder> <out.png>      the same cards in every set of colours, to choose from
//   node studio.mjs cast <folder> <out.png>         every character, with its name
//   node studio.mjs picture <folder> <out.png>      the last card as one picture, 1080 by 1350
//   node studio.mjs onefile <folder> <out.html>     the whole page in one file, to open anywhere
//   node studio.mjs video <folder> <out.mp4> [fps]  the video, 1080 by 1350, no sound. Needs ffmpeg, and Python with Pillow and numpy for the flicker check
//   node studio.mjs clean                           closes any browser this script left behind
import {spawn, spawnSync, execFileSync} from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url'; import vm from 'node:vm';

const HERE = path.dirname(fileURLToPath(import.meta.url)), PAGE = path.join(HERE, '..', 'assets', 'page'), TAG = 'aiwrapped-chrome-';
const [cmd, ...args] = process.argv.slice(2);
const z = ms => new Promise(r => setTimeout(r, ms));
const say = (...a) => console.log(...a);
const open = new Set();   // browsers we started, so that every way out closes them

function findChrome() {
  const list = [process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', path.join(os.homedir(), 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'), '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ...['PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA'].flatMap(v => process.env[v] ? [path.join(process.env[v], 'Google/Chrome/Application/chrome.exe'), path.join(process.env[v], 'Microsoft/Edge/Application/msedge.exe')] : []),
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
  const f = list.find(p => p && fs.existsSync(p));
  if (!f) throw new Error('Google Chrome was not found. Install it, or set CHROME to where it is.');
  return f;
}
if (typeof WebSocket === 'undefined') { console.error(`This needs Node 22 or newer. This is ${process.version}.`); process.exit(1); }

async function browser({w = 540, h = 675, scale = 1, before = '', calm = false} = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), TAG));
  const ch = spawn(findChrome(), ['--headless=new', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], {stdio: 'ignore'});
  const gone = new Promise(r => ch.once('exit', r)), me = {ch, dir}; open.add(me);
  let ws; const close = async () => {
    try { ws?.close(); } catch {} ch.kill(); if (await Promise.race([gone.then(() => 0), z(4000).then(() => 1)])) ch.kill('SIGKILL');
    open.delete(me); for (let i = 0; i < 5; i++) try { fs.rmSync(dir, {recursive: true, force: true}); break; } catch { await z(200); }
  };
  try {
    let port; for (let i = 0; i < 100 && !port; i++) { await z(100); try { port = +fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
    if (!port) throw new Error('Chrome did not start.');
    let t; for (let i = 0; i < 50 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x => x.type == 'page'); } catch {} if (!t) await z(100); }
    ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, no) => { ws.onopen = r; ws.onerror = () => no(new Error('Could not talk to Chrome.')); });
    let id = 0; const wait = {}, errors = [], heard = {};
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { wait[d.id]?.(d); delete wait[d.id]; } if (d.method == 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); heard[d.method]?.(d.params); };
    const send = (method, params = {}) => new Promise(r => { wait[++id] = d => r(d.result || {error: d.error}); ws.send(JSON.stringify({id, method, params})); });
    const run = async e => { const r = await send('Runtime.evaluate', {expression: e, awaitPromise: true, returnByValue: true}); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
    const size = (w, h, s = scale) => send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: s, mobile: false});
    const shot = async (type = 'png') => Buffer.from((await send('Page.captureScreenshot', {format: type, ...(type == 'jpeg' ? {quality: 88} : {optimizeForSpeed: true})})).data, 'base64');
    await send('Runtime.enable'); await send('Page.enable'); await size(w, h);
    if (calm) await send('Emulation.setEmulatedMedia', {features: [{name: 'prefers-reduced-motion', value: 'reduce'}]});
    if (before) await send('Page.addScriptToEvaluateOnNewDocument', {source: before});
    const go = async (url, ready = 'self.wrapped') => {
      await send('Page.navigate', {url});
      for (let i = 0; i < 80; i++) { await z(100); if (errors.length) throw new Error('The page has a fault: ' + errors[0]); if (await run(`!!(document.readyState=='complete'&&(${ready}))`)) return; }
      throw new Error('The page did not start.');
    };
    return {send, run, size, shot, go, close, errors, heard};
  } catch (e) { await close(); throw e; }
}
const page = (f, film = 1, palette = '') => { const p = path.resolve(f, 'index.html'); if (!fs.existsSync(p)) throw new Error('There is no index.html in ' + path.resolve(f)); if (!fs.existsSync(path.resolve(f, 'cards.js'))) throw new Error('Write cards.js first. cards.sample.js in the same folder shows how.'); return pathToFileURL(p).href + (film ? '?film' + (palette && '&palette=' + palette) : ''); };

// The page's clock, timers and animations all read a clock that we move by hand, so every picture is of an exact moment.
const CLOCK = `(()=>{const real=self.requestAnimationFrame.bind(self);self.__drawn=()=>new Promise(r=>real(()=>real(()=>r(1))));
let T=0,id=0;const Q=new Map(),R=new Map(),born=new WeakMap();performance.now=()=>T;
self.setTimeout=(f,ms=0)=>{Q.set(++id,[T+ms,f]);return id};self.clearTimeout=i=>Q.delete(i);self.requestAnimationFrame=f=>{R.set(++id,f);return id};
const anims=()=>document.getAnimations().forEach(x=>{if(!born.has(x)){born.set(x,T);x.pause()}x.currentTime=T-born.get(x)});
const one=d=>{T+=d;for(const [i,[w,f]] of [...Q])if(w<=T){Q.delete(i);f()}const r=[...R.values()];R.clear();r.forEach(f=>f(T));anims();return self.wrapped?wrapped.at:-1};
self.__tick=d=>{let at;do{const e=Math.min(d,34);d-=e;at=one(e)}while(d>.01);return at};
self.__again=()=>{const s=document.querySelector('section.on');s.classList.remove('live');void s.offsetWidth;s.classList.add('live');one(0)}})()`;
// Opens the page on the hand-moved clock, on its first card
async function onClock(folder, o = {}) {
  const b = await browser({scale: 2, before: CLOCK, ...o});
  try { await b.go(page(folder, 1, o.palette)); await b.run('document.fonts.ready.then(()=>1)'); for (let i = 0; i < 40 && (await b.run('__tick(0)')) < 0; i++) await z(100); if ((await b.run('wrapped.at')) < 0) throw new Error('The page did not start.'); return b; } catch (e) { await b.close(); throw e; }
}

// Puts pictures side by side, drawn by the browser itself
async function sheet(files, cols, out, width = 260, labels = []) {
  const b = await browser(); try {
    const html = path.join(path.dirname(files[0]), 'sheet.html');
    fs.writeFileSync(html, `<meta charset="utf-8"><body style="margin:0;background:#888;font:700 15px sans-serif"><div style="display:grid;grid-template-columns:repeat(${cols},${width}px);gap:8px;padding:8px;width:max-content">${files.map((f, i) => `<div>${labels[i] ? `<div style="background:#fff;padding:2px 6px">${labels[i]}</div>` : ''}<img src="${pathToFileURL(f).href}" style="width:100%;display:block"></div>`).join('')}</div>`);
    await b.go(pathToFileURL(html).href, '[...document.images].every(i=>i.complete)');
    const [w, h] = await b.run('[document.querySelector("div").offsetWidth,document.querySelector("div").offsetHeight]'); await b.size(w, h, 1); await z(150);
    fs.writeFileSync(out, await b.shot());
  } finally { await b.close(); }
}
const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'aiwrapped-work-'));

const shown = src => { const w = JSON.parse(vm.runInNewContext(src + '\n;JSON.stringify(WRAPPED)', {}, {timeout: 2000})); w.cards = w.cards.filter(c => !c.skip); return w; };

const DO = {
  async new([folder, sample]) {
    if (!folder) throw new Error('Say where the new folder goes.');
    if (fs.existsSync(path.join(folder, 'cards.js'))) throw new Error('There is already a Wrapped in ' + folder + '. Nothing was changed.');
    fs.cpSync(PAGE, folder, {recursive: true}); fs.copyFileSync(path.join(PAGE, '..', 'sample', 'cards.js'), path.join(folder, sample ? 'cards.js' : 'cards.sample.js'));
    say(`Made ${path.resolve(folder)}.` + (sample ? ' It holds the invented sample.' : ' Write cards.js next. cards.sample.js shows how.'));
  },

  async strip([folder, out, ...moments]) {
    let b = await onClock(folder); const dir = temp(), files = [], cols = +(process.env.COLS || 6);
    try {
      for (const m of moments) {
        const [c, ms] = m.split(':').map(Number); if (c == 0 && files.length) { await b.close(); b = await onClock(folder); } const at = await b.run('wrapped.at');
        if (at == c) await b.run(c ? `wrapped.go(${c - 1});__tick(800);wrapped.go(${c})` : '1'); else await b.run(`wrapped.go(${c})`);
        if (c == 0) await b.run('__again()');
        await b.run(`__tick(${ms})`); await b.run('__drawn()'); const f = path.join(dir, files.length + '.png'); fs.writeFileSync(f, await b.shot()); files.push(f);
      }
    } finally { await b.close(); }
    await sheet(files, Math.min(cols, files.length), out, +(process.env.WIDTH || 260), moments); fs.rmSync(dir, {recursive: true}); say(`${files.length} pictures in ${out}`);
  },

  async film([folder, out, ...jobs]) {
    const W = +(process.env.W || 540), H = +(process.env.H || 675), b = await browser({w: W, h: H}), dir = temp(), files = [], N = 14; let shots = [];
    b.heard['Page.screencastFrame'] = p => { shots.push([p.metadata.timestamp * 1000, p.data]); b.send('Page.screencastFrameAck', {sessionId: p.sessionId}); };
    try {
      await b.go(page(folder, 0)); await z(600); const count = await b.run('wrapped.cards.length');
      for (const j of jobs) {
        const [from, settle, act, step = 60] = j.split(':');
        await b.run(`wrapped.go(${from})`); await z(+settle); shots = []; await b.send('Page.startScreencast', {format: 'jpeg', quality: 70, everyNthFrame: 1}); await z(60);
        const t0 = await b.run(`${act == 'next' ? `wrapped.go(${+from + 1})` : act == 'back' ? `wrapped.go(${+from - 1})` : `wrapped.answer(${act})`};Date.now()`);
        await z(+step * N + 120); await b.send('Page.stopScreencast');
        for (let i = 0; i < N; i++) { const f = path.join(dir, String(files.length).padStart(4, '0') + '.jpg'); fs.writeFileSync(f, Buffer.from(([...shots].reverse().find(x => x[0] <= t0 + i * step + 8) || shots[0])[1], 'base64')); files.push(f); }
      }
      // Then every change with the processor held to a quarter, as on an old phone
      await b.send('Emulation.setCPUThrottlingRate', {rate: 4}); let worst = [0, ''];
      for (let f = 0; f < count - 1; f++) { const w = await b.run(`(async()=>{wrapped.go(${f});await new Promise(r=>setTimeout(r,700));let a=performance.now(),m=0;wrapped.go(${f + 1});for(const e=a+800;a<e;){await new Promise(r=>requestAnimationFrame(r));const n=performance.now();m=Math.max(m,n-a);a=n}return Math.round(m)})()`); if (w > worst[0]) worst = [w, `card ${f} to ${f + 1}`]; }
      say(`On a slow computer the longest stall in any change is ${worst[0]} ms (${worst[1]}). Over about 150 can be seen.`); say('Faults:', b.errors.length ? b.errors : 'none');
    } finally { await b.close(); }
    await sheet(files, N, out, +(process.env.WIDTH || 130)); fs.rmSync(dir, {recursive: true}); say(`Film in ${out}. One row for each change, read left to right.`);
  },

  async fit([folder, sizes = '540x675,390x740,390x844,360x640,768x1024,880x700,1280x720,1440x900']) {
    // Three browsers share the sizes, so this stays quick
    let bad = 0; const list = sizes.split(','), said = {};
    await Promise.all([0, 1, 2].filter(k => list[k]).map(async k => { const b = await browser(); try {
      await b.go(page(folder, 0)); await z(400); await b.run(`document.head.insertAdjacentHTML('beforeend','<style>section *{animation:none!important}</style>')`);
      for (const s of list.filter((_, i) => i % 3 == k)) {
        await b.size(...s.split('x').map(Number), 1); await z(150);
        const r = await b.run(`(async()=>{const o=[];for(let i=0;i<wrapped.cards.length;i++){for(const ans of wrapped.cards[i].quiz!=null?[0,1]:[0]){wrapped.go(i);await new Promise(r=>setTimeout(r,4));const s=document.querySelector('section.on');
if(ans){s.querySelector('.ask').hidden=s.querySelector('.opts').hidden=true;s.querySelector('.said').textContent='You said: something else. It was:';s.querySelector('.ans').hidden=false}
document.getAnimations().forEach(a=>{try{a.finish()}catch{a.cancel()}});
const all=[...s.querySelectorAll('h1,h2,h3,p,figcaption,button,.word,.word g,.bar,.bar i,.months,.day,.many>.c,.crowd>.c,.alone>.c,.pair,.post')],out=all.filter(e=>!e.closest('.post')||e.matches('.post')).map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.width&&(r.bottom>innerHeight+1||r.top<-1||r.right>innerWidth+1||r.left<-1));
for(const t of s.querySelectorAll('.pg>div:not(.head)'))if(t.scrollHeight>t.clientHeight+2||t.scrollWidth>t.clientWidth+2)out.push([t,{bottom:innerHeight+t.scrollHeight-t.clientHeight,top:0,right:innerWidth+t.scrollWidth-t.clientWidth,left:0}]);
const over=([e,r])=>Math.max(r.bottom-innerHeight,-r.top,r.right-innerWidth,-r.left),w=out.sort((a,b)=>over(b)-over(a))[0];
if(w)o.push('card '+i+(ans?' answer':'')+': "'+(w[0].innerText?.trim().replace(/\\s+/g,' ').slice(0,34)||w[0].className.baseVal||w[0].className||w[0].tagName)+'" is '+Math.round(over(w))+' px too far '+(w[0].matches('.pg>div')?'for its tile':(d=>['down','up','right','left'][d.indexOf(Math.max(...d))])([w[1].bottom-innerHeight,-w[1].top,w[1].right-innerWidth,-w[1].left])))}wrapped.go(i?0:1)}return o})()`);
        said[s] = (`${s.padEnd(9)} ${r.length ? r.join('; ') : 'all inside'}`); if (s == '540x675') bad += r.length;
      }
    } finally { await b.close(); } }));
    list.forEach(x => say(said[x]));
    say(bad ? 'The first size is the video. Fix those before making it.' : 'The video size is clean. On other sizes a card that is too tall can be scrolled, but shorten it if you can.');
    if (bad) process.exitCode = 1;
  },

  // When a card goes, does every single thing on it go too? Anything named here would be left standing.
  async leave([folder]) {
    const b = await browser(); try {
      await b.go(page(folder, 0)); await z(400); await b.run(`document.head.insertAdjacentHTML('beforeend','<style>section *{animation:none!important}</style>')`);
      const [n, left] = await b.run(`(async()=>{const o=new Set();let n=0;for(let i=0;i<wrapped.cards.length;i++)for(const ans of wrapped.cards[i].quiz!=null?[0,1]:[0]){wrapped.go(i?0:1);wrapped.go(i);await new Promise(r=>setTimeout(r,4));const s=document.querySelector('section.on');
if(ans){s.querySelector('.ask').hidden=s.querySelector('.opts').hidden=true;s.querySelector('.said').textContent='It was';s.querySelector('.ans').hidden=false}const P=wrapped.parts(s);
for(const e of s.querySelectorAll('.in *')){if(!e.getClientRects().length||e.closest('svg')&&e.tagName!='svg')continue;const c=getComputedStyle(e);if(e.tagName!='svg'&&![...e.childNodes].some(t=>t.nodeType==3&&t.textContent.trim())&&c.borderTopWidth=='0px'&&c.backgroundColor=='rgba(0, 0, 0, 0)')continue;
n++;if(!P.some(p=>p.contains(e)))o.add('card '+i+(ans?' answer':'')+': "'+((e.textContent||'').trim().slice(0,30)||(e.closest('.c,.word,.day')||e).className)+'"')}}return [n,[...o]]})()`);
      say(left.length ? `Left standing when the card goes:\n${left.join('\n')}\nAdd it to the list called parts in play.js.` : `Everything leaves with its card (${n} things looked at).`); if (left.length) process.exitCode = 1;
    } finally { await b.close(); }
  },

  async controls([folder]) {
    let b = await browser({w: 390, h: 780}); const o = []; const ok = (n, good, extra = '') => { o.push(`${good ? 'ok  ' : 'BAD '} ${n}${extra ? ' (' + extra + ')' : ''}`); if (!good) process.exitCode = 1; };
    try {
      await b.go(page(folder, 0)); await z(700); const at = () => b.run('wrapped.at'), t = () => b.run('wrapped.t');
      const mouse = (type, x, y) => b.send('Input.dispatchMouseEvent', {type, x, y, button: 'left', clickCount: 1}), tap = async (x, y) => { await mouse('mousePressed', x, y); await z(40); await mouse('mouseReleased', x, y); }, key = k => b.send('Input.dispatchKeyEvent', {type: 'keyDown', key: k, code: k == ' ' ? 'Space' : k});
      await tap(300, 500); await z(200); ok('tap goes on', await at() == 1); await tap(40, 500); await z(200); ok('tap on the left goes back', await at() == 0);
      await mouse('mousePressed', 300, 500); await z(400); const t1 = await t(); await z(900); const t2 = await t(); await mouse('mouseReleased', 300, 500); ok('hold pauses', t2 - t1 < 60 && await at() == 0);
      await z(200); await mouse('mousePressed', 300, 500); await mouse('mouseMoved', 200, 500); await mouse('mouseReleased', 180, 505); await z(200); ok('swipe goes on', await at() == 1);
      await key(' '); const p1 = await t(); await z(700); ok('space pauses', await t() - p1 < 60); await key(' ');
      const q = await b.run('wrapped.cards.findIndex(c=>c.quiz!=null)');
      if (q >= 0) { await b.run(`wrapped.go(${q})`); await z(2200); const [x, y] = await b.run(`(()=>{const r=document.querySelectorAll('section.on .opt')[wrapped.cards[${q}].quiz?0:1].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); await tap(x, y); await z(800); ok('an answer can be tapped', await b.run(`document.querySelector('section.on .said').textContent.startsWith('You said')`)); }
      await b.run('wrapped.go(0)'); const want = await b.run('wrapped.cards[0].ms'); await z(want + 500); ok('moves on by itself', await at() == 1); ok('no faults on the page', !b.errors.length, b.errors[0]);
    } finally { await b.close(); }
    b = await browser({w: 390, h: 780, calm: true});
    try { await b.go(page(folder, 0)); await z(5500); ok('with reduced motion it waits, and shows Next', await b.run('wrapped.at==0&&getComputedStyle(document.querySelector("#next")).opacity=="1"')); } finally { await b.close(); }
    say(o.join('\n'));
  },

  async colours([folder, out]) {
    const dir = temp(), files = [], labels = [], names = ['harbour', 'orchard', 'sorbet', 'sunset'];
    const rows = await Promise.all(names.map(async n => { const b = await onClock(folder, {scale: 1, palette: n}); try {
      const row = [], plain = await b.run('wrapped.cards.map((c,i)=>c.quiz==null?i:-1).filter(i=>i>=0)'); for (const i of [...new Set([plain[0], plain[1], plain[3] ?? plain[1], plain.at(-1)])]) { if (i) await b.run(`wrapped.go(${i})`); else await b.run('__again()'); await b.run('__tick(3900)'); await b.run('__drawn()'); const f = path.join(dir, `${n}-${i}.png`); fs.writeFileSync(f, await b.shot()); row.push(f); } return row; } finally { await b.close(); } }));
    rows.forEach((r, i) => r.forEach((f, j) => { files.push(f); labels.push(j ? '&nbsp;' : names[i]); }));
    await sheet(files, rows[0].length, out, 250, labels); fs.rmSync(dir, {recursive: true}); say(`${names.join(', ')}: ${out}`);
  },

  async cast([folder, out]) {
    const b = await browser({w: 1400, h: 900}), html = path.join(path.resolve(folder), '_cast.html');
    try {
      const cards = fs.existsSync(path.join(folder, 'cards.js')) ? 'cards.js' : 'cards.sample.js';
      fs.writeFileSync(html, `<meta charset="utf-8"><body style="margin:0;background:#fff;font:700 15px sans-serif;text-align:center"><div id="g" style="display:grid;grid-template-columns:repeat(7,1fr);gap:12px;padding:12px"></div><script src="pen.js"></script><script src="${cards}"></script><script>Object.assign(K,PALETTES[WRAPPED.palette]||{},WRAPPED.colours||{})</script><script src="cast.js"></script><script src="my-cast.js"></script><script>g.innerHTML=Object.keys(C).map(k=>'<div style="background:#eef1f1"><svg viewBox="-14 0 328 300">'+C[k]({seed:k.length*13+k.charCodeAt(0)})+'</svg>'+k+'</div>').join('');self.ready=1</script>`);
      await b.go(pathToFileURL(html).href, 'self.ready'); await b.size(1400, await b.run('g.offsetHeight'), 1); await z(150); fs.writeFileSync(out, await b.shot()); say(out);
    } finally { await b.close(); fs.rmSync(html, {force: true}); }
  },

  async picture([folder, out]) {
    const b = await onClock(folder, {w: 1080, h: 1350, scale: 1});
    try {
      const kind = await b.run('wrapped.cards.at(-1).kind'); if (kind != 'picture') throw new Error('The last card is not a picture card.');
      await b.run(`wrapped.go(wrapped.cards.length-1);document.head.insertAdjacentHTML('beforeend','<style>#bar,.side,#edge{display:none!important}.post{position:fixed!important;inset:0;width:1080px!important;height:1350px;aspect-ratio:auto!important;border:0!important;border-radius:0!important;z-index:99}.in{container-type:normal!important}</style>');__tick(4000)`);
      await b.run('__drawn()'); fs.writeFileSync(out, await b.shot()); say(`${out}, 1080 by 1350`);
    } finally { await b.close(); }
  },

  async onefile([folder, out]) {
    // Only what is shown goes in: no left-out cards, no comments. Anyone can read the inside of a page.
    const rd = f => { const s = fs.readFileSync(path.join(folder, f), 'utf8'); return f == 'cards.js' ? `/*SHOWN*/const WRAPPED = ${JSON.stringify(shown(s)).replace(/</g, '\\u003c')};/*END*/` : f == 'my-cast.js' ? `/*SHOWN*/${s.replace(/^\s*\/\/.*$/gm, '').replace(/\s+\/\/ .*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')}/*END*/` : s; };
    const font = fs.readFileSync(path.join(folder, 'urbanist.woff2')).toString('base64');
    const html = rd('index.html').replace(/<link rel="stylesheet" href="page.css">/, () => `<style>${rd('page.css').replace('url(urbanist.woff2)', `url(data:font/woff2;base64,${font})`)}</style>`)
      .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${rd(f).replace(/<\/script/g, '<\\/script')}</script>`);
    fs.writeFileSync(out, html); say(`${out}, ${Math.round(html.length / 1024)} KB, everything inside it`);
  },

  async video([folder, out, fps = 30]) {
    fps = +fps; const ff = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version']);
    if (ff.error || ff.status) { say('ffmpeg is not on this computer, so there is no video. The page and the single picture still work, and both can be posted or shared. To make a video later, install ffmpeg and run this again.'); return; }
    const dir = temp(); try {
      let b = await onClock(folder); const count = await b.run('wrapped.cards.length'); await b.close();
      const jobs = [], per = Math.max(1, Math.ceil(count / Math.max(2, Math.min(8, Math.floor(os.cpus().length / 2))))); for (let a = 0; a < count; a += per) jobs.push([a, Math.min(count, a + per)]);
      const began = Date.now(), step = 1000 / fps;
      await Promise.all(jobs.map(async ([A, B]) => {
        const b = await onClock(folder); try {
          let at = 0, n = 0; const part = path.join(dir, String(A).padStart(3, '0')); fs.mkdirSync(part);
          if (A == 0) await b.run('__again();__tick(260)'); if (A > 1) at = await b.run(`wrapped.go(${A - 1});__tick(0)`);
          while (A > 0 && at < A) at = await b.run(`__tick(${step})`);   // play the card before, unseen, so that its way out is right
          for (;;) {
            await b.run('__drawn()');   // without this wait some pictures miss parts that are still being drawn
            fs.writeFileSync(path.join(part, String(n++).padStart(5, '0') + '.png'), await b.shot()); at = await b.run(`__tick(${step})`);
            if (at >= B || B >= count && at == count - 1 && await b.run('wrapped.t>=wrapped.cards.at(-1).ms')) break;
            if (n > fps * 60 * (B - A) || b.errors.length) throw new Error(`stuck on card ${at}: ${b.errors[0] || 'it never ended'}`);
          }
        } finally { await b.close(); }
      }));
      const all = fs.readdirSync(dir).sort().flatMap(p => fs.readdirSync(path.join(dir, p)).sort().map(f => path.join(dir, p, f))), flat = path.join(dir, 'all'); fs.mkdirSync(flat);
      all.forEach((f, i) => fs.renameSync(f, path.join(flat, String(i).padStart(5, '0') + '.png')));
      say(`${all.length} pictures drawn in ${Math.round((Date.now() - began) / 1000)} seconds`);
      const py = ['python3', 'python'].find(p => spawnSync(p, ['-c', 'import PIL,numpy']).status === 0), look = path.resolve(out).replace(/\.\w+$/, '') + ' - odd pictures.png';
      if (!py) say('NOT CHECKED for flicker: Python with Pillow and numpy is missing. Watch the video closely, or install them and run this again.');
      else say(execFileSync(py, [path.join(HERE, 'flicker.py'), flat, String(fps), look]).toString().trim());
      execFileSync(process.env.FFMPEG || 'ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(flat, '%05d.png'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-movflags', '+faststart', out]);
      say(`${out}, ${Math.round(all.length / fps)} seconds, 1080 by 1350, ${(fs.statSync(out).size / 1e6).toFixed(1)} MB, no sound`);
    } finally { fs.rmSync(dir, {recursive: true, force: true}); }
  },

  async clean() {
    let n = 0;   // only browsers whose own studio.mjs is gone, so another one at work is left alone
    if (process.platform == 'win32') { const r = spawnSync('powershell', ['-NoProfile', '-Command', `$a=Get-CimInstance Win32_Process; $ids=$a.ProcessId; $p=$a | Where-Object {$_.CommandLine -like '*${TAG}*' -and $_.CommandLine -notlike '*--type=*' -and $_.Name -match 'chrome|msedge' -and $ids -notcontains $_.ParentProcessId}; $p | ForEach-Object {Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue}; @($p).Count`]); n = +String(r.stdout).trim() || 0; }
    else for (const l of spawnSync('ps', ['axww', '-o', 'pid=,ppid=,command=']).stdout.toString().split('\n')) { const [pid, ppid] = l.trim().split(/\s+/).map(Number); if (l.includes('--user-data-dir=') && l.includes(TAG) && !l.includes('--type=') && ppid == 1) try { process.kill(pid); n++; } catch {} }
    const busy = process.platform == 'win32' ? '' : spawnSync('ps', ['axww', '-o', 'command=']).stdout.toString();
    for (const f of fs.readdirSync(os.tmpdir())) { const p = path.join(os.tmpdir(), f); if (f.startsWith(TAG) && !busy.includes(f) || f.startsWith('aiwrapped-work-')) try { if (Date.now() - fs.statSync(p).mtimeMs > 36e5 || f.startsWith(TAG) && busy) fs.rmSync(p, {recursive: true, force: true}); } catch {} }
    say(n ? `Closed ${n} left-over browser${n > 1 ? 's' : ''}.` : 'No browser was left running.');
  },
};
const bail = () => { for (const {ch, dir} of open) { ch.kill('SIGKILL'); try { fs.rmSync(dir, {recursive: true, force: true}); } catch {} } };
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { bail(); process.exit(1); });
if (!DO[cmd]) { say(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 15).map(l => l.replace(/^\/\/ ?/, '')).join('\n')); process.exit(cmd ? 1 : 0); }
try { await DO[cmd](args); } catch (e) { console.error(String(e.message || e)); process.exitCode = 1; } finally { bail(); }
