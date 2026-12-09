import { AR, BW, CAP, EF, MS, SK, SV, TABS, TH, TR, UP, UP_PRICES, checkDailyStreak, save } from './data.js';
import { LOGO_SRC } from './logo-data.js';
import { Renderer3D } from './renderer3d.js';

const c3d = document.getElementById('c3d');
const cv = document.getElementById('c2d');
const ctx = cv.getContext('2d');
const H = 450, G = 0.25, MAXV = 16;
let W = 800, OX = 0, PX = 115, K = 1, KY = 1, bgc = [];
const R = (a, b) => a + Math.random() * (b - a);

let L, P, E, arrows = [], pops = [], st = 'play', scene = 'logo', mode = 'camp';
let level = 1, score = 0, combo = 0, shake = 0, slow = 0, timeScale = 1, camZ2d = 1, camX2d = 0, camY2d = 0;
let tm = 0, ac = 0, th = 0, wind = 0, sv = false, nxt = 0, rg = [], qk = 0;
let evT = 15, bn = { s: '', t: 0 }, mt = [], ob = [], obT = 6, wl = [], zp = [], br = false;
let lvC = 0, lvS = 0, mT = 0, mi = 0, AC = null, shopTab = 0, parts = [], lt = 0, it = 0, fl = 0, ia = null, pendingToast = null;

const LG = new Image(), SH = document.createElement('canvas');
let LW = 345;
LG.onload = () => { LW = 400 * LG.naturalWidth / LG.naturalHeight; SH.width = Math.round(LW * 1.6); SH.height = 640; };
LG.src = LOGO_SRC;

const r3d = new Renderer3D(c3d);
const DL = () => level + [0, 4, 9][SV.diff || 0];
const CM = () => 1 + 0.15 * (SV.diff || 0);

/* ---- DOM refs ---- */
const $ = (id) => document.getElementById(id);
const menuUI = $('menu-ui'), hudUI = $('hud'), modalUI = $('modal'), toastUI = $('toast');
let toastTimer = null;

function showToast(text) {
  if (!text) return;
  toastUI.textContent = text;
  toastUI.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastUI.classList.add('hidden'), 2600);
}

function haptic(lvl = 'LIGHT') {
  try {
    const H1 = window.Capacitor?.Plugins?.Haptics;
    if (H1) { H1.impact({ style: lvl }); return; }
    if (navigator.vibrate && (navigator.userActivation?.hasActiveActivation ?? true)) {
      if (scene === 'play' || scene === 'menu' || scene === 'shop' || scene === 'miss' || scene === 'pause') {
        navigator.vibrate(lvl === 'HEAVY' ? 35 : lvl === 'MEDIUM' ? 20 : 10);
      }
    }
  } catch (_) {}
}

function snd(f, d, type) {
  if (SV.mute || document.hidden) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f / 3), t + d);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d);
  } catch (_) {}
}

function setViewMode(v) {
  SV.view = v === '2d' ? '2d' : '3d';
  const show3d = SV.view === '3d' && scene !== 'logo' && scene !== 'intro';
  c3d.classList.toggle('hidden', !show3d);
  document.querySelectorAll('#m-view-seg button').forEach((b) => b.classList.toggle('active', b.dataset.v === SV.view));
  save();
}

function refreshMenuUI() {
  $('m-coins').textContent = SV.coins.toLocaleString();
  $('m-diff').textContent = ['Normal', 'Hard', 'Insane'][SV.diff || 0];
  $('m-mute-ico').style.opacity = SV.mute ? '0.4' : '1';
  document.querySelectorAll('#m-view-seg button').forEach((b) => b.classList.toggle('active', b.dataset.v === SV.view));
}

function refreshHudUI() {
  if (scene !== 'play' && scene !== 'pause') return;
  const pp = Math.max(0, Math.min(100, (P.hp / (P.mx || 100)) * 100));
  const ep = Math.max(0, Math.min(100, (E.hp / (E.mx || 100)) * 100));
  $('h-php').textContent = `${Math.ceil(P.hp)}/${P.mx || 100}`;
  $('h-ehp').textContent = `${Math.ceil(E.hp)}/${E.mx || 100}`;
  $('h-pfill').style.width = pp + '%';
  $('h-ptrail').style.width = pp + '%';
  $('h-efill').style.width = ep + '%';
  $('h-etrail').style.width = ep + '%';

  $('h-lvl').textContent = mode === 'camp' ? `${br ? 'BOSS' : sv ? 'WAVE' : 'LV'} ${level}` : 'DUEL';
  $('h-score').textContent = `SCORE ${score.toLocaleString()}${combo > 1 ? ` x${combo}` : ''}`;
  const wStr = Math.abs(wind) < 0.002 ? 'CALM' : (wind > 0 ? '→' : '←').repeat(1 + Math.round(Math.abs(wind) * 120));
  $('h-wind').textContent = `WIND ${wStr}`;
  $('h-ekind').textContent = mode === 'camp' ? `${E.el ? 'ELITE ' : ''}${E.kind.toUpperCase()}` : 'PLAYER 2';

  const ban = $('h-banner');
  if (bn.t > 0) { ban.textContent = bn.s; ban.classList.remove('hidden'); }
  else if (combo >= 3) { ban.textContent = 'RAGE MODE'; ban.classList.remove('hidden'); }
  else ban.classList.add('hidden');

  $('h-hint').textContent =
    st === 'play' && level === 1 && score === 0 && !P.drag && !E.drag
      ? mode === 'camp'
        ? 'Drag back anywhere to aim · Pull < 14px to cancel'
        : 'P1 drag left half · P2 drag right half'
      : '';
}

function go(nextScene) {
  scene = nextScene;
  const show3d = SV.view === '3d' && scene !== 'logo' && scene !== 'intro';
  c3d.classList.toggle('hidden', !show3d);
  menuUI.classList.toggle('hidden', scene !== 'menu');
  hudUI.classList.toggle('hidden', scene !== 'play' && scene !== 'pause');
  modalUI.classList.add('hidden');
  if (scene === 'menu') {
    refreshMenuUI();
    if (pendingToast) { showToast(pendingToast); pendingToast = null; }
  }
  else if (scene === 'pause') openPauseModal();
  else if (scene === 'shop') openShopModal();
  else if (scene === 'miss') openMissionsModal();
}

