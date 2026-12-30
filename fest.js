/* 勝利の祝い：3つの場面（scenes.js）から一つをランダムに選び、紙吹雪とボタンを付けて出す */
const Fest = (() => {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let raf = 0, wait = 0, cues = [], jump = () => {}, finish = null;
  // 直前と同じ場面は続けない。アドレスの末尾に ?win=1〜3 を付けると、その場面だけを確かめられる
  let last = -1; const only = +new URLSearchParams(location.search).get('win') - 1;
  function pick() {
    if (Scenes[only]) return last = only;
    const left = Scenes.map((_, i) => i).filter(i => i !== last);
    return last = left[Math.random() * left.length | 0];
  }

  // k: {cols, flowers, ribbons, shots:[クラッカーの時刻], fire:[花火の時刻], pop:[くす玉が割れる時刻, 横, 縦], from, to:降らせる時間}
  function rain(k) {
    const cv = document.createElement('canvas'); cv.id = 'rain'; document.body.append(cv);
    const g = cv.getContext('2d'), W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * d; cv.height = H * d; g.scale(d, d);
    const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.random() * a.length | 0], ps = [], sparks = [];
    const add = (x, y, vx, vy) => { const m = Math.random(), fl = k.flowers || 0; ps.push({x, y, vx, vy, r: rnd(5, 10), a: rnd(0, 6), va: rnd(-.12, .12), c: any(k.cols), f: m < fl ? 1 : m < fl + (k.ribbons || 0) ? 2 : 0, s: rnd(0, 6)}); };
    const burst = () => { for (let i = 0; i < 60; i++) { const l = i % 2, sp = rnd(.5, 1.05) * Math.sqrt(H) * .58; add(l ? 0 : W, H * .84, (l ? 1 : -1) * rnd(.1, .75) * sp * Math.min(1, W / 700 + .25), -sp); } };
    const spill = (fx, fy) => { for (let i = 0; i < 110; i++) { const a = rnd(0, 6.283), v = rnd(2, 11); add(W * fx, H * fy, Math.cos(a) * v, Math.sin(a) * v - 4); } };
    const boom = () => { const x = rnd(.1, .9) * W, y = rnd(.08, .36) * H, c = any(k.cols), n = 44, z = Math.min(W, H) / 130; for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = (i % 2 ? 1 : .6) * z; sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? c : '#fff', l: 1}); } };
    const paint = p => {
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = g.strokeStyle = p.c;
      if (p.f === 1) { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0, -p.r * .62, p.r * .52, 0, 7); g.fill(); g.rotate(Math.PI * .4); } g.fillStyle = '#c8321f'; g.beginPath(); g.arc(0, 0, p.r * .28, 0, 7); g.fill(); }
      else if (p.f === 2) { g.lineWidth = 3.5; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 15; i++) g.lineTo((i - 7) * p.r * .5, Math.sin(i * 1.15 + p.s) * p.r * .55); g.stroke(); }
      else { g.scale(1, Math.cos(p.a * 2 + p.s)); g.fillRect(-p.r * .7, -p.r, p.r * 1.4, p.r * 2); }
      g.restore();
    };
    if (calm.matches) { for (let i = 0; i < 60; i++) add((i % 2 ? rnd(0, .16) : rnd(.84, 1)) * W, rnd(0, .75) * H, 0, 0); ps.forEach(paint); return; }
    let pop = k.pop; const shots = [...k.shots], fire = [...(k.fire || [])]; let t0 = performance.now(), prev = t0;
    jump = to => { pop = null; t0 = Math.min(t0, performance.now() - to); while (shots[1] <= to) shots.shift(); while (fire[1] <= to) fire.shift(); };
    const step = now => {
      const f = Math.min((now - prev) / 16.7, 3), t = now - t0; prev = now;
      if (t >= shots[0]) { shots.shift(); burst(); }
      if (pop && t >= pop[0]) { spill(pop[1], pop[2]); pop = null; }
      if (t >= fire[0]) { fire.shift(); boom(); }
      if (t > k.from && t < k.to && ps.length < 260 && Math.random() < .5 * f) add(rnd(0, W), -12, rnd(-.5, .5), rnd(1, 2));
      g.clearRect(0, 0, W, H); g.lineCap = 'round';
      for (let i = sparks.length; i--;) {
        const p = sparks[i]; p.l -= .014 * f; if (p.l <= 0) { sparks.splice(i, 1); continue; }
        p.vx *= Math.pow(.965, f); p.vy = p.vy * Math.pow(.965, f) + .035 * f; p.x += p.vx * f; p.y += p.vy * f;
        g.globalAlpha = Math.min(1, p.l * 1.6); g.strokeStyle = p.c; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 4, p.y - p.vy * 4); g.stroke();
      }
      g.globalAlpha = 1;
      for (let i = ps.length; i--;) {
        const p = ps[i]; p.vy += .16 * f; if (p.vy > 2.4) p.vy = 2.4; p.vx *= Math.pow(.985, f);
        p.x += (p.vx + Math.sin(t / 500 + p.s) * .7) * f; p.y += p.vy * f; p.a += p.va * f;
        if (p.y > H + 20) ps.splice(i, 1); else paint(p);
      }
      if (ps.length || sparks.length || t < k.to) raf = requestAnimationFrame(step); else cv.remove();
    };
    raf = requestAnimationFrame(step);
  }
  function closeParty(focus) { cues.forEach(c => clearTimeout(c.id)); cues = []; finish = null; $('party')?.remove(); $('game').inert = false; if (focus) $('again').focus(); }
  function stop() {
    clearTimeout(wait); cancelAnimationFrame(raf); jump = () => {}; closeParty();
    $('rain')?.remove(); $('sky')?.remove(); document.body.classList.remove('fest'); delete document.body.dataset.fest;
  }
  function open(o, make) {
    const s = make(o), el = document.createElement('div');
    el.id = 'party'; el.className = s.cls; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'pt');
    el.innerHTML = s.html + '<button id="pskip">スキップ</button>';
    for (const [k, v] of Object.entries(s.vars || {})) el.style.setProperty(k, v);
    el.querySelector('#pt').textContent = o.title; el.querySelector('#psub').textContent = o.sub;
    document.body.append(el); $('game').inert = true; $('dlg').close();
    $('pagain').onclick = o.onAgain; $('psee').onclick = () => closeParty(true);
    const done = () => { finish = null; el.classList.add('done'); $('pskip').remove(); $('pagain').focus({preventScroll: true}); };
    cues = [...(s.cues || []), [s.done, done]].map(([ms, fn]) => { const c = {fn}; c.id = setTimeout(() => { cues = cues.filter(x => x !== c); fn(el); }, ms); return c; });
    // 残りの合図をすぐ実行し、終わりのある動きは最後まで進める
    finish = () => {
      const rest = cues; cues = []; rest.forEach(c => clearTimeout(c.id)); rest.forEach(c => c.fn(el)); jump(s.done);
      el.getAnimations({subtree: true}).forEach(a => { if (Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish(); });
    };
    el.addEventListener('click', ev => { if (finish && !ev.target.closest('.btns')) finish(); });
    $('pskip').focus({preventScroll: true});
    rain(s.rain); if (calm.matches) finish();
  }
  // o: {title, sub, c, color, dark, onAgain}  full=false なら背景だけ（再読み込み時）
  function show(o, full) {
    stop(); const n = pick(); document.body.classList.add('fest'); document.body.dataset.fest = n + 1;
    const sky = document.createElement('div'); sky.id = 'sky'; sky.innerHTML = '<div class="rays"></div>'; document.body.append(sky);
    if (full) wait = setTimeout(() => open(o, Scenes[n]), 2200); // 3つが順に光り終えてから
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('party')) closeParty(true); });
  return {show, stop};
})();
