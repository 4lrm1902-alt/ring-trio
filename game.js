{
const $ = id => document.getElementById(id);
const CN = ['赤', '黄', '青', '白'], SN = ['小', '中', '大'];
const HEX = ['#ff5a43', '#ffc930', '#4bb4f5', '#fbf3e6'], DARK = ['#a82a1c', '#b27c00', '#1d6fa8', '#a99d8b'], LITE = ['#ffb2a2', '#fff0a8', '#c0e6ff', '#ffffff'];
const R = [8, 25, 42];

/* ---- ルール ---- 溝番号 = マス*3 + サイズ */
const ROWS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const LINES = [];
for (const [a, b, c] of ROWS) {
  for (let s = 0; s < 3; s++) LINES.push([a*3+s, b*3+s, c*3+s]);
  LINES.push([a*3, b*3+1, c*3+2], [a*3+2, b*3+1, c*3]);
}
for (let k = 0; k < 9; k++) LINES.push([k*3, k*3+1, k*3+2]);
const MASK = LINES.map(l => l.reduce((m, x) => m | 1 << x, 0));
const AT = Array.from({length: 27}, (_, x) => MASK.filter(m => m >> x & 1));
const SIZE = [0, 1, 2].map(s => { let m = 0; for (let k = 0; k < 9; k++) m |= 1 << k*3+s; return m; });
const pop = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; };
const left = (occ, c, s) => 3 - pop(occ[c] & SIZE[s]);
const all = occ => occ[0] | occ[1] | occ[2] | occ[3];

function orderOf(n, free, per = 2) {
  if (n === 2 && per === 2) return free ? [{p:0,cs:[0,2]},{p:1,cs:[1,3]}] : [{p:0,cs:[0]},{p:1,cs:[1]},{p:0,cs:[2]},{p:1,cs:[3]}];
  return Array.from({length: n}, (_, i) => ({p: i, cs: [i]}));
}
function moves(occ, turn) {
  const full = all(occ), out = [];
  for (const c of turn.cs) for (let s = 0; s < 3; s++) if (left(occ, c, s))
    for (let k = 0; k < 9; k++) if (!(full >> k*3+s & 1)) out.push([c, k*3+s]);
  return out;
}
const wins = (bits, x) => AT[x].some(m => (bits & m) === m);

/* ---- CPU：自分 対 残り全員 のαβ探索 ---- */
function evalFor(occ, mine) {
  const full = all(occ); let v = 0;
  for (const m of MASK) {
    const f = full & m; if (!f) continue;
    for (let c = 0; c < 4; c++) if ((occ[c] & m) === f) { v += (mine[c] ? 1 : -1) * (pop(f) === 2 ? 9 : 1); break; }
  }
  return v;
}
function think(occ, order, t, level) {
  const me = order[t].p, mine = [0,0,0,0];
  order.forEach(o => { if (o.p === me) o.cs.forEach(c => mine[c] = 1); });
  occ = occ.slice();
  let root = moves(occ, order[t]).sort(() => Math.random() - .5);
  const win = root.find(([c, x]) => wins(occ[c] | 1 << x, x));
  if (win) return win;
  if (level === 1 && Math.random() < .55) return root[0];
  const end = performance.now() + (level === 3 ? 450 : 200), STOP = {};
  let n = 0;
  const search = (i, d, a, b) => {
    if (!(++n & 255) && performance.now() > end) throw STOP;
    let ms = [], k = 0;
    while (k < order.length && !(ms = moves(occ, order[i])).length) { i = (i + 1) % order.length; k++; }
    if (!ms.length) return 0;
    const max = order[i].p === me;
    for (const [c, x] of ms) if (wins(occ[c] | 1 << x, x)) return max ? 5000 + d : -5000 - d;
    if (d <= 0) return evalFor(occ, mine);
    let best = max ? -1e9 : 1e9;
    for (const [c, x] of ms) {
      occ[c] |= 1 << x;
      const v = search((i + 1) % order.length, d - 1, a, b);
      occ[c] &= ~(1 << x);
      if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
      if (a >= b) break;
    }
    return best;
  };
  const keep = occ.slice();
  let pick = root[0];
  try {
    for (let d = 0; d <= (level === 3 ? 8 : level === 2 ? 1 : 0); d++) {
      let a = -1e9; const sc = [];
      for (const mv of root) {
        occ[mv[0]] |= 1 << mv[1];
        const v = search((t + 1) % order.length, d, a, 1e9);
        occ[mv[0]] &= ~(1 << mv[1]);
        sc.push([v, mv]); if (v > a) a = v;
      }
      sc.sort((p, q) => q[0] - p[0]); // 同点は元の順（安定ソート）なので先に見つけた本当の最善手が先頭
      root = sc.map(s => s[1]); pick = root[0];
      if (Math.abs(sc[0][0]) > 4000) break;
    }
  } catch (e) { if (e !== STOP) throw e; occ = keep; }
  return pick;
}