/* ---- World + Ragdoll ---- */
function gY(x) {
  if (Math.abs(x - PX) < 75) return 330;
  if (Math.abs(x - L.ex) < 45) return L.ey;
  return 400;
}
function mk(x, y, dir, col) {
  const f = { x, y, dir, col, hp: 100, mx: 100, dead: false, flash: 0, pull: 0, recoil: 0, tp: 0, cool: 0, drag: null, type: 0, av: { x: dir * Math.cos(0.3), y: -Math.sin(0.3) }, p: [], c: [] };
  for (let i = 0; i < 7; i++) f.p.push({ x, y, px: x, py: y });
  pose(f);
  return f;
}
function pose(f) {
  f.recoil *= 0.82;
  const { x, y } = f, a = Math.atan2(f.av.y, f.av.x), ux = Math.cos(a), uy = Math.sin(a);
  const bob = Math.sin(tm * 2.2 + f.dir) * 1.3;
  const lean = -f.dir * (f.pull * 3.5 + f.recoil * 4);
  const nx = x + lean, ny = y - 56 + bob;
  const set = (i, px, py) => { const p = f.p[i]; p.x = p.px = px; p.y = p.py = py; };
  set(0, nx + lean * 0.4, y - 67 + bob);
  set(1, nx, ny);
  set(2, x + lean * 0.3, y - 30 + bob * 0.4);
  set(3, nx + ux * (20 - f.recoil * 4), ny + uy * (20 - f.recoil * 4));
  set(4, nx - ux * (6 + f.pull * 12), ny - uy * (6 + f.pull * 12));
  set(5, x - 8, y);
  set(6, x + 8, y);
}
function die(f, vx, vy) {
  f.dead = true; snd(90, 0.5, 'sawtooth'); haptic('HEAVY');
  const l = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6], [0, 2]];
  f.c = l.map(([a, b]) => ({ a, b, d: Math.hypot(f.p[a].x - f.p[b].x, f.p[a].y - f.p[b].y) }));
  // Soft anti-collapse constraints so limbs bend naturally without folding into a ball
  f.sc = [
    { a: 5, b: 6, min: 10 },
    { a: 0, b: 2, min: 30 },
    { a: 1, b: 5, min: 40 },
    { a: 1, b: 6, min: 40 },
  ];
  // Realistic topple impulse: upper body takes knockback while feet stay heavier
  const k = Math.max(2.5, Math.min(8, Math.hypot(vx, vy) * 0.42));
  const dir = vx >= 0 ? 1 : -1;
  f.p.forEach((p, idx) => {
    const w = idx <= 1 ? 1.0 : idx <= 4 ? 0.65 : 0.15;
    p.px = p.x - (dir * k * w + R(-0.4, 0.4));
    p.py = p.y - (Math.min(0, vy * 0.25) - 1.2) * w;
  });
}
function physics(f, ts = 1) {
  const drag = Math.pow(0.985, ts);
  const grav = 0.36 * ts * ts;
  f.p.forEach((p) => {
    let vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag;
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + grav;
    const g = gY(p.x);
    if (p.y >= g) {
      p.y = g;
      const gvx = (p.x - p.px) * 0.72;
      p.px = Math.abs(gvx) < 0.04 ? p.x : p.x - gvx;
      p.py = p.y;
    }
  });
  for (let k = 0; k < 10; k++) {
    f.c.forEach((c) => {
      const a = f.p[c.a], b = f.p[c.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, s = ((d - c.d) / d) * 0.5;
      a.x += dx * s; a.y += dy * s; b.x -= dx * s; b.y -= dy * s;
    });
    if (f.sc) f.sc.forEach((c) => {
      const a = f.p[c.a], b = f.p[c.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      if (d < c.min) { const s = ((d - c.min) / d) * 0.25; a.x += dx * s; a.y += dy * s; b.x -= dx * s; b.y -= dy * s; }
    });
    f.p.forEach((p) => { const g = gY(p.x); if (p.y > g) p.y = g; });
  }
}
function newLevel() {
  PX = Math.round(115 + OX * 0.35);
  L = { ex: R(Math.max(470, W - 340), W - 90), ey: Math.random() < 0.5 ? 400 : R(300, 390), ph: 2 };
  const mx = mode === 'camp' ? 100 + 20 * (SV.up[0] || 0) : 100;
  const keep = sv && P && !P.dead ? Math.min(mx, P.hp + 25) : mx;
  P = mk(PX, 330, 1, SK[SV.skin][1]); P.hp = keep; P.mx = mx;
  const boss = mode === 'camp' && (br || level % 5 === 0);
  const kd = ['sniper', 'rusher', 'dodger', 'shielder', 'teleporter'][R(0, DL() < 5 ? 3 : 5) | 0];
  const KD = { sniper: ['#5cc8ff', 1.45, 0.38], rusher: ['#ff8a5c', 0.6, 1.7], dodger: ['#f4e36b', 1, 1], shielder: ['#b0b8ff', 1, 1], teleporter: ['#ff7bd5', 1.1, 1] };
  const k = boss ? ['#c78bff', 0.7, 0.8] : KD[kd];
  E = mk(L.ex, L.ey, -1, k[0]); E.boss = boss; E.kind = boss ? 'boss' : kd;
  E.sp = mode === 'duel' ? 1 : k[1]; E.ef = k[2]; E.timer = 2; E.sh = E.kind === 'shielder' ? 1 : 0;
  if (mode === 'camp') {
    E.hp = E.mx = Math.min(260, Math.round(100 + Math.max(0, DL() - 1) * 8));
    if (boss) E.hp = E.mx = Math.round(E.mx * 1.4);
    E.el = !boss && DL() >= 2 && Math.random() < 0.12;
    if (E.el) E.hp = E.mx = Math.round(E.mx * 1.5);
  }
  th = mode === 'duel' ? R(0, 7) | 0 : ((level - 1) / 3 | 0) % 7;
  wind = mode === 'camp' && level < 2 && !sv && !SV.diff ? 0 : R(-0.025, 0.025) * Math.min(1.6, 0.4 + DL() * 0.12) * (th === 1 ? 1.6 : th === 4 ? 1.4 : 1);
  P.type = mode === 'camp' ? SV.arrow : 0; P.bc = BW[SV.bow][1]; P.tr = SV.trail;
  arrows = []; pops = []; rg = []; mt = []; lvC = lvS = 0; ob = []; wl = []; zp = [];
  obT = R(5, 8); qk = 0; evT = R(12, 18); bn.t = 0; st = 'play'; combo = 0; slow = 0; timeScale = 1; camZ2d = 1; camX2d = W / 2; camY2d = H / 2;
  refreshHudUI();
}
function startGame(m) {
  br = m === 'boss'; sv = m === 'surv' || br; mode = m === 'duel' ? 'duel' : 'camp';
  level = 1; score = 0; P = null; newLevel(); go('play');
}

/* ---- Combat & Physics ---- */
function segD(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - a.x - dx * t, py - a.y - dy * t);
}
function spark(x, y, n, c) {
  for (let i = 0; i < n && parts.length < 150; i++) {
    const an = R(0, 6.28), v = R(1, 4);
    parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v - 1, t: R(15, 30), c: c || `hsl(${R(0, 360) | 0},90%,65%)`, r: R(1.5, 3) });
  }
}
function fxc(o, hs) { const e = o === P ? SV.fx || 0 : 0; return e ? (e === 1 ? null : EF[e][1]) : (hs ? '#ffd36b' : '#fff'); }
function tc(o) { const t = o.tr || 0; return t === 3 ? `hsl(${(tm * 300) % 360 | 0},90%,65%)` : TR[t][1]; }
function mchk() {
  MS.forEach((m, i) => {
    if (!SV.m.c[i] && SV.m[m[1]] >= m[2]) {
      SV.m.c[i] = 1; SV.coins += m[3];
      bn = { s: `Mission done: +${m[3]}`, t: 120 }; showToast(`Mission Complete! +${m[3]} coins`); save();
    }
  });
}
function fire(o, vx, vy) {
  const h = o.p[3]; snd(520, 0.12);
  if (o === P) { haptic('LIGHT'); if (mode !== 'duel') { SV.m.sh++; mchk(); } }
  if (o === P && combo >= 3) { vx *= 1.12; vy *= 1.12; }
  if (qk > 0) { const j = R(-0.06, 0.06), c = Math.cos(j), s = Math.sin(j); [vx, vy] = [vx * c - vy * s, vx * s + vy * c]; }
  (o.type === 2 ? [-0.09, 0, 0.09] : [0]).forEach((r) => {
    const c = Math.cos(r), s = Math.sin(r);
    arrows.push({ x: h.x, y: h.y, vx: vx * c - vy * s, vy: vx * s + vy * c, o, life: 0, stuck: false, b: 3 });
  });
  o.pull = 0; o.recoil = 1;
}
function chaos() {
  evT = R(14, 22) * Math.max(0.5, 1 - DL() * 0.03);
  const k = R(0, 3) | 0;
  if (k === 0) { wind = Math.max(-0.03, Math.min(0.03, -wind * 1.4 || R(-0.02, 0.02))); bn = { s: 'WIND SHIFT!', t: 100 }; }
  else if (k === 1) { qk = 120; bn = { s: 'EARTHQUAKE!', t: 100 }; snd(60, 0.8, 'sawtooth'); }
  else { for (let i = 0; i < 4; i++) mt.push({ x: R(PX + 100, W - 40), y: -i * 130 - 20 }); bn = { s: 'METEOR SHOWER!', t: 100 }; }
}
function harm(f, dmg, a, hs) {
  if (hs && a.o === P) { SV.m.hs++; mchk(); }
  f.hp -= dmg; f.flash = 6;
  spark(a.x, a.y, (SV.fx && a.o === P ? 2 : 1) * (hs ? 18 : 9), fxc(a.o, hs));
  shake = hs ? 8 : 3; haptic(hs ? 'HEAVY' : 'MEDIUM');
  pops.push({ x: a.x, y: a.y - 10, t: 50, s: hs ? 'HEADSHOT!' : '-' + Math.round(dmg), c: f === E ? '#fff' : '#ff6b6b' });
  if (a.o === P && mode === 'camp') {
    combo++;
    const g = Math.min(400, Math.round(dmg * 2.5 * (1 + Math.min(combo, 6) * 0.08) * (1 + 0.1 * (SV.up[2] || 0)) * CM()));
    lvC = Math.min(CAP, lvC + g); lvS = Math.min(CAP, lvS + g);
    SV.m.cb = Math.max(SV.m.cb || 0, combo); mchk();
  }
  if (f.hp <= 0) {
    f.hp = 0; die(f, a.vx, a.vy); if (hs) slow = 70;
    if (f === E) {
      if (mode === 'camp') {
        SV.m.w = (SV.m.w || 0) + 1;
        if (E.boss) SV.m.bo = (SV.m.bo || 0) + 1;
        if (E.el) SV.m.el = (SV.m.el || 0) + 1;
        if (P.hp >= P.mx) SV.m.nd = (SV.m.nd || 0) + 1;
        SV.m.lv = Math.max(SV.m.lv || 0, level); mchk();
        const bo = Math.round(Math.min(2500, 500 + level * 40) * CM() * (E.el ? 1.5 : 1));
        const er = Math.min(CAP, lvC + bo);
        SV.coins += er; score += er; lvC = er; lvS = 0;
        if (br) SV.bb = Math.max(SV.bb || 0, level);
        else if (sv) SV.bs = Math.max(SV.bs || 0, level);
        else SV.best = Math.max(SV.best, level);
      }
      st = 'win'; nxt = 90;
      if (!sv) setTimeout(() => { if (st === 'win' && scene === 'play') openResultModal(); }, 950);
    } else {
      st = 'lose';
      setTimeout(() => { if (st === 'lose' && scene === 'play') openResultModal(); }, 950);
    }
    save();
  }
  refreshHudUI();
}
function imp(a) {
  if (a.o.type === 4) boom(a);
  if (a.o.type === 7) wl.push({ x: a.x, y: a.y, t: 160, o: a.o });
  if (a.o.type === 8) [P, E].forEach((f) => {
    if (f === a.o || f.dead) return;
    const q = f.p[2];
    if (Math.hypot(q.x - a.x, q.y - a.y) < 150) { zp.push({ x1: a.x, y1: a.y, x2: q.x, y2: q.y, t: 10 }); snd(900, 0.15, 'sawtooth'); harm(f, 25, a, false); }
  });
}
function boom(a) {
  if (L.ey < 400 && Math.hypot(a.x - L.ex, a.y - L.ey) < 90) { L.ph--; spark(L.ex, L.ey, 10, '#c9b79a'); }
  spark(a.x, a.y, 30, '#ff9a3c'); rg.push({ x: a.x, y: a.y, t: 0 }); shake = 12; haptic('HEAVY'); snd(70, 0.4, 'sawtooth');
  [P, E].forEach((f) => {
    if (f === a.o) return;
    const q = f.p[2], d = Math.hypot(q.x - a.x, q.y - a.y);
    if (d > 70) return;
    if (f.dead) f.p.forEach((p) => { p.px -= (p.x - a.x) * 0.08; p.py -= (p.y - a.y) * 0.08 - 1; });
    else harm(f, Math.round(15 + 45 * (1 - d / 70)), a, false);
  });
}
function hit(a, f) {
  if (f === a.o || (a.h && a.h.includes(f))) return false;
  const p = f.p; let part = null, dmg = 0;
  if (Math.hypot(a.x - p[0].x, a.y - p[0].y) < (mode === 'camp' ? Math.max(5.5, 10 - DL() * 0.25) : 10)) { part = 'HEADSHOT!'; dmg = 100; }
  else if (segD(a.x, a.y, p[1], p[2]) < 6.5) { part = 'Body'; dmg = 34; }
  else if ([[1, 3], [1, 4], [2, 5], [2, 6]].some(([i, j]) => segD(a.x, a.y, p[i], p[j]) < 5)) { part = 'Limb'; dmg = 18; }
  if (!part) return false;
  if (f.dead) { p.forEach((q) => { q.px -= a.vx * 0.05; q.py -= a.vy * 0.05; }); return true; }
  if (f.sh > 0 && a.o.type !== 4 && a.o.type !== 6) { f.sh--; spark(a.x, a.y, 10, '#9db4ff'); snd(300, 0.1, 'square'); return true; }
  if (f.boss && dmg >= 100) dmg = 50;
  if (a.o.type === 1) dmg *= 1.5;
  if (a.o.type === 4) dmg *= 0.6;
  if (a.o === P && combo >= 3) dmg *= 1.25;
  if (a.o !== P && mode === 'camp') dmg *= Math.min(1.85, 0.95 + DL() * 0.04);
  if (a.o === P && mode === 'camp') dmg *= 1 + 0.1 * (SV.up[1] || 0);
  const hs = part === 'HEADSHOT!'; snd(hs ? 200 : 130, 0.2, 'square');
  if (a.o.type === 6) (a.h = a.h || []).push(f);
  harm(f, dmg, a, hs);
  return true;
}
function enemyAI(dt) {
  if (mode !== 'camp' || E.dead || st !== 'play') return;
  E.timer -= dt;
  if (!E.shot && E.timer < 0.6) {
    const sp = R(12.5, 16), err = Math.max(0.01, 0.16 - DL() * 0.012) * E.ef;
    let best = 9e9, ba = 0.8;
    for (let an = 0.05; an < 1.4; an += 0.01) {
      let x = E.p[3].x, y = E.p[3].y, vx = -sp * Math.cos(an), vy = -sp * Math.sin(an), n = 0;
      while (y < 400 && n++ < 400) { x += vx; y += vy; vy += G; vx += wind; if (y > P.p[1].y && x < P.x + 10) break; }
      const d = Math.abs(x - P.x); if (d < best) { best = d; ba = an; }
    }
    ba += R(-err, err);
    E.shot = { vx: -sp * Math.cos(ba), vy: -sp * Math.sin(ba) }; E.av = { x: E.shot.vx, y: E.shot.vy };
  }
  if (E.shot) E.pull = Math.min(1, E.pull + dt * 2);
  if (E.shot && E.timer <= 0) {
    E.type = E.boss && E.hp < E.mx * 0.66 && Math.random() < 0.6 ? 2 : DL() >= 10 && Math.random() < 0.25 ? 4 : DL() >= 6 && Math.random() < 0.35 ? 2 : 0;
    fire(E, E.shot.vx, E.shot.vy); E.shot = null;
    E.timer = (Math.max(0.75, 2.5 - DL() * 0.16) + R(0, 0.5)) * E.sp * (E.boss ? 1 - 0.2 * (E.hp < E.mx * 0.33 ? 2 : E.hp < E.mx * 0.66 ? 1 : 0) : 1);
  }
}

