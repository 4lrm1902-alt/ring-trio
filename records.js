/* 登録した名前ごとの通算成績。
   いつもブラウザに保存し、アーティファクト上ではさらに本人だけのデータ領域（db）にも保存する。
   勝ち数は端末ごとの欄に分けて持ち、合計して表示する。別の端末の分を上書きしないため。 */
const Records = (() => {
  const KEY = 'ring-trio-players', DEV = 'ring-trio-device';
  const rid = () => Math.random().toString(36).slice(2, 12);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let mem = {pl: {}, gone: []}, coll = null, online = false, tell = () => {};
  let dev = read(DEV, null);
  if (!dev) { dev = 'd' + rid(); try { localStorage.setItem(DEV, JSON.stringify(dev)); } catch {} }
  const load = () => { mem = read(KEY, mem); };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
  const sum = o => Math.max(0, Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0));
  const view = id => { const p = mem.pl[id]; return p && {id, name: p.name, wins: sum(p.w), games: sum(p.g)}; };
  const list = () => Object.keys(mem.pl).map(view).sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name, 'ja'));
  const norm = s => String(s).normalize('NFKC').trim().toLowerCase();
  const find = name => list().find(p => norm(p.name) === norm(name));

  /* 同じ文書への書き込みは一つずつ。失敗したら up を残し、次の機会に送り直す */
  const busy = {};
  async function push(id, retry = true) {
    const p = mem.pl[id]; if (!coll || !p) return;
    if (busy[id]) { busy[id] = 2; return; }
    busy[id] = 1; const ver = p.up; let again = false;
    const mine = {w: {[dev]: p.w[dev] || 0}, g: {[dev]: p.g[dev] || 0}};
    try {
      if (p.seen) await coll.doc(id).update(p.nd ? {name: p.name, ...mine} : mine);
      else await coll.doc(id).set({name: p.name, w: p.w, g: p.g});
      const q = mem.pl[id]; if (q && q.up === ver) { q.up = 0; q.nd = 0; store(); }
    } catch (e) { again = retry && e?.code === 'unavailable'; }
    const more = busy[id] === 2; delete busy[id];
    if (more) push(id); else if (again) setTimeout(() => push(id, false), 1000 + Math.random() * 1000);
  }
  const drop = id => coll?.doc(id).delete().then(() => { mem.gone = mem.gone.filter(x => x !== id); store(); }, () => {});
  const touch = id => { const p = mem.pl[id]; p.up = (p.up || 0) + 1; store(); push(id); };

  function merge(snap) {
    if (snap.metadata.fromCache) return;
    load(); online = true; const seen = new Set();
    for (const d of snap.docs) {
      const r = d.data(), id = d.id; if (!r || typeof r.name !== 'string') continue;
      seen.add(id);
      if (mem.gone.includes(id)) { drop(id); continue; }
      const l = mem.pl[id], w = {...r.w}, g = {...r.g};
      if (l && l.up) { w[dev] = l.w[dev] || 0; g[dev] = l.g[dev] || 0; }
      mem.pl[id] = {name: l && l.nd ? l.name : r.name.slice(0, 10), w, g, up: l ? l.up : 0, nd: l ? l.nd : 0, seen: 1};
      if (l && l.up) push(id);
    }
    for (const id of Object.keys(mem.pl)) if (!seen.has(id)) { if (mem.pl[id].seen) delete mem.pl[id]; else push(id); }
    mem.gone = mem.gone.filter(id => seen.has(id));
    store(); tell();
  }
  async function connect() {
    try {
      const use = window.claude?.use; if (!use) return;
      const [db, user] = await Promise.all([use('db'), use('user')]);
      const me = db && user && await user.id(); if (!me) return;
      coll = db.collection('data/users/' + me);
      coll.onSnapshot(merge, () => { coll = null; online = false; tell(); });
    } catch { coll = null; }
  }
  load();
  return {
    list, find, get: view, connect, online: () => online, onChange: f => { tell = f; },
    add(name) { load(); const id = 'p' + rid(); mem.pl[id] = {name: name.trim().slice(0, 10), w: {}, g: {}}; touch(id); return id; },
    rename(id, name) { load(); if (!mem.pl[id]) return; mem.pl[id].name = name.trim().slice(0, 10); mem.pl[id].nd = 1; touch(id); },
    remove(id) { load(); delete mem.pl[id]; mem.gone.push(id); store(); drop(id); },
    bump(id, wins, games) { load(); const p = mem.pl[id]; if (!p) return; p.w[dev] = (p.w[dev] || 0) + wins; p.g[dev] = (p.g[dev] || 0) + games; touch(id); },
  };
})();