/* ---- 描画 ---- */
function ring(c, s, cls = '', i = 0) {
  const r = R[s], dot = s === 0;
  const shape = (rr, col, w, dy = 0) => dot
    ? `<circle cx="50" cy="${50+dy}" r="${rr}" fill="${col}"/>`
    : `<circle cx="50" cy="${50+dy}" r="${rr}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  return `<g class="${cls}" style="--i:${i}">${shape(dot ? 9 : r, DARK[c], 10.5, 2.4)}${shape(dot ? 9 : r, HEX[c], 10)}<circle class="rim" cx="50" cy="49.6" r="${dot ? 5.5 : r+2.2}" fill="none" stroke="${LITE[c]}" stroke-width="1.8"/>${cls === 'win' ? `<circle class="shine" cx="50" cy="50" r="${dot ? 6 : r}" fill="${dot ? '#fffbe0' : 'none'}" stroke="#fffbe0" stroke-width="11"/>` : ''}</g>`;
}
function cellSvg(occ, k, o = {}) {
  let h = '<svg viewBox="0 0 100 100" aria-hidden="true">';
  for (let s = 2; s >= 0; s--) {
    const x = k*3+s, c = occ.findIndex(b => b >> x & 1);
    h += s ? `<circle class="groove" cx="50" cy="50" r="${R[s]}"/>` : '<circle cx="50" cy="50" r="10" fill="#3d1f0f"/>';
    if (c >= 0) h += ring(c, s, o.win ? (o.win >> x & 1 ? 'win' : 'dim') : o.last === x ? 'new' : '', o.win ? pop(o.win & (1 << x) - 1) : 0);
    else if (o.sel && o.sel.s === s) h += `<circle class="glow" cx="50" cy="50" r="${R[s]}" stroke="${HEX[o.sel.c]}"/>`;
  }
  return h + '</svg>';
}
const still = (list) => { const occ = [0,0,0,0]; list.forEach(([c, k, s]) => occ[c] |= 1 << k*3+s);
  return Array.from({length: 9}, (_, k) => `<div class="cell">${cellSvg(occ, k)}</div>`).join(''); };

/* ---- 状態 ---- */
const KEY = 'ring-trio-1';
let cfg = {v: 2, n: 2, per: 2, free: 0, pl: [0,1,2,3].map(i => ({pid: '', cpu: 0}))};
let G = null, sel = null, timer = 0, drag = null, note = '';
const order = () => orderOf(cfg.n, cfg.free, cfg.per);
const turn = () => order()[G.t];
const isCpu = () => cfg.pl[turn().p].cpu;
const recOf = p => cfg.pl[p].cpu || !cfg.pl[p].pid ? null : Records.get(cfg.pl[p].pid); // 登録した人の通算成績
const nameOf = p => cfg.pl[p].cpu ? (cfg.pl[p].cn || '').trim() || `CPU ${p+1}` : recOf(p)?.name || `プレイヤー${p+1}`;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({cfg, G})); } catch {} };

function newGame(first, score) {
  G = {occ: [0,0,0,0], t: first, first, hist: [], score, over: null, last: -1};
  Fest.stop(); sel = null; note = ''; buildTrays(); draw(); next();
}
// 終わった対局を通算に入れる。取り消せるように、誰に何を足したかを G.rec に残す
function record(win) {
  G.rec = cfg.pl.slice(0, cfg.n).flatMap((_, p) => recOf(p) ? [[cfg.pl[p].pid, p === win ? 1 : 0]] : []);
  G.rec.forEach(([id, w]) => Records.bump(id, w, 1));
}
function unrecord() { (G.rec || []).forEach(([id, w]) => Records.bump(id, -w, -1)); G.rec = null; }
function next() {
  clearTimeout(timer); save();
  if (G.over || !isCpu()) return;
  timer = setTimeout(() => { const [c, x] = think(G.occ, order(), G.t, isCpu()); play(c, x); }, 550);
}
function play(c, x) {
  const od = order();
  G.hist.push({occ: G.occ.slice(), t: G.t, last: G.last});
  G.occ[c] |= 1 << x; G.last = x; sel = null; note = '';
  const w = AT[x].filter(m => (G.occ[c] & m) === m);
  if (w.length) { G.over = {c, p: od[G.t].p, m: w.reduce((a, b) => a | b, 0)}; G.score[G.over.p]++; }
  else {
    let k = 0; const skipped = [];
    do { G.t = (G.t + 1) % od.length; k++; if (moves(G.occ, od[G.t]).length) break; skipped.push(od[G.t].cs.map(i => CN[i]).join('・')); } while (k < od.length);
    if (skipped.length === od.length) G.over = {draw: 1};
    else if (skipped.length) note = `${skipped.join('と')}は置ける場所がないのでパス。`;
  }
  if (G.over) record(G.over.draw ? -1 : G.over.p);
  draw(); if (G.over && !G.over.draw) party(true); next();
}
const again = () => newGame((G.first + 1) % order().length, G.score);
function party(full) {
  const o = G.over, r = recOf(o.p);
  Fest.show({title: `${nameOf(o.p)}の勝ち！`, sub: `${CN[o.c]}のリングが3つそろいました。${r ? `通算${r.wins}勝です。` : ''}`, c: o.c, color: HEX[o.c], dark: DARK[o.c], onAgain: again}, full);
}
function undo() {
  if (!G.hist.length) return;
  clearTimeout(timer); Fest.stop();
  if (G.over && !G.over.draw) G.score[G.over.p]--;
  unrecord(); G.over = null;
  do { const h = G.hist.pop(); G.occ = h.occ; G.t = h.t; G.last = -1; } while (isCpu() && G.hist.length);
  sel = null; note = ''; draw(); next();
}

/* ---- 対局画面 ---- */
const board = $('board');
board.innerHTML = Array.from({length: 9}, (_, k) => `<button class="cell" data-k="${k}"></button>`).join('');
const cells = [...board.children];
const table = $('table');
function buildTrays() {
  table.querySelectorAll('.tray').forEach(e => e.remove());
  const od = order();
  for (let c = 0; c < 4; c++) {
    const o = od.find(q => q.cs.includes(c)), el = document.createElement('section');
    el.className = 'tray' + (o ? '' : ' off'); el.dataset.c = c;
    el.style.cssText = `grid-area:t${c};--c:${HEX[c]}`;
    el.innerHTML = `<div class="who"><span></span><span></span></div><div class="set">${SN.map((_, s) => `<button data-c="${c}" data-s="${s}"><svg viewBox="0 0 100 100" aria-hidden="true">${ring(c, s)}</svg><div class="pips"></div></button>`).join('')}</div>`;
    table.append(el);
  }
}
function labels() {
  const od = order();
  table.querySelectorAll('.tray').forEach(el => {
    const o = od.find(q => q.cs.includes(+el.dataset.c)), [a, b] = el.querySelector('.who').children, r = o && recOf(o.p);
    a.textContent = o ? nameOf(o.p) : '使わない色';
    b.textContent = !o ? '' : r ? `通算${r.wins}勝` : `${G.score[o.p]}勝`;
  });
}
function draw() {
  const od = order(), T = turn(), cpu = isCpu(), over = G.over, live = !over && !cpu;
  const main = over ? (over.draw ? 3 : over.c) : sel ? sel.c : T.cs[0];
  document.body.dataset.t = main;
  const [b, sp] = $('say').children;
  if (over) {
    b.textContent = over.draw ? '引き分け' : `${nameOf(over.p)}の勝ち！`;
    sp.textContent = over.draw ? '全員、置ける場所がなくなりました。' : `${CN[over.c]}のリングが3つそろいました。`;
  } else {
    b.textContent = `${nameOf(T.p)}の番（${T.cs.map(c => CN[c]).join('か')}）`;
    sp.textContent = note + (cpu ? '考えています…' : sel ? `${CN[sel.c]}の${SN[sel.s]}を置くマスを選んでください。` : '置くリングを選んでください。');
  }
  cells.forEach((e, k) => {
    const h = cellSvg(G.occ, k, {win: over && over.m, last: G.last, sel: live && sel});
    if (e._h !== h) { e.innerHTML = h; e._h = h; }
    e.classList.toggle('lit', !!(over && over.m >> k*3 & 7));
    if (over && over.m) e.style.setProperty('--i', pop(over.m & (1 << k*3) - 1));
    e.disabled = !live;
    e.setAttribute('aria-label', `${['上','中','下'][k/3|0]}段の${['左','中央','右'][k%3]}：` + SN.map((n, s) => { const c = G.occ.findIndex(o => o >> k*3+s & 1); return n + (c < 0 ? '空き' : CN[c]); }).join('、'));
  });
  G.last = -1; // 置いた動きは一度だけ見せる
  table.querySelectorAll('.tray').forEach(el => {
    const c = +el.dataset.c, o = od.find(q => q.cs.includes(c));
    el.classList.toggle('on', over ? over.c === c : T.cs.includes(c));
    el.querySelectorAll('button').forEach(bt => {
      const s = +bt.dataset.s, n = o ? left(G.occ, c, s) : 0;
      const ok = live && T.cs.includes(c) && n && (all(G.occ) & SIZE[s]) !== SIZE[s];
      bt.disabled = !ok; bt.classList.toggle('none', !n);
      bt.setAttribute('aria-pressed', !!(sel && sel.c === c && sel.s === s));
      bt.setAttribute('aria-label', `${CN[c]}の${SN[s]}、残り${n}個`);
      bt.lastChild.innerHTML = [0,1,2].map(i => `<i class="${i < n ? '' : 'x'}"></i>`).join('');
    });
  });
  labels();
  $('undo').disabled = !G.hist.length || order().every(o => cfg.pl[o.p].cpu);
  $('again').hidden = !over;
}
function tryPut(k, c, s) {
  const ok = moves(G.occ, turn()).some(m => m[0] === c && m[1] === k*3+s);
  if (ok) return play(c, k*3+s);
  $('say').children[1].textContent = left(G.occ, c, s) ? `そのマスの${SN[s]}の溝は埋まっています。` : `${CN[c]}の${SN[s]}はもう残っていません。`;
  const e = cells[k]; e.classList.remove('no'); void e.offsetWidth; e.classList.add('no');
}
board.addEventListener('click', ev => {
  const e = ev.target.closest('.cell'); if (!e || G.over || isCpu()) return;
  const k = +e.dataset.k;
  if (sel) return tryPut(k, sel.c, sel.s);
  const T = turn();
  if (T.cs.length > 1 || !ev.detail) { $('say').children[1].textContent = '先に手持ちのリングを選んでください。'; return; }
  const q = e.getBoundingClientRect(), d = Math.hypot(ev.clientX - q.left - q.width/2, ev.clientY - q.top - q.height/2) / q.width * 100;
  tryPut(k, T.cs[0], d < 16 ? 0 : d < 33.5 ? 1 : 2);
});
const pickRing = bt => { sel = {c: +bt.dataset.c, s: +bt.dataset.s}; draw(); };
table.addEventListener('click', ev => { const bt = ev.target.closest('.set button'); if (bt && !bt.disabled) pickRing(bt); });
table.addEventListener('pointerdown', ev => {
  const bt = ev.target.closest('.set button'); if (!bt || bt.disabled || ev.button) return;
  drag = {bt, id: ev.pointerId, x: ev.clientX, y: ev.clientY, g: null};
});
addEventListener('pointermove', ev => {
  if (!drag || ev.pointerId !== drag.id) return;
  if (!drag.g) {
    if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 7) return;
    pickRing(drag.bt);
    drag.g = document.createElement('div'); drag.g.id = 'ghost';
    drag.g.innerHTML = `<svg viewBox="0 0 100 100">${ring(sel.c, sel.s)}</svg>`;
    drag.g.style.width = cells[0].offsetWidth + 'px';
    document.body.append(drag.g);
  }
  drag.g.style.left = ev.clientX + 'px'; drag.g.style.top = ev.clientY + 'px';
});
const drop = ev => {
  if (!drag || ev.pointerId !== drag.id) return;
  const g = drag.g; drag = null; if (!g) return;
  // 見えているリングの中心で判定（指に隠れないよう少し上に表示している）
  const y = ev.clientY - g.offsetHeight * .12; g.remove();
  const e = document.elementFromPoint(ev.clientX, y)?.closest('#board .cell');
  if (e && ev.type === 'pointerup' && sel && !G.over && !isCpu()) tryPut(+e.dataset.k, sel.c, sel.s);
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

$('undo').onclick = undo;
$('again').onclick = again;
$('quit').onclick = () => { clearTimeout(timer); Fest.stop(); G = null; save(); showSetup(); };

/* ---- 準備画面 ---- */
$('num').innerHTML = [2,3,4].map(n => `<label><input type="radio" name="n" id="n${n}" value="${n}"><span>${n}人</span></label>`).join('');
$('pls').innerHTML = [0,1,2,3].map(i => `<div class="pl"><div class="dots"></div><select id="name${i}" aria-label="プレイヤー${i+1}の名前"></select><input id="cname${i}" maxlength="10" placeholder="CPU ${i+1}" aria-label="CPU ${i+1}の名前" autocomplete="off" enterkeyhint="done"><select id="cpu${i}" aria-label="プレイヤー${i+1}の種類"><option value="0">人</option><option value="1">CPU よわい</option><option value="2">CPU ふつう</option><option value="3">CPU つよい</option></select></div>`).join('');
$('hero').innerHTML = still([[0,0,2],[0,4,1],[0,8,0],[1,1,1],[1,4,2],[2,2,2],[2,2,0],[2,6,1],[3,3,0],[3,4,0],[3,7,2],[1,5,1],[0,6,2]]);
function syncSetup() {
  $('n' + cfg.n).checked = true; $('f' + cfg.free).checked = true;
  $('p' + cfg.per).checked = true;
  $('perseg').hidden = cfg.n !== 2;
  $('perfix').hidden = cfg.n === 2; $('perfix').textContent = `${cfg.n}人では1人1色の${cfg.n}色です。`;
  $('twoset').hidden = cfg.n !== 2 || cfg.per !== 2;
  [...$('pls').children].forEach((row, i) => {
    row.hidden = i >= cfg.n;
    row.firstChild.innerHTML = (cfg.n === 2 && cfg.per === 2 ? [i, i + 2] : [i]).map(c => `<i style="border-color:${HEX[c % 4]}"></i>`).join('');
    const s = $('name' + i), P = cfg.pl[i];
    const opts = [['', `プレイヤー${i+1}（記録なし）`], ...Records.list().map(p => [p.id, `${p.name}（${p.wins}勝）`]), ['new', '＋ 名前を登録…']];
    const key = JSON.stringify(opts);
    if (s._k !== key) { s._k = key; s.replaceChildren(...opts.map(([v, t]) => new Option(t, v))); }
    s.value = Records.get(P.pid) ? P.pid : ''; s.hidden = !!P.cpu;
    const c = $('cname' + i); c.hidden = !P.cpu; if (c.value !== (P.cn || '')) c.value = P.cn || '';
    $('cpu' + i).value = cfg.pl[i].cpu;
  });
}
// 同じ人が2つの席に座らないよう、使用中なら席を入れ替える
function seat(i, pid) {
  const j = pid ? cfg.pl.findIndex((p, k) => k !== i && p.pid === pid) : -1;
  if (j >= 0) cfg.pl[j].pid = cfg.pl[i].pid;
  cfg.pl[i].pid = pid;
}

/* ---- 名前の登録と成績 ---- */
let asking = null;
function askName(id, i) {
  asking = {id, i};
  $('nt').textContent = id ? '名前を変更' : '名前を登録';
  $('nameok').textContent = id ? '変更する' : '登録する';
  $('newname').value = id ? Records.get(id).name : ''; $('nameerr').textContent = '';
  $('namedlg').showModal(); $('newname').focus();
}
$('nameform').addEventListener('submit', ev => {
  ev.preventDefault();
  const v = $('newname').value.trim(), hit = v && Records.find(v), {id, i} = asking;
  if (!v) { $('nameerr').textContent = '名前を入力してください。'; return; }
  if (hit && hit.id !== id && (id || i < 0)) { $('nameerr').textContent = 'その名前はもう登録されています。'; return; }
  if (id) Records.rename(id, v);
  else { const pid = hit ? hit.id : Records.add(v); if (i >= 0) seat(i, pid); }
  $('namedlg').close(); syncSetup(); save(); drawRecs();
});
$('namecancel').onclick = () => $('namedlg').close();
$('newbtn').onclick = () => askName('', -1);
let sure = '';
function drawRecs() {
  const l = Records.list();
  $('where').textContent = Records.online() ? '成績はあなたのClaudeアカウントに保存しています。別の端末で開いても同じ成績が出ます。' : '成績はこのブラウザに保存しています。';
  $('norec').hidden = !!l.length;
  $('recs').replaceChildren(...l.map(p => {
    const li = document.createElement('li');
    li.innerHTML = '<b></b><span><strong></strong>勝<small></small></span><div><button data-a="ren">名前を変更</button><button data-a="del"></button></div>';
    li.dataset.id = p.id;
    li.querySelector('b').textContent = p.name; li.querySelector('strong').textContent = p.wins; li.querySelector('small').textContent = `／${p.games}局`;
    const d = li.querySelector('[data-a=del]'); d.textContent = sure === p.id ? '成績ごと削除する' : '削除'; d.classList.toggle('sure', sure === p.id);
    return li;
  }));
}
$('recs').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const id = b.closest('li').dataset.id;
  if (b.dataset.a === 'ren') { sure = ''; drawRecs(); askName(id, -1); return; }
  if (sure !== id) { sure = id; drawRecs(); $('recs').querySelector('.sure').focus(); return; }
  sure = ''; Records.remove(id); cfg.pl.forEach(p => { if (p.pid === id) p.pid = ''; });
  save(); syncSetup(); drawRecs();
});
$('recbtn').onclick = () => { sure = ''; drawRecs(); $('recdlg').showModal(); };
$('recclose').onclick = () => $('recdlg').close();
Records.onChange(() => { if (G) labels(); syncSetup(); if ($('recdlg').open) drawRecs(); });

// 以前の版の保存データ：入力してあった名前を登録し、残っている勝ち数を引き継ぐ
function migrate(d) {
  const old = d.cfg; if (old.v === 2) return d;
  const total = d.G ? d.G.score.reduce((a, b) => a + b, 0) : 0, rec = [];
  const pl = old.pl.map((p, i) => {
    const nm = (p.name || '').trim(); if (p.cpu || !nm || /^プレイヤー\d$/.test(nm)) return {pid: '', cpu: p.cpu, cn: /^プレイヤー\d$/.test(nm) ? '' : nm};
    const hit = Records.find(nm); if (hit && rec.some(r => r[0] === hit.id)) return {pid: '', cpu: 0};
    const pid = hit ? hit.id : Records.add(nm);
    if (d.G && i < old.n) { Records.bump(pid, d.G.score[i], total); }
    rec.push([pid, d.G?.over?.p === i ? 1 : 0, i]);
    return {pid, cpu: 0};
  });
  if (d.G?.over && !d.G.over.draw) d.G.rec = rec.filter(r => r[2] < old.n).map(r => [r[0], r[1]]);
  return {cfg: {...old, v: 2, pl}, G: d.G};
}
function showSetup() { document.body.dataset.t = 0; $('setup').hidden = false; $('game').hidden = true; syncSetup(); }
function showGame() { $('setup').hidden = true; $('game').hidden = false; scrollTo(0, 0); }
$('form').addEventListener('input', ev => {
  const {id, name, value} = ev.target;
  if (name === 'n') cfg.n = +value;
  if (name === 'per') cfg.per = +value;
  if (name === 'free') cfg.free = +value;
  if (id.startsWith('name')) { if (value === 'new') askName('', +id[4]); else seat(+id[4], value); }
  if (id.startsWith('cname')) cfg.pl[+id[5]].cn = value; // CPUの名前は見た目だけ。通算には残さない
  if (id.startsWith('cpu')) cfg.pl[+id[3]].cpu = +value;
  syncSetup(); save();
});
$('form').addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.id.startsWith('cname')) { ev.preventDefault(); ev.target.blur(); } });
$('form').addEventListener('submit', ev => { ev.preventDefault(); showGame(); newGame(0, [0,0,0,0]); });

$('three').innerHTML = [
  ['同じサイズを一列', '縦・横・斜めのどれでも。', [[0,0,1],[0,4,1],[0,8,1]]],
  ['小・中・大の順に一列', '小さい順でも大きい順でも。', [[2,3,0],[2,4,1],[2,5,2]]],
  ['1マスに3つ重ねる', '同じマスに小・中・大。', [[1,4,0],[1,4,1],[1,4,2]]],
].map(([h, p, l]) => `<div><div class="board" aria-hidden="true">${still(l)}</div><h3>${h}</h3><p>${p}</p></div>`).join('');
document.querySelectorAll('.rules').forEach(b => b.onclick = () => $('dlg').showModal());
$('close').onclick = () => $('dlg').close();

/* ---- 起動 ---- */
function start(d) {
  if (!d || !d.cfg) try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (d && d.cfg) { d = migrate(d); cfg = {...cfg, ...d.cfg}; G = d.G; save(); }
  if (G) { showGame(); buildTrays(); syncSetup(); draw(); if (G.over && !G.over.draw) party(false); next(); } else showSetup();
  Records.connect();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({cfg, G}));
if (hot?.ready) hot.ready(start); else start(hot?.data);
}