function step(dt, ts = 1) {
  if (scene === 'menu') {
    if (!P.dead) pose(P);
    if (!E.dead) pose(E);
    return;
  }
  if (mode === 'camp' && E.kind === 'dodger' && !E.dead) E.x = L.ex + Math.sin(tm * 1.8) * 32;
  if (mode === 'camp' && E.kind === 'teleporter' && !E.dead && (E.tpT = (E.tpT || 2) - dt) <= 0) {
    E.tpT = R(2, 3.5); spark(E.x, E.p[2].y, 12, '#ff7bd5'); E.x = L.ex + R(-35, 35);
  }
  if (sv && st === 'win' && !P.dead && (nxt -= ts) <= 0) { level++; newLevel(); }
  if (!P.dead) pose(P); if (!E.dead) pose(E);
  if (P.dead) physics(P, ts); if (E.dead) physics(E, ts);
  P.cool -= dt; E.cool -= dt; bn.t -= ts;
  if (mode === 'camp' && st === 'play' && !P.dead) P.hp = Math.min(P.mx || 100, P.hp + (SV.up[3] || 0) * 0.004 * ts);
  if (qk > 0) { qk -= ts; shake = Math.max(shake, 5); }
  if (mode === 'camp' && st === 'play' && (level >= 2 || sv) && (evT -= dt) <= 0) chaos();
  mt.forEach((m) => { m.y += 6 * ts; if (m.y >= gY(m.x)) { boom({ x: m.x, y: m.y, o: null, vx: 0, vy: 0 }); m.d = 1; } });
  mt = mt.filter((m) => !m.d);
  obT -= dt;
  if (st === 'play' && obT <= 0 && (mode === 'duel' || level >= 2 || sv)) {
    obT = R(7, 12);
    const o = { x: R(PX + 160, L.ex - 110), y: R(190, 310), w: R(16, 28), h: R(60, 110), t: R(6, 9), s: 0 };
    ob.push(o); spark(o.x + o.w / 2, o.y + o.h / 2, 12, '#d9dcff'); snd(220, 0.2, 'square');
  }
  ob.forEach((o) => { o.t -= dt; o.s = Math.min(1, o.s + dt * 3); });
  ob = ob.filter((o) => o.t > -0.5);
  if (L.ph <= 0 && L.ey < 400) { L.ey = 400; spark(L.ex, 390, 24, '#c9b79a'); shake = 14; snd(50, 0.6, 'sawtooth'); }
  if (!E.dead && E.y < L.ey) E.y = Math.min(L.ey, E.y + 6 * ts);
  wl.forEach((w) => {
    w.t -= ts;
    arrows.forEach((a) => { if (a.stuck) return; const dx = w.x - a.x, dy = w.y - a.y, d = Math.hypot(dx, dy); if (d < 170 && d > 4) { a.vx += (dx / d) * 0.35 * ts; a.vy += (dy / d) * 0.35 * ts; } });
    [P, E].forEach((f) => {
      if (f.dead) f.p.forEach((p) => { const dx = w.x - p.x, dy = w.y - p.y, d = Math.hypot(dx, dy); if (d < 170 && d > 4) { p.px -= (dx / d) * 0.8 * ts; p.py -= (dy / d) * 0.8 * ts; } });
      else if (f !== w.o && Math.floor(w.t) % 30 === 0 && Math.hypot(f.p[2].x - w.x, f.p[2].y - w.y) < 80) harm(f, 8, { x: w.x, y: w.y, vx: 0, vy: 0, o: w.o }, false);
    });
  });
  wl = wl.filter((w) => w.t > 0); zp.forEach((z) => (z.t -= ts)); zp = zp.filter((z) => z.t > 0);
  [P, E].forEach((f) => { if (f.drag) f.pull += (f.tp - f.pull) * 0.3; });
  enemyAI(dt);
  parts.forEach((q) => { q.x += q.vx * ts; q.y += q.vy * ts; q.vy += 0.12 * ts; q.t -= ts; });
  parts = parts.filter((q) => q.t > 0);
  arrows.forEach((a) => {
    if (a.stuck) { a.life += ts; return; }
    for (let i = 0; i < 4; i++) {
      a.x += (a.vx * ts) / 4; a.y += (a.vy * ts) / 4;
      if (hit(a, E) || hit(a, P)) { if (a.o.type === 6) continue; imp(a); a.stuck = true; a.life = 999; break; }
      const ob1 = a.o.type === 6 ? null : ob.find((o) => o.t > 0 && o.s > 0.8 && a.x > o.x && a.x < o.x + o.w && a.y > o.y && a.y < o.y + o.h);
      if (ob1) { if (a.o.type === 3 && a.b > 0) { a.b--; a.vx *= -1; a.x += a.vx * ts; spark(a.x, a.y, 4, '#8fe8ff'); break; } imp(a); a.stuck = true; spark(a.x, a.y, 6, '#c9b79a'); if (a.o === P) combo = 0; break; }
      if (a.y > gY(a.x)) { if (a.o.type === 3 && a.b > 0) { a.b--; a.y = gY(a.x) - 1; a.vy = -Math.abs(a.vy) * 0.7; a.vx *= 0.92; spark(a.x, a.y, 4, '#8fe8ff'); break; } imp(a); a.stuck = true; spark(a.x, a.y, 5, '#c9b79a'); if (a.o === P) combo = 0; break; }
    }
    if (!a.stuck) {
      a.vy += G * ts; a.vx += wind * ts;
      if (a.o.type === 5) { const t = (a.o === P ? E : P).p[1], dx = t.x - a.x, dy = t.y - a.y, d = Math.hypot(dx, dy) || 1; a.vx += (dx / d) * 0.07 * ts; a.vy += (dy / d) * 0.07 * ts; }
      if (parts.length < 150 && Math.random() < 0.6 * ts) parts.push({ x: a.x, y: a.y, vx: 0, vy: 0, t: 14, c: tc(a.o), r: 1.5 });
    }
    if (a.o.type === 3 && a.b > 0 && (a.x < 0 || a.x > W)) { a.vx *= -1; a.x = Math.max(1, Math.min(W - 1, a.x)); a.b--; }
    else if (a.x < -50 || a.x > W + 50) a.life = 999;
  });
  arrows = arrows.filter((a) => a.life < 120);
  pops.forEach((p) => { p.t -= ts; p.y -= 0.6 * ts; });
  pops = pops.filter((p) => p.t > 0);
  [P, E].forEach((f) => (f.flash -= ts)); shake *= Math.pow(0.85, ts);
  refreshHudUI();
}

