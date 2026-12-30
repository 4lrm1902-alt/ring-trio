/* 勝利画面の3つの場面。それぞれ {cls, html, cues, done, rain} を返す。
   cues = [[ミリ秒, 要素を受け取る関数], …]、done = ボタンが出るまでのミリ秒。
   動きを減らす設定やスキップでは最後の姿だけを見せるので、CSSの素の状態を「最後の姿」にしてある。 */
const Scenes = (() => {
  const seq = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
  const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">${seq(5, i => `<circle cy="${-r*.62}" r="${r*.5}" fill="${c}" transform="rotate(${i*72})"/>`)}<circle r="${r*.3}" fill="#ffd766"/></g>`;
  const words = '<h2 id="pt"></h2><p id="psub"></p>';
  const btns = '<div class="btns"><button class="main" id="pagain">もう一局</button><button id="psee">盤面を見る</button></div>';

  /* ---- 1 門松：くす玉が割れて光があふれ、大きな門松が現れて迫ってくる ---- */
  const pt = (r, a) => `${(100 + r * Math.sin(a)).toFixed(1)} ${(100 - r * Math.cos(a)).toFixed(1)}`;
  const fan = seq(17, i => { const w = .101, c = i % 2;
    return `<g class="fan" style="--a:${(i - 8) * 11.2}deg;--z:-90deg"><path d="M${pt(30, -w)}L${pt(98, -w)}L${pt(98, w)}L${pt(30, w)}Z" fill="${c ? '#fff8ec' : '#ffd766'}"/><path d="M${pt(82, -w)}L${pt(98, -w)}L${pt(98, w)}L${pt(82, w)}Z" fill="${c ? '#d7261e' : '#b01b17'}"/></g>`; });
  const stalk = (x, top, w) => { const cut = w * .95, m = x + w / 2;
    return `<path d="M${x} 400V${top + cut}L${x + w} ${top}V400Z" fill="#4f9f50"/><path d="M${x + w*.12} 400V${top + cut*.88}l${w*.13} ${-cut*.13}V400Z" fill="#a4d483"/><path d="M${x + w*.68} 400V${top + cut*.32}L${x + w} ${top}V400Z" fill="#2c6f3d"/>
<g transform="rotate(${-Math.atan(cut / w) * 180 / Math.PI} ${m} ${top + cut/2})"><ellipse cx="${m}" cy="${top + cut/2}" rx="${Math.hypot(w, cut)/2}" ry="${w*.24}" fill="#f6efc6"/><ellipse cx="${m}" cy="${top + cut/2 + 1}" rx="${Math.hypot(w, cut)/2*.68}" ry="${w*.13}" fill="#b9a765"/></g>
${[150, 218, 286].map(y => y - x % 17).filter(y => y > top + cut + 14).map(y => `<path d="M${x} ${y}q${w/2} 7 ${w} 0" fill="none" stroke="#24592f" stroke-width="3"/><path d="M${x} ${y + 4}q${w/2} 7 ${w} 0" fill="none" stroke="#d5eab0" stroke-width="2.6"/>`).join('')}`; };
  const needles = (x, y, s, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" stroke-linecap="round">${seq(25, i => `<path d="M0 0Q${(i - 12) * .8} -26 0 ${-48 - i % 3 * 5}" fill="none" stroke-width="2.3" stroke="${['#17492d', '#2c7a49', '#4a9c5c'][i % 3]}" transform="rotate(${i * 7.5 - 90})"/>`)}<circle r="4" fill="#7a5230"/></g>`;
  const berries = (x, y) => `<path d="M${x} ${y}q-6 -34 8 -62" fill="none" stroke="#6d4a2a" stroke-width="2.5"/>${[[0,-14],[-9,-26],[7,-30],[-3,-42],[10,-48],[2,-60],[-9,-52]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="6" fill="#d7261e"/><circle cx="${x + a - 2}" cy="${y + b - 2}" r="1.8" fill="#ffc2b5"/>`).join('')}`;
  const kado = `<svg viewBox="0 0 300 460" aria-hidden="true">${needles(62, 330, 1.7, -26)}${needles(238, 330, 1.7, 26)}${needles(150, 300, 1.8)}
${stalk(122, 6, 56)}${stalk(68, 92, 52)}${stalk(180, 62, 52)}${needles(84, 345, 1.2, -34)}${needles(216, 345, 1.2, 34)}${berries(70, 334)}${berries(232, 334)}
<path d="M54 330H246L234 452H66Z" fill="#dcb468"/><path d="M190 330H246L234 452H186Z" fill="#c1944a"/>${seq(23, i => `<path d="M${60 + i*8.2} 332L${70 + i*7.3} 451" stroke="#a87c34" stroke-width="1.4"/>`)}
${[[352, '#fff8ec'], [366, '#d7261e'], [380, '#fff8ec']].map(([y, c]) => `<path d="M${56 + (y - 330)*.1} ${y}H${244 - (y - 330)*.1}" stroke="${c}" stroke-width="11"/>${seq(18, i => `<path d="M${64 + i*10} ${y + 5}l6 -10" stroke="#0002" stroke-width="2"/>`)}`).join('')}
${flower(98, 330, 25, '#f2a7b5')}${flower(202, 330, 25, '#fff8ec')}${flower(126, 344, 17, '#fff8ec')}${flower(176, 344, 17, '#ff5a43')}</svg>`;
  const sea = `<svg aria-hidden="true"><defs><pattern id="wv" width="44" height="22" patternUnits="userSpaceOnUse"><rect width="44" height="22" fill="#17406b"/>${[[22,22],[0,33],[44,33]].map(([x, y]) => [22, 16, 10, 4].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#fff8ec' : '#17406b'}" stroke="#fff8ec" stroke-width="1"/>`).join('')).join('')}</pattern></defs><rect width="100%" height="100%" fill="url(#wv)"/></svg>`;
  // くす玉。(0,120) を軸に左右へ開く。素の状態は開いた姿
  const half = m => `<g class="half" style="--o:${m * 58}deg;transform:rotate(var(--o))"><g transform="scale(${m} 1)"><path d="M0 120A90 90 0 0 0 0 300Z" fill="#e8b42f"/><path d="M0 120A90 90 0 0 0 0 300L0 282A78 84 0 0 1 -58 160A90 90 0 0 1 0 120Z" fill="#b97f12"/><path d="M-28 141Q-68 168 -66 214" fill="none" stroke="#fff3b8" stroke-width="9" stroke-linecap="round"/>${flower(-44, 236, 17, '#d7261e')}${flower(-24, 184, 13, '#fff8ec')}<g class="hole"><ellipse cx="0" cy="210" rx="13" ry="90" fill="#8a5a08"/><ellipse cx="0" cy="210" rx="8" ry="80" fill="#5f3c04"/></g></g></g>`;
  const kusu = `<svg viewBox="-150 0 300 420" aria-hidden="true"><path d="M0 -40V122" stroke="#fff8ec" stroke-width="7"/><path d="M0 -40V122" stroke="#d7261e" stroke-width="7" stroke-dasharray="9 9"/>
${[[-74, 250, '#d7261e'], [-50, 300, '#fff8ec'], [-26, 270, '#4bb4f5'], [26, 285, '#2f9d57'], [50, 255, '#fff8ec'], [74, 295, '#d7261e']].map(([x, l, c], i) => `<g class="tape" style="--i:${i}"><path d="M${x * .2} 124C${x} 170 ${x * 1.6} ${120 + l * .5} ${x * 1.25} ${120 + l * .7}S${x * 1.7} ${110 + l} ${x * 1.4} ${125 + l}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round"/></g>`).join('')}
${half(1)}${half(-1)}<circle cx="0" cy="120" r="12" fill="#d7261e"/><circle cx="0" cy="120" r="5" fill="#ffd766"/></svg>`;
  // 登場用の大きなくす玉。(0,170) を軸に、中央の菊ごと左右へ割れる。光で隠れている間に上の kusu と入れ替わる
  const gore = rx => `M0 170A${rx} 130 0 0 0 0 430Z`;
  const kiku = [[62, '#fff8ec', '#e3c9a0'], [42, '#ffd766', '#c9921c']].map(([r, c, e], k) => seq(16, i => `<ellipse cx="0" cy="${300 - r * .62}" rx="${r * .155}" ry="${r * .4}" fill="${c}" stroke="${e}" stroke-width="1.6" transform="rotate(${i * 22.5 + k * 11.25} 0 300)"/>`)).join('') + '<circle cx="0" cy="300" r="11" fill="#d7261e"/>';
  const bigHalf = m => `<g class="bhalf" style="--o:${m * 74}deg"><g transform="scale(${m} 1)"><g clip-path="url(#bh)">
${[[130, '#e8b42f'], [112, '#c4221a'], [84, '#f3cb52'], [50, '#c4221a'], [18, '#f3cb52']].map(([rx, c]) => `<path d="${gore(rx)}" fill="${c}" stroke="#fff3cf" stroke-width="2.5"/>`).join('')}
${flower(-70, 232, 17, '#fff8ec')}${flower(-99, 300, 18, '#d7261e')}${flower(-70, 368, 17, '#fff8ec')}${flower(-28, 200, 11, '#f2a7b5')}${flower(-28, 400, 11, '#f2a7b5')}${kiku}
<path d="M0 170A130 130 0 0 0 0 430A150 150 0 0 1 -104 222A130 130 0 0 1 0 170Z" fill="#5a1200" opacity="${m > 0 ? .2 : .34}"/>${m > 0 ? '<path d="M-26 186Q-88 206 -108 262" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".6"/>' : ''}</g>
<path d="M0 170V430" stroke="#8a5a08" stroke-width="5"/></g></g>`;
  const ball = `<svg viewBox="-200 0 400 560" aria-hidden="true"><defs><radialGradient id="cg"><stop offset="0" stop-color="#fffdf0"/><stop offset=".4" stop-color="#fff0b0"/><stop offset="1" stop-color="#ffd766" stop-opacity="0"/></radialGradient><clipPath id="bh"><path d="${gore(130)}"/></clipPath></defs><path d="M0 -300V172" stroke="#fff8ec" stroke-width="9"/><path d="M0 -300V172" stroke="#d7261e" stroke-width="9" stroke-dasharray="11 11"/>
<g class="tug"><path d="M0 426V462" stroke="#ffd766" stroke-width="6"/><circle cx="0" cy="466" r="11" fill="#ffd766"/><path d="M-13 474H13L20 548Q0 558 -20 548Z" fill="#d7261e"/><path d="M-7 480L-10 550M0 480V552M7 480L10 550" stroke="#8d1210" stroke-width="2.5"/><path d="M-14 484H14" stroke="#ffd766" stroke-width="6"/></g>
<circle class="core" cx="0" cy="300" r="170" fill="url(#cg)"/><g class="shake">${bigHalf(1)}${bigHalf(-1)}</g><path class="seam" d="M0 172L7 300L0 428L-7 300Z" fill="#fffdf0" stroke="#ffe9a0" stroke-width="4"/>
<circle cx="0" cy="170" r="16" fill="#d7261e"/><circle cx="0" cy="170" r="7" fill="#ffd766"/></svg>`;
  const pine = o => ({
    cls: 'w1', done: 4300,
    html: `<div class="rays"></div><div class="kfan" aria-hidden="true"><svg viewBox="0 0 200 104">${fan}</svg></div><div class="sea">${sea}</div><div class="kusu">${kusu}</div><div class="ball"><div class="sway">${ball}</div></div><div class="kado">${kado}<svg class="disc" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#ffd766"/><circle cx="100" cy="100" r="90" fill="#3a0d0c"/><circle cx="100" cy="103" r="72" fill="none" stroke="${o.dark}" stroke-width="13"/><circle cx="100" cy="100" r="72" fill="none" stroke="${o.color}" stroke-width="13"/><text class="kanji" x="100" y="132" text-anchor="middle">祝</text></svg></div><div class="light"></div>
<div class="kend">${words}${btns}</div>`,
    rain: {cols: ['#ffd766', '#fff8ec', '#ff5a43', '#f2a7b5', '#e0a91f'], flowers: .3, pop: [1930, .5, .44], shots: [2850, 4250, 5550], from: 2750, to: 11000},
  });

  /* ---- 2 2027：一文字ごとに画面の色が変わり、クラッカーが鳴る ---- */
  const YEAR = '2027', STEP = 850, POP = ['#ff2f74', '#ffb400', '#00a8e0', '#12b76a'];
  const popper = `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M14 190L64 62L142 138Z" fill="#ffc93c"/><path d="M14 190L118 114L142 138Z" fill="#e39a12"/><path d="M29 152L46 171L68 158L38 128ZM48 103L96 151L118 145L57 80Z" fill="#ff2f74"/><ellipse cx="103" cy="100" rx="55" ry="17" transform="rotate(44 103 100)" fill="#7a1140"/><path d="M104 92C104 62 132 66 126 34M118 104C140 78 156 104 184 78M96 82C80 58 98 44 84 18" fill="none" stroke-width="7" stroke-linecap="round" stroke="#fff"/><path d="M118 104C140 78 156 104 184 78" fill="none" stroke-width="7" stroke-linecap="round" stroke="#19c3ff"/></svg>`;
  const T2 = 500 + YEAR.length * STEP;
  const year = () => ({
    cls: 'w2', done: T2 + 1500,
    html: `${[...YEAR].map((_, i) => `<i class="wipe" style="--w:${POP[i]};--d:${300 + i*STEP}ms;--x:${20 + i*20}%"></i>`).join('')}<i class="wipe" style="--w:#17112e;--d:${T2}ms;--x:50%"></i>
<div class="popper l">${popper}</div><div class="popper r">${popper}</div>
<div class="y"><div class="digits" aria-label="${YEAR}">${[...YEAR].map((d, i) => `<b aria-hidden="true" style="--k:${POP[i]};--d:${380 + i*STEP}ms;--e:${T2 + 150}ms;--t:${[-7, 5, -4, 8][i]}deg">${d}</b>`).join('')}</div>
<div class="hny" aria-label="Happy New Year!">${[...'Happy New Year!'].map((c, i) => c === ' ' ? ' ' : `<span aria-hidden="true" style="--d:${T2 + 250 + i*55}ms">${c}</span>`).join('')}</div>${words}${btns}</div>`,
    cues: [...YEAR].map((_, i) => [420 + i*STEP, el => kick(el)]).concat([[T2 + 200, el => kick(el)]]),
    rain: {cols: [...POP, '#fff', '#ffe45c'], flowers: 0, ribbons: .22, shots: [...YEAR].map((_, i) => 420 + i*STEP).concat([T2 + 200, T2 + 1500, T2 + 3200]), fire: [T2 + 300, T2 + 700, T2 + 1200, T2 + 1900, T2 + 2700, T2 + 3500, T2 + 4400, T2 + 5400], from: T2, to: T2 + 7000},
  });
  const kick = el => el.querySelectorAll('.popper svg').forEach(s => s.animate([{transform: 'none'}, {transform: 'translate(-9%,9%) rotate(-7deg) scale(1.1)', offset: .2}, {transform: 'none'}], {duration: 420, easing: 'ease-out'}));

  /* ---- 3 街頭モニター：空想の盤面がそろい、画面が勝利画面に変わる ---- */
  const HEX = ['#ff5a43', '#ffc930', '#4bb4f5', '#fbf3e6'], DARK = ['#a82a1c', '#b27c00', '#1d6fa8', '#a99d8b'], DEEP = ['#8e1d16', '#6b4700', '#0d4a7a', '#4b4540'];
  const RR = [9, 25, 41];
  // 消失点に向かって細くなる壁の四角形。x は 0（手前）〜600（奥）、y は手前での高さ
  function side(flip, bills) {
    const HZ = 860, X = x => flip ? 600 - x : x, Y = (x, y) => HZ + (y - HZ) * (1 - x / 760);
    const q = (a, b, t, u) => `M${X(a)} ${Y(a, t).toFixed(1)}L${X(b)} ${Y(b, t).toFixed(1)}L${X(b)} ${Y(b, u).toFixed(1)}L${X(a)} ${Y(a, u).toFixed(1)}Z`;
    let h = '', n = flip ? 5 : 2;
    [[430, 610, 170, '#3a3566'], [300, 445, -260, '#302b5c'], [165, 310, 60, '#28234f'], [-10, 175, -420, '#1f1a42']].forEach(([a, b, t, c]) => {
      h += `<path d="${q(a, b, t, 1010)}" fill="${c}"/><path d="${q(b - 12, b, t, 1010)}" fill="#0003"/>`;
      let lit = '', dim = ''; const w = (b - a - 24) / 5;
      for (let y = t + 26; y < 830; y += 46) for (let i = 0; i < 5; i++) { n = (n * 73 + 41) % 1009; const p = q(a + 8 + i*w, a + 8 + i*w + w*.62, y, y + 25); if (n % 5 < 2) lit += p; else dim += p; }
      h += `<path d="${dim}" fill="#0000002e"/><path d="${lit}" fill="#ffdf94" opacity=".8"/>`;
    });
    return h + bills.map(([a, b, t, u, c, k, art], i) => { const cx = X((a + b) / 2), cy = (Y((a + b)/2, t) + Y((a + b)/2, u)) / 2, r = Math.min(b - a, (u - t) * .7) * .32;
      return `<path d="${q(a - 5, b + 5, t - 8, u + 8)}" fill="#0c0a1e"/><path d="${q(a, b, t, u)}" fill="${c}"/>` + (art === 'bars' ? [0, 2, 4].map(j => `<path d="${q(a, b, t + (u - t)*(j + .5)/6, t + (u - t)*(j + 1.5)/6)}" fill="${k}"/>`).join('')
        : art === 'rings' ? [1, .58].map(m => `<ellipse cx="${cx}" cy="${cy}" rx="${r*m*.86}" ry="${r*m*1.2}" fill="none" stroke="${k}" stroke-width="${r*.24}"/>`).join('')
        : `<path transform="translate(${cx} ${cy}) scale(${r/50} ${r/38})" d="M0 -52L13 -17L50 -16L21 7L31 43L0 22L-31 43L-21 7L-50 -16L-13 -17Z" fill="${k}"/>`) + `<path class="blink" style="--i:${i}" d="${q(a, b, t, u)}" fill="#fff"/>`; }).join('');
  }
  const L = side(false, [[18, 150, 130, 420, '#ff2f74', '#ffe45c', 'star'], [18, 150, 480, 690, '#19b5e8', '#fff', 'bars'], [185, 292, 200, 560, '#ffc22e', '#d7261e', 'rings'], [318, 428, 60, 330, '#17c08a', '#fff', 'star'], [318, 428, 420, 660, '#8a4bff', '#ffe45c', 'bars'], [455, 560, 290, 600, '#ff5a43', '#fff', 'rings']]);
  const RT = side(true, [[18, 150, 90, 330, '#17c08a', '#fff', 'rings'], [18, 150, 400, 700, '#ff7a1f', '#fff3c4', 'star'], [185, 292, 180, 420, '#19b5e8', '#ffe45c', 'star'], [185, 292, 490, 690, '#ff2f74', '#fff', 'bars'], [318, 428, 90, 520, '#ffc22e', '#17406b', 'rings'], [455, 560, 260, 580, '#8a4bff', '#fff', 'star']]);
  // 人だかり：奥の列ほど小さく明るい。頭と肩の上だけモニターの光を受ける
  function crowd() {
    let n = 7; const rnd = m => (n = (n * 131 + 57) % 7919) % m;
    const man = (x, y, s, c, up) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-34 150V44Q-34 20 -10 17H10Q34 20 34 44V150Z" fill="${c}"/>${up === 1 ? `<path d="M-27 44Q-46 10 -37 -42M27 44Q46 10 38 -46" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>` : up === 2 ? `<path d="M27 46Q44 14 30 -26" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/><rect x="16" y="-62" width="24" height="40" rx="4" fill="#0b0918"/><rect x="19" y="-58" width="18" height="32" fill="var(--c)"/>` : ''}<circle r="19" fill="${c}"/>${up === 3 ? `<path d="M-15 -13L4 -58L18 -9Z" fill="${['#ff2f74', '#ffc22e', '#19b5e8'][rnd(3)]}"/><circle cx="4" cy="-58" r="6" fill="#fff"/>` : ''}<path class="rim" d="M-16 -11A19 19 0 0 1 16 -11M-31 34Q-27 20 -10 18M31 34Q27 20 10 18" fill="none" stroke="var(--c)" stroke-width="3" stroke-linecap="round" opacity=".75"/></g>`;
    return [[34, 62, .62, '#4a3f7c'], [26, 104, .86, '#2f2759'], [19, 158, 1.2, '#161130']].map(([m, y, s, c], r) => {
      const g = ['', '', '', ''];
      for (let i = 0; i < m; i++) g[rnd(4)] += man(Math.round((i + .5) * 1300 / m - 50 + rnd(18) - 9), y + rnd(16) - 8, s, c, rnd(10) < 6 ? 1 + rnd(3) : 0);
      return (r === 2 ? '<path d="M-300 225H1500V400H-300Z" fill="#161130"/>' : '') + g.map((h, i) => `<g class="bob" style="--i:${i + r};--h:${5 + r*3}px">${h}</g>`).join('');
    }).join('');
  }
  const CROWD = crowd();
  const piece = (c, s, x, y, d, cls = '') => `<g class="put ${cls}" style="--d:${d}ms;transform-origin:${x}px ${y}px">${s ? `<circle cx="${x}" cy="${y + 2.5}" r="${RR[s]}" fill="none" stroke="${DARK[c]}" stroke-width="11"/><circle cx="${x}" cy="${y}" r="${RR[s]}" fill="none" stroke="${HEX[c]}" stroke-width="11"/>` : `<circle cx="${x}" cy="${y + 2.5}" r="10" fill="${DARK[c]}"/><circle cx="${x}" cy="${y}" r="10" fill="${HEX[c]}"/>`}</g>`;
  const at = k => [56 + k % 3 * 104, 56 + (k / 3 | 0) * 104];
  const REACH = 1850, HIT = 2700, WON = 4200;
  function city(o) {
    const w = o.c, [p, q] = [1, 2, 3].map(i => (w + i) % 4);
    // 空想の対局。毎回ちがう一列（斜め・横・縦）でそろう
    const line = [[0,4,8], [6,4,2], [3,4,5], [1,4,7]][Math.random() * 4 | 0], rest = [0,1,2,3,4,5,6,7,8].filter(k => !line.includes(k));
    const mv = [[w, 2, line[0]], [p, 1, rest[0]], [q, 2, rest[3]], [w, 2, line[1]], [p, 0, line[0]], [q, 1, rest[5]]];
    const [ax, ay] = at(line[0]), [bx, by] = at(line[2]);
    const say = (el, t) => { el.querySelector('.led span').textContent = t; };
    return {
      cls: 'w3', done: WON + 700, vars: {'--c': HEX[w], '--deep': DEEP[w]},
      html: `<div class="cam"><svg class="side l" viewBox="0 0 600 1000" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${L}</svg><svg class="side r" viewBox="0 0 600 1000" preserveAspectRatio="xMinYMax slice" aria-hidden="true">${RT}</svg>
<div class="tower"></div><div class="sign" aria-hidden="true">RING TRIO</div>
<div class="mon"><div class="scr"><svg class="bd" viewBox="0 0 320 320" aria-hidden="true"><rect width="320" height="320" rx="24" fill="#7f4c2b"/><path d="M0 296Q0 320 24 320H296Q320 320 320 296V288Q320 312 296 312H24Q0 312 0 288Z" fill="#42220f"/>
${seq(9, k => { const [x, y] = at(k); return `<circle cx="${x}" cy="${y}" r="10" fill="#3d1f0f"/><circle cx="${x}" cy="${y}" r="25" fill="none" stroke="#3d1f0f" stroke-width="11"/><circle cx="${x}" cy="${y}" r="41" fill="none" stroke="#3d1f0f" stroke-width="11"/>`; })}
<circle class="want" cx="${bx}" cy="${by}" r="41" fill="none" stroke="${HEX[w]}" stroke-width="7" stroke-dasharray="14 11.7"/>
${mv.map(([c, s, k], i) => piece(c, s, ...at(k), 400 + i*230)).join('')}${piece(w, 2, bx, by, HIT, 'last')}
<path class="line" pathLength="1" d="M${ax} ${ay}L${bx} ${by}" stroke="#fff" stroke-width="13" stroke-linecap="round"/></svg>
<div class="bingo" aria-hidden="true">BINGO!</div>
<div class="win3"><div class="rays"></div><svg class="trio" viewBox="0 0 300 104" aria-hidden="true">${[2, 2, 2].map((s, i) => piece(w, s, 50 + i*100, 51, WON + 250 + i*130)).join('')}</svg>${words}${btns}</div></div></div>
<div class="led" aria-hidden="true"><span></span></div></div>
<div class="crowd" aria-hidden="true"><svg viewBox="0 0 1200 250" preserveAspectRatio="xMidYMax slice">${CROWD}</svg></div>`,
      cues: [[0, el => say(el, '街頭モニターで生中継')], [REACH, el => { say(el, 'リーチ！ あと1つ'); el.classList.add('reach'); }], [HIT + 250, el => { say(el, 'ビンゴ成立！'); el.classList.add('hit'); }], [WON, el => { say(el, 'おめでとう！'); el.classList.add('won'); }]],
      rain: {cols: [HEX[w], '#fff', '#ff2f74', '#19b5e8', '#ffe45c'], flowers: 0, ribbons: .12, shots: [HIT + 300, WON, WON + 1300, WON + 2800], from: HIT + 300, to: WON + 7000},
    };
  }
  return [pine, year, city];
})();