/* ---- 2D Canvas + Shared Aim/Popup Overlay ---- */
function T(s, x, y, sz, c, al) { ctx.font = `800 ${sz}px system-ui,-apple-system,sans-serif`; ctx.textAlign = al || 'center'; ctx.fillStyle = c; ctx.fillText(s, x, y); }
function limb(a, b, w, c) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
function drawAim(f) {
  if (!f.drag || f.dead) return;
  const v = dv(f);
  ctx.save();
  if (v.l <= 14) {
    ctx.strokeStyle = 'rgba(255,107,107,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(f.drag.sx, f.drag.sy, 18, 0, 7); ctx.stroke();
    T('Cancel', f.drag.sx, f.drag.sy - 24, 12, '#ffb3b3'); ctx.restore(); return;
  }
  const pct = Math.min(1, v.l / 120);
  const rx = f.p[3].x + f.dir * 38, ry = f.p[3].y + 38;
  ctx.fillStyle = 'rgba(16, 18, 44, 0.72)'; ctx.beginPath(); ctx.arc(rx, ry, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,211,107,0.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(rx, ry, 22, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 3.5; ctx.setLineDash([4, 3]);
  ctx.beginPath(); ctx.arc(rx, ry, 22, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  T(Math.round(pct * 100) + '%', rx, ry + 5, 13, '#ffe9b8');
  let ax = f.p[3].x, ay = f.p[3].y, vx = v.x, vy = v.y;
  for (let i = 0; i < 18; i++) {
    ax += vx; ay += vy; vy += G; vx += wind;
    if (ay > 400) break;
    if (i % 2 === 0) { ctx.globalAlpha = (1 - i / 18) * 0.85; ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(ax, ay, 2.8 - i * 0.08, 0, 7); ctx.fill(); }
  }
  ctx.restore();
}
function drawF(f) {
  const p = f.p, c = f.flash > 0 ? '#fff' : f.col; ctx.lineCap = 'round';
  if (f.sh > 0) { ctx.strokeStyle = '#9db4ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p[2].x, p[2].y - 12, 34, 0, 7); ctx.stroke(); }
  if (f.el) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0].x, p[0].y, 14, 0, 7); ctx.stroke(); }
  limb(p[1], p[2], 6, c); limb(p[2], p[5], 5, c); limb(p[2], p[6], 5, c); limb(p[1], p[3], 4, c); limb(p[1], p[4], 4, c);
  ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0].x, p[0].y, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#12132b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(p[0].x - 9, p[0].y - 2); ctx.lineTo(p[0].x + 9, p[0].y - 2); ctx.stroke();
  if (f.boss) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p[0].x - 9, p[0].y - 5); ctx.lineTo(p[0].x - 6, p[0].y - 17); ctx.lineTo(p[0].x - 1, p[0].y - 9); ctx.lineTo(p[0].x + 6, p[0].y - 17); ctx.lineTo(p[0].x + 9, p[0].y - 5); ctx.fill(); }
  if (!f.dead) {
    const a = Math.atan2(f.av.y, f.av.x), ux = Math.cos(a), uy = Math.sin(a), h = p[3], px = -uy * 22, py = ux * 22, t1 = { x: h.x + px, y: h.y + py }, t2 = { x: h.x - px, y: h.y - py };
    ctx.strokeStyle = f.bc || '#8a5a2b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.quadraticCurveTo(h.x + ux * 14, h.y + uy * 14, t2.x, t2.y); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(t1.x, t1.y); ctx.lineTo(p[4].x, p[4].y); ctx.lineTo(t2.x, t2.y); ctx.stroke();
    if (f.pull > 0.05) limb(p[4], { x: h.x + ux * 14, y: h.y + uy * 14 }, 2.5, '#f5e6c8');
  }
}
function paintBG(c, t) {
  const g = c.createLinearGradient(0, 0, 0, H);[0, 0.55, 0.8, 1].forEach((o, i) => g.addColorStop(o, t.s[i])); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < t.st; i++) { c.fillStyle = `rgba(255,255,255,${R(0.15, 0.7)})`; c.fillRect(R(0, W), R(0, 210), 1.4, 1.4); }
  c.fillStyle = t.sun; c.beginPath(); c.arc(W * 0.775, 250, 46, 0, 7); c.fill(); c.globalAlpha = 0.18; c.beginPath(); c.arc(W * 0.775, 250, 78, 0, 7); c.fill(); c.globalAlpha = 1;
  c.fillStyle = t.h1; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= W; x += 20) c.lineTo(x, 300 + Math.sin(x * 0.011) * 24 + Math.sin(x * 0.03) * 8); c.lineTo(W, 400); c.fill();
  c.fillStyle = t.h2; c.beginPath(); c.moveTo(0, 400); for (let x = 0; x <= W; x += 20) c.lineTo(x, 345 + Math.sin(x * 0.017 + 2) * 20); c.lineTo(W, 400); c.fill();
  c.fillStyle = t.gr; c.fillRect(0, 400, W, 50);
}
function mkBG(i) { const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d'); c.setTransform(K, 0, 0, KY, 0, 0); paintBG(c, TH[i]); return o; }

function lStep() {
  lt++;
  if (lt === 25) snd(260, 0.7, 'sine');
  if (lt === 55) snd(520, 0.5, 'triangle');
  if (lt > 20 && lt < 115 && lt % 2 === 0) parts.push({ x: R(W / 2 - 200, W / 2 + 200), y: R(120, 380), vx: R(-0.3, 0.3), vy: R(-1.3, -0.4), t: R(30, 60), c: '#ffd36b', r: R(1, 2.4) });
  parts.forEach((q) => { q.x += q.vx; q.y += q.vy; q.t--; });
  parts = parts.filter((q) => q.t > 0);
  if (lt > 140) { it = 0; parts = []; go('intro'); }
}
function logo() {
  ctx.fillStyle = '#0d0d10'; ctx.fillRect(0, 0, W, H);
  const a = Math.min(1, lt / 30), e = 1 - Math.pow(1 - a, 3), fo = lt > 110 ? Math.max(0, 1 - (lt - 110) / 30) : 1, al = e * fo;
  const cx = W / 2, cy = H / 2, h = 380, w = LW * (380 / 400), sc = 0.85 + 0.15 * e, pl = 0.5 + 0.5 * Math.sin(lt / 12);
  const g = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy - 20, 280);
  g.addColorStop(0, `rgba(255,200,80,${(0.28 + 0.12 * pl) * al})`); g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.globalAlpha = al;
  if (LG.naturalWidth) {
    ctx.drawImage(LG, -w / 2, -h / 2, w, h);
    if (lt > 35 && lt < 105) {
      const x = ((lt - 35) / 70) * (w + 160) - 80, k = SH.width / w, c = SH.getContext('2d');
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, SH.width, SH.height);
      c.drawImage(LG, (SH.width - w * k) / 2, 0, w * k, SH.height);
      c.globalCompositeOperation = 'source-in';
      const gr = c.createLinearGradient((x - 50) * k, 0, (x + 50) * k, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, SH.width, SH.height);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SH, -w / 2, -h / 2, w, h); ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore(); ctx.globalAlpha = al;
  parts.forEach((q) => { ctx.globalAlpha = Math.min(1, q.t / 14) * al; ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  T('Tap to skip', W - 26, H - 16, 13, '#ffffff88', 'right');
}
function iStep() {
  it++;
  if (it === 1) { PX = Math.round(115 + OX * 0.35); L = { ex: Math.round(W - 160), ey: 400 }; P = mk(PX, 330, 1, SK[SV.skin][1]); E = mk(L.ex, 400, -1, '#6fe3c1'); P.av = { x: Math.cos(0.5), y: -Math.sin(0.5) }; ia = null; }
  if (it > 20 && it < 58) P.pull = Math.min(1, (it - 20) / 32);
  if (it === 58) { P.pull = 0; snd(520, 0.15); }
  if (it >= 58 && it <= 84) {
    const u = (it - 58) / 26, a = P.p[3], b = E.p[0], nx = a.x + (b.x - a.x) * u, ny = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 70;
    ia = { px: ia ? ia.x : nx, py: ia ? ia.y : ny, x: nx, y: ny };
    if (parts.length < 150) parts.push({ x: nx, y: ny, vx: 0, vy: 0, t: 18, c: '#fff', r: 2 });
  }
  if (it === 85) { ia = null; die(E, 12, -5); spark(E.p[0].x, E.p[0].y, 24, '#ffd36b'); shake = 14; fl = 1; snd(200, 0.25, 'square'); }
  if (!P.dead) pose(P);
  if (!E.dead) pose(E); else physics(E, 1);
  parts.forEach((q) => { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.t--; });
  parts = parts.filter((q) => q.t > 0);
  shake *= 0.88; fl *= 0.93;
  if (it > 165) { newLevel(); go('menu'); }
}
function intro() {
  const k = Math.min(1, it / 85), e = 1 - Math.pow(1 - k, 3);
  ctx.save(); ctx.translate(W / 2, H / 2); const z = 1.4 - 0.4 * e; ctx.scale(z, z);
  ctx.translate(-W / 2 + R(-shake, shake), -H / 2 + R(-shake, shake));
  ctx.drawImage(bgc[0] || (bgc[0] = mkBG(0)), 0, 0, W, H);
  ctx.fillStyle = '#151633'; ctx.fillRect(PX - 75, 330, 150, 70);
  drawF(P); drawF(E);
  if (ia) limb({ x: ia.x, y: ia.y }, { x: ia.x - (ia.x - ia.px) * 5, y: ia.y - (ia.y - ia.py) * 5 }, 2.5, '#f5e6c8');
  parts.forEach((q) => { ctx.globalAlpha = Math.min(1, q.t / 14); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1; ctx.restore();
  ctx.fillStyle = '#000'; ctx.globalAlpha = Math.max(0, 1 - it / 20); ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  if (it > 86) {
    const t = Math.min(1, (it - 86) / 22), sc = 1 + (1 - t) * 0.5;
    ctx.globalAlpha = t; ctx.save(); ctx.translate(W / 2, 150); ctx.scale(sc, sc); T('DUSK ARCHERS', 0, 0, 58, '#fff'); ctx.restore();
    T('Draw. Aim. Don\u2019t miss.', W / 2, 190, 20, '#ffe9b8');
    if (Math.floor(tm * 2) % 2) T('Tap to start', W / 2, 300, 22, '#fff');
    ctx.globalAlpha = 1;
  } else T('Tap to skip', W - 26, H - 16, 13, '#fffa', 'right');
  if (fl > 0.02) { ctx.fillStyle = `rgba(255,255,255,${fl})`; ctx.fillRect(0, 0, W, H); }
}
function wt(x, y, h, a) {
  if (!LG.naturalWidth) return;
  const nw = LG.naturalWidth, nh = LG.naturalHeight, sy = Math.round(nh * 0.715), sh = nh - sy, w = (h * nw) / sh;
  ctx.globalAlpha = a; ctx.drawImage(LG, 0, sy, nw, sh, x - w / 2, y, w, h); ctx.globalAlpha = 1;
}

function draw() {
  ctx.setTransform(K, 0, 0, KY, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (scene === 'logo') { logo(); return; }
  if (scene === 'intro') { intro(); return; }

  if (SV.view === '3d') {
    r3d.render({ W, PX, L, P, E, arrows, ob, parts, wl, rg, zp, th, shake, slow, tm });
  } else {
    ctx.save();
    const tz = scene === 'play' && slow > 0 ? 1.38 : 1;
    const fc = E.dead ? E.p[0] : P.p[0];
    camZ2d += (tz - camZ2d) * 0.1;
    camX2d += ((tz > 1 ? fc.x : W / 2) - camX2d) * 0.1;
    camY2d += ((tz > 1 ? fc.y : H / 2) - camY2d) * 0.1;
    if (camZ2d > 1.005) {
      ctx.translate(W / 2, H / 2); ctx.scale(camZ2d, camZ2d); ctx.translate(-camX2d, -camY2d);
    }
    const i = scene === 'play' || scene === 'pause' ? th : 0;
    ctx.drawImage(bgc[i] || (bgc[i] = mkBG(i)), 0, 0, W, H);
    ctx.translate(R(-shake, shake), R(-shake, shake));
    ctx.fillStyle = TH[i].gr; ctx.fillRect(PX - 75, 330, 150, 70);
    if (L.ey < 400) ctx.fillRect(L.ex - 45, L.ey, 90, 400 - L.ey);
    drawF(P); drawF(E);
    arrows.forEach((a) => {
      const m = Math.hypot(a.vx, a.vy) || 1, ux = a.vx / m, uy = a.vy / m;
      ctx.globalAlpha = a.life > 90 ? (120 - a.life) / 30 : 1;
      limb({ x: a.x, y: a.y }, { x: a.x - ux * 24, y: a.y - uy * 24 }, 2.5, AR[a.o.type]?.[2] || '#f5e6c8');
      limb({ x: a.x, y: a.y }, { x: a.x - ux * 4, y: a.y - uy * 4 }, 3, '#ccc');
      ctx.globalAlpha = 1;
    });
    parts.forEach((q) => { ctx.globalAlpha = Math.min(1, q.t / 14); ctx.fillStyle = q.c; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    rg.forEach((r) => { r.t++; ctx.strokeStyle = `rgba(255,170,60,${1 - r.t / 20})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, r.t * 3.2, 0, 7); ctx.stroke(); });
    rg = rg.filter((r) => r.t < 20);
    ob.forEach((o) => { ctx.globalAlpha = Math.min(1, o.t + 0.5); ctx.fillStyle = '#6b6f99'; ctx.fillRect(o.x, o.y + o.h * (1 - o.s), o.w, o.h * o.s); ctx.strokeStyle = '#d9dcff'; ctx.lineWidth = 2; ctx.strokeRect(o.x, o.y + o.h * (1 - o.s), o.w, o.h * o.s); ctx.globalAlpha = 1; });
    wl.forEach((w) => { for (let j = 0; j < 3; j++) { ctx.strokeStyle = `rgba(150,100,255,${0.6 - j * 0.15})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w.x, w.y, 10 + j * 14 + Math.sin(tm * 8 + j) * 3, 0, 7); ctx.stroke(); } ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(w.x, w.y, 9, 0, 7); ctx.fill(); });
    zp.forEach((z) => { ctx.strokeStyle = '#ffee55'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(z.x1, z.y1); for (let j = 1; j < 6; j++) ctx.lineTo(z.x1 + ((z.x2 - z.x1) * j) / 6 + R(-8, 8), z.y1 + ((z.y2 - z.y1) * j) / 6 + R(-8, 8)); ctx.lineTo(z.x2, z.y2); ctx.stroke(); });
    ctx.restore();
  }

  // Crisp shared overlay for Aim Arc, Damage Popups & Watermark in BOTH 2D and 3D
  if (scene === 'play' && st === 'play') {
    drawAim(P);
    if (mode === 'duel') drawAim(E);
  }
  pops.forEach((p) => { ctx.globalAlpha = Math.min(1, p.t / 20); T(p.s, p.x, p.y, 20, p.c); ctx.globalAlpha = 1; });
}

function shopPreviewSvg(tab, col, i) {
  if (tab === 0) return `<svg width="36" height="36" viewBox="0 0 24 24"><path d="M12 2c-4.5 0-7.5 3.2-7.5 7.5V16l3.5 5h8l3.5-5V9.5C19.5 5.2 16.5 2 12 2z" fill="${col}" stroke="#12132b" stroke-width="1.2"/><rect x="5.5" y="9" width="13" height="2.6" fill="#12132b"/></svg>`;
  if (tab === 1) {
    const extra = i === 1 ? '<circle cx="17" cy="7" r="4" fill="#ff7a3c" opacity=".55"/>' : i === 4 ? '<circle cx="15" cy="9" r="3.5" fill="#ff5d5d"/>' : i === 7 ? '<circle cx="12" cy="12" r="6" fill="#7a5cff" opacity=".4"/>' : '';
    return `<svg width="38" height="38" viewBox="0 0 24 24">${extra}<path d="M4 20L19 5M19 5h-5.5M19 5v5.5" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M4 20l3-1-2-2-1 3z" fill="#e0755a"/></svg>`;
  }
  if (tab === 2) return `<svg width="36" height="36" viewBox="0 0 24 24"><path d="M8 3c8 4 8 14 0 18" stroke="${col}" stroke-width="3.2" stroke-linecap="round" fill="none"/><path d="M8 3l9 9-9 9" stroke="#f8fafc" stroke-width="1.3" fill="none"/></svg>`;
  return `<svg width="36" height="36" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${col}" opacity="0.35"/><circle cx="12" cy="12" r="5" fill="${col}"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>`;
}

/* ---- Modals (Shop, Missions, Pause, Result) ---- */
function openShopModal() {
  modalUI.classList.remove('hidden');
  const coinSvg = `<svg class="ico" style="width:13px;height:13px" viewBox="0 0 24 24" fill="#ffd36b"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" fill="#c97c14"/></svg>`;
  const renderShop = () => {
    const tabsHtml = [...TABS.map((t, i) => `<button class="tab-btn ${shopTab === i ? 'active' : ''}" data-tab="${i}">${t[0]}</button>`),
      `<button class="tab-btn ${shopTab === 5 ? 'active' : ''}" data-tab="5">Upgrades</button>`].join('');

    let bodyHtml = '';
    if (shopTab < 5) {
      const [, list, key, sel] = TABS[shopTab];
      bodyHtml = `<div class="grid">${list.map((it, i) => {
        const owned = SV[key][i], eq = SV[sel] === i, pr = typeof it[1] === 'number' ? it[1] : it[it.length - 1];
        const col = typeof it[1] === 'string' ? it[1] : it[2] || '#ffd36b';
        const pill = eq
          ? `<span class="price-pill eq">EQUIPPED</span>`
          : owned
          ? `<span class="price-pill own">EQUIP</span>`
          : `<span class="price-pill">${coinSvg}${pr.toLocaleString()}</span>`;
        return `<div class="card ${eq ? 'equipped' : ''}" data-buy="${i}">
          <div class="card-preview">${shopPreviewSvg(shopTab, col, i)}</div>
          <div class="card-name">${it[0]}</div>
          ${pill}
        </div>`;
      }).join('')}</div>`;
    } else {
      bodyHtml = `<div class="list">${UP.map((u, i) => {
        const lv = SV.up[i] || 0, pr = UP_PRICES[Math.min(lv, UP_PRICES.length - 1)];
        return `<div class="row-card">
          <div><div class="card-name">${u[0]} · Lv ${lv}/5</div><div style="font-size:12px;color:var(--muted)">${u[1]}</div></div>
          <button class="btn btn-sm ${lv >= 5 ? 'btn-green' : 'btn-primary'}" data-up="${i}">${lv >= 5 ? 'MAX' : `${pr.toLocaleString()} c`}</button>
        </div>`;
      }).join('')}</div>`;
    }

    modalUI.innerHTML = `<div class="panel">
      <div class="panel-head">
        <div><button class="btn btn-sm" id="shop-close">&lt; Back</button></div>
        <div class="panel-title-wrap">
          <h2 class="panel-title">ARMORY</h2>
          <div class="panel-sub">DUSK ARCHERS</div>
        </div>
        <div style="text-align:right"><div class="pill">${coinSvg}<span class="coin-val">${SV.coins.toLocaleString()}</span></div></div>
      </div>
      <div class="tabs">${tabsHtml}</div>
      ${bodyHtml}
    </div>`;

    modalUI.querySelector('#shop-close').onclick = () => { haptic('LIGHT'); go('menu'); };
    modalUI.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { haptic('LIGHT'); shopTab = +b.dataset.tab; renderShop(); }));
    modalUI.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.buy, [, list, key, sel] = TABS[shopTab], it = list[i], pr = typeof it[1] === 'number' ? it[1] : it[it.length - 1];
      if (!SV[key][i]) {
        if (SV.coins < pr) { showToast('Not enough coins!'); haptic('LIGHT'); return; }
        SV.coins -= pr; SV[key][i] = 1; haptic('MEDIUM');
      } else haptic('LIGHT');
      SV[sel] = i; save(); renderShop();
    }));
    modalUI.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.up, lv = SV.up[i] || 0, pr = UP_PRICES[Math.min(lv, UP_PRICES.length - 1)];
      if (lv >= 5) return;
      if (SV.coins < pr) { showToast('Not enough coins!'); haptic('LIGHT'); return; }
      SV.coins -= pr; SV.up[i] = lv + 1; haptic('MEDIUM'); save(); renderShop();
    }));
  };
  renderShop();
}

function openMissionsModal() {
  modalUI.classList.remove('hidden');
  modalUI.innerHTML = `<div class="panel">
    <div class="panel-head">
      <div><button class="btn btn-sm" id="miss-close">&lt; Back</button></div>
      <div class="panel-title-wrap">
        <h2 class="panel-title">MISSIONS</h2>
        <div class="panel-sub">DAILY STREAK · ${SV.streak || 1}D</div>
      </div>
      <div></div>
    </div>
    <div class="list">${MS.map((m, i) => {
      const v = Math.min(SV.m[m[1]] || 0, m[2]), done = SV.m.c[i];
      return `<div class="row-card" style="flex-direction:column;align-items:stretch">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800">
          <span>${m[0]}</span>
          <span style="color:${done ? 'var(--mint)' : 'var(--gold)'}">${done ? 'Completed' : `+${m[3].toLocaleString()} c`}</span>
        </div>
        <div class="prog-track"><div class="prog-fill" style="width:${(v / m[2]) * 100}%"></div></div>
      </div>`;
    }).join('')}</div>
  </div>`;
  modalUI.querySelector('#miss-close').onclick = () => { haptic('LIGHT'); go('menu'); };
}

function openPauseModal() {
  modalUI.classList.remove('hidden');
  modalUI.innerHTML = `<div class="panel panel-sm">
    <h2 class="panel-title">Paused</h2>
    <div class="seg" id="p-view-seg">
      <button data-v="2d" class="${SV.view === '2d' ? 'active' : ''}">2D Mode</button>
      <button data-v="3d" class="${SV.view === '3d' ? 'active' : ''}">3D Mode</button>
    </div>
    <button class="btn btn-primary" style="width:100%" id="p-res">Resume</button>
    <button class="btn" style="width:100%" id="p-mute">${SV.mute ? 'Sound: OFF' : 'Sound: ON'}</button>
    <button class="btn" style="width:100%" id="p-menu">Main Menu</button>
  </div>`;
  modalUI.querySelectorAll('#p-view-seg button').forEach((b) => (b.onclick = () => { haptic('LIGHT'); setViewMode(b.dataset.v); openPauseModal(); }));
  modalUI.querySelector('#p-res').onclick = () => { haptic('LIGHT'); go('play'); };
  modalUI.querySelector('#p-mute').onclick = () => { SV.mute = !SV.mute; save(); openPauseModal(); };
  modalUI.querySelector('#p-menu').onclick = () => { haptic('LIGHT'); go('menu'); };
}

function openResultModal() {
  modalUI.classList.remove('hidden');
  const isCamp = mode === 'camp', won = st === 'win';
  const title = isCamp ? (won ? 'Target Down!' : 'You Fell') : (won ? 'Player 1 Wins!' : 'Player 2 Wins!');
  const sub = isCamp ? (won ? `+${lvC.toLocaleString()} coins earned` : 'Level score not counted') : 'Local 2-Player Duel';
  modalUI.innerHTML = `<div class="panel panel-sm">
    <h2 class="panel-title" style="color:${won ? 'var(--gold)' : 'var(--coral)'}">${title}</h2>
    <div style="font-size:14px;color:var(--muted);font-weight:700">${sub}</div>
    <button class="btn btn-primary" style="width:100%" id="r-next">${isCamp ? (won ? 'Next Level' : 'Retry') : 'Rematch'}</button>
    <button class="btn" style="width:100%" id="r-menu">Main Menu</button>
  </div>`;
  modalUI.querySelector('#r-next').onclick = () => {
    haptic('LIGHT');
    if (isCamp && won) level++;
    if (sv && !won) { level = 1; score = 0; }
    newLevel(); go('play');
  };
  modalUI.querySelector('#r-menu').onclick = () => { haptic('LIGHT'); go('menu'); };
}

/* ---- Input & Android Lifecycle ---- */
const drags = {};
function dv(f) { const d = f.drag, dx = d.sx - d.x, dy = d.sy - d.y, l = Math.hypot(dx, dy), k = (Math.min(l, 120) / 120) * (MAXV / (l || 1)); return { x: dx * k, y: dy * k, l }; }
function pt(e) { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }; }

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (_) {}
  if (scene === 'logo') { it = 0; parts = []; go('intro'); return; }
  if (scene === 'intro') { newLevel(); go('menu'); return; }
  if (scene !== 'play' || st !== 'play') return;
  const q = pt(e);
  const ca = arrows.find((a) => a.o === P && a.o.type === 9 && !a.stuck && !a.sp);
  if (ca) {
    ca.sp = 1;
    [-0.18, 0.18].forEach((r) => { const c = Math.cos(r), sn = Math.sin(r); arrows.push({ x: ca.x, y: ca.y, vx: ca.vx * c - ca.vy * sn, vy: ca.vx * sn + ca.vy * c, o: ca.o, life: 0, stuck: false, b: 0, sp: 1 }); });
    snd(700, 0.1); return;
  }
  const f = mode === 'duel' && q.x > W / 2 ? E : P;
  if (f.dead || f.drag) return;
  f.drag = { sx: q.x, sy: q.y, x: q.x, y: q.y };
  drags[e.pointerId] = f;
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', (e) => {
  const f = drags[e.pointerId]; if (!f || !f.drag) return;
  const q = pt(e); f.drag.x = q.x; f.drag.y = q.y;
  const v = dv(f);
  if (v.l > 6) { f.av = { x: v.x, y: v.y }; f.tp = Math.min(1, v.l / 120); }
});
function up(e) {
  const f = drags[e.pointerId]; if (!f) return;
  delete drags[e.pointerId];
  const v = dv(f);
  if (v.l > 14 && f.cool <= 0 && st === 'play' && !f.dead && scene === 'play') { fire(f, v.x, v.y); f.cool = 0.45; }
  f.pull = 0; f.drag = null; f.av = { x: f.dir * Math.cos(0.3), y: -Math.sin(0.3) };
}
addEventListener('pointerup', up); addEventListener('pointercancel', up);

function onBg() { if (scene === 'play' && st === 'play') go('pause'); if (AC && AC.state === 'running') try { AC.suspend(); } catch (_) {} }
document.addEventListener('visibilitychange', () => { if (document.hidden) onBg(); });
try {
  const Ap = window.Capacitor?.Plugins?.App;
  if (Ap) {
    Ap.addListener('appStateChange', ({ isActive }) => { if (!isActive) onBg(); });
    Ap.addListener('backButton', () => {
      if (scene === 'play' && st === 'play') go('pause');
      else if (scene === 'pause') go('play');
      else if (scene === 'play' && st !== 'play') go('menu');
      else if (scene === 'shop' || scene === 'miss') go('menu');
      else Ap.exitApp();
    });
  }
} catch (_) {}

/* ---- Wire Menu Controls ---- */
document.querySelectorAll('#m-view-seg button').forEach((b) => (b.onclick = () => { haptic('LIGHT'); setViewMode(b.dataset.v); }));
$('m-diff').onclick = () => { haptic('LIGHT'); SV.diff = ((SV.diff || 0) + 1) % 3; save(); refreshMenuUI(); };
$('m-mute').onclick = () => { haptic('LIGHT'); SV.mute = !SV.mute; save(); refreshMenuUI(); };
$('btn-camp').onclick = () => { haptic('MEDIUM'); startGame('camp'); };
$('btn-surv').onclick = () => { haptic('MEDIUM'); startGame('surv'); };
$('btn-boss').onclick = () => { haptic('MEDIUM'); startGame('boss'); };
$('btn-duel').onclick = () => { haptic('MEDIUM'); startGame('duel'); };
$('btn-shop').onclick = () => { haptic('LIGHT'); go('shop'); };
$('btn-miss').onclick = () => { haptic('LIGHT'); go('miss'); };
$('btn-pause').onclick = () => { haptic('LIGHT'); go('pause'); };

/* ---- Resize & Main Loop ---- */
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
  const vw = Math.max(1, innerWidth), vh = Math.max(1, innerHeight);
  W = Math.max(800, Math.round((H * vw) / vh)); OX = (W - 800) / 2;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  K = cv.width / W; KY = cv.height / H; bgc = [];
  r3d.resize(vw, vh);
  if (P) {
    const oldPx = PX; PX = Math.round(115 + OX * 0.35); P.x = PX;
    if (!P.dead) pose(P);
    if (L) { L.ex = Math.max(PX + 280, Math.min(W - 80, L.ex + (PX - oldPx))); if (E) { E.x = L.ex; if (!E.dead) pose(E); } }
  }
}
function stepMusic(dt) {
  if (SV.mute || !AC || document.hidden || AC.state === 'suspended') return;
  mT += dt; const iv = scene === 'play' ? 0.2 : 0.26;
  if (mT < iv) return; mT -= iv;
  const sc = [0, 3, 7, 10, 12, 10, 7, 3], base = [110, 98, 87, 98][(mi >> 3) & 3], t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.value = base * Math.pow(2, sc[mi % 8] / 12) * (scene === 'play' ? 1 : 0.5);
  g.gain.setValueAtTime(0.03, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.2); mi++;
}

addEventListener('resize', resize);
resize();
newLevel();
setViewMode(SV.view);
go('logo');
pendingToast = checkDailyStreak();

// Expose debug handle for live inspection
window.__DUSK = { getState: () => ({ scene, st, mode, level, view: SV.view, W, H, fps: lastFps, P, E }), setViewMode, go };
let last = performance.now(), frames = 0, fpsT = last, lastFps = 60;

(function loop(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t; tm += dt; ac += dt; stepMusic(dt);
  frames++;
  if (t - fpsT >= 1000) { lastFps = Math.round((frames * 1000) / (t - fpsT)); frames = 0; fpsT = t; }
  while (ac >= 1 / 60) {
    ac -= 1 / 60;
    if (scene === 'logo') lStep();
    else if (scene === 'intro') iStep();
    else if (scene === 'play') {
      const targetTs = slow > 0 ? 0.28 : 1.0;
      if (slow > 0) slow--;
      timeScale += (targetTs - timeScale) * 0.25;
      step((1 / 60) * timeScale, timeScale);
    } else if (scene === 'menu') {
      step(1 / 60, 1);
    }
  }
  draw();
  requestAnimationFrame(loop);
})(last);
