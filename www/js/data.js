export const SK = [
  ['Amber', '#ffb347', 0],
  ['Crimson', '#ff6b6b', 10000],
  ['Azure', '#5cc8ff', 12500],
  ['Violet', '#c78bff', 15000],
  ['Jade', '#3ddc97', 18000],
  ['Shadow', '#8b8fa8', 21000],
  ['Gold', '#ffd23f', 25000],
];

export const AR = [
  ['Standard', 0, '#f5e6c8'],
  ['Fire +50%', 10000, '#ff9a3c'],
  ['Triple shot', 14000, '#f5e6c8'],
  ['Bouncing', 11500, '#8fe8ff'],
  ['Explosive', 22000, '#ff5d5d'],
  ['Homing', 18000, '#d38bff'],
  ['Piercing', 13000, '#ffe36b'],
  ['Black hole', 25000, '#7a5cff'],
  ['Chain bolt', 20000, '#ffee55'],
  ['Clone', 23500, '#7dffb0'],
];

export const BW = [
  ['Wood', '#8a5a2b', 0],
  ['Bone', '#e8e0cc', 10000],
  ['Crystal', '#8fe8ff', 12500],
  ['Flame', '#ff7a3c', 16000],
  ['Jade', '#3ddc97', 14500],
  ['Shadow', '#6a6fa0', 20000],
  ['Golden', '#ffd23f', 25000],
];

export const TR = [
  ['White', '#ffffff', 0],
  ['Gold', '#ffd36b', 10000],
  ['Cyan', '#5cf2ff', 13000],
  ['Rainbow', null, 25000],
  ['Pink', '#ff7bd5', 16000],
  ['Lime', '#b8ff5c', 20000],
];

export const EF = [
  ['Classic', '#ffffff', 0],
  ['Confetti', '#ff7bd5', 12000],
  ['Gold burst', '#ffd23f', 25000],
  ['Smoke', '#aaaaaa', 10000],
  ['Ice', '#aee8ff', 16000],
];

export const UP_PRICES = [10000, 13500, 17500, 21000, 25000];

export const UP = [
  ['Max Health', '+20 HP per level', 10000],
  ['Arrow Damage', '+10% damage per level', 10000],
  ['Coin Bonus', '+10% coins per level', 10000],
  ['Regeneration', '+0.25 HP/sec per level', 10000],
];

export const MS = [
  ['Get 10 headshots', 'hs', 10, 1200],
  ['Win 5 levels', 'w', 5, 1200],
  ['Fire 100 arrows', 'sh', 100, 1000],
  ['Get 25 headshots', 'hs', 25, 2500],
  ['Reach a x8 combo', 'cb', 8, 2000],
  ['Defeat a boss', 'bo', 1, 2500],
  ['Win 3 levels without damage', 'nd', 3, 3500],
  ['Defeat 2 elite enemies', 'el', 2, 4000],
  ['Reach level 10', 'lv', 10, 5000],
];

export const TH = [
  { n: 'Dusk', s: ['#1d2050', '#8d4a7a', '#e0755a', '#f6b06a'], sun: '#ffe9b8', h1: '#4a3466', h2: '#352a58', gr: '#151633', st: 40, am: 0 },
  { n: 'Desert', s: ['#3a2a6b', '#c1566b', '#f08a4b', '#ffd27a'], sun: '#fff1c1', h1: '#b5603f', h2: '#8f4a35', gr: '#4a2a22', st: 15, am: 1, ac: '#f3d9a4' },
  { n: 'Snow Peaks', s: ['#0f1b3d', '#3b5b8f', '#8fb6d9', '#e6f2ff'], sun: '#ffffff', h1: '#6f8fb8', h2: '#4c6a96', gr: '#24365f', st: 60, am: 2, ac: '#fff' },
  { n: 'Lava Cave', s: ['#1a0a14', '#3d1220', '#7a2a1c', '#d4561f'], sun: '#ff8a3c', h1: '#2a1018', h2: '#1c0a10', gr: '#0e0508', st: 0, am: 3, ac: '#ff9a3c' },
  { n: 'Sky Islands', s: ['#4aa3e8', '#8fd0f5', '#d9f0ff', '#fff1d6'], sun: '#fff6c8', h1: '#cfe6f7', h2: '#a9d0ec', gr: '#2f5a85', st: 0, am: 3, ac: '#fff' },
  { n: 'Haunted Swamp', s: ['#0b1a14', '#16382c', '#2f5a40', '#6f8f5a'], sun: '#d9ffb0', h1: '#16301f', h2: '#0f2217', gr: '#0a140f', st: 20, am: 3, ac: '#d9ff7a' },
  { n: 'Neon City', s: ['#0a0626', '#2a0f5c', '#7a1f8f', '#ff4fa3'], sun: '#4fffe0', h1: '#1a0f44', h2: '#120a30', gr: '#0a0620', st: 50, am: 2, ac: '#7df9ff' },
];

export const TABS = [
  ['Skins', SK, 'skins', 'skin'],
  ['Arrows', AR, 'arrows', 'arrow'],
  ['Bows', BW, 'bows', 'bow'],
  ['Trails', TR, 'trails', 'trail'],
  ['Effects', EF, 'fxs', 'fx'],
];

export const CAP = 5000;

export const SV = {
  coins: 0,
  best: 1,
  bs: 0,
  bb: 0,
  skins: [1, 0, 0, 0, 0, 0, 0],
  arrows: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  skin: 0,
  arrow: 0,
  daily: '',
  bows: [1, 0, 0, 0, 0, 0, 0],
  bow: 0,
  trails: [1, 0, 0, 0, 0, 0],
  trail: 0,
  fxs: [1, 0, 0, 0, 0],
  fx: 0,
  diff: 0,
  up: [0, 0, 0, 0],
  m: { hs: 0, w: 0, sh: 0, cb: 0, bo: 0, el: 0, nd: 0, lv: 0, c: Array(MS.length).fill(0) },
  streak: 0,
  last: '',
  view: '3d', // Default to showcase 3D, 1-tap toggle to 2D anytime
  mute: false,
};

try {
  Object.assign(SV, JSON.parse(localStorage.getItem('dusk') || '{}'));
} catch (_) {}

const norm = (a, n, d) => {
  if (!Array.isArray(a)) a = [];
  while (a.length < n) a.push(d);
  return a;
};

SV.skins = norm(SV.skins, SK.length, 0); SV.skins[0] = 1;
SV.arrows = norm(SV.arrows, AR.length, 0); SV.arrows[0] = 1;
SV.bows = norm(SV.bows, BW.length, 0); SV.bows[0] = 1;
SV.trails = norm(SV.trails, TR.length, 0); SV.trails[0] = 1;
SV.fxs = norm(SV.fxs, EF.length, 0); SV.fxs[0] = 1;
SV.up = norm(SV.up, UP.length, 0);
SV.m = SV.m || { hs: 0, w: 0, sh: 0, cb: 0, bo: 0, el: 0, nd: 0, lv: 0, c: [] };
SV.m.c = norm(SV.m.c, MS.length, 0);
if (SV.view !== '2d' && SV.view !== '3d') SV.view = '3d';

export function save() {
  try {
    localStorage.setItem('dusk', JSON.stringify(SV));
  } catch (_) {}
}

export function checkDailyStreak() {
  const today = new Date().toDateString();
  if (SV.daily === today) return null;
  const yd = new Date(Date.now() - 864e5).toDateString();
  SV.streak = SV.last === yd ? (SV.streak || 0) + 1 : 1;
  SV.last = today;
  SV.daily = today;
  const reward = Math.min(2500, 400 + SV.streak * 200);
  SV.coins += reward;
  SV.m = { hs: 0, w: 0, sh: 0, cb: 0, bo: 0, el: 0, nd: 0, lv: 0, c: Array(MS.length).fill(0) };
  save();
  return `Day ${SV.streak} Streak: +${reward.toLocaleString()} coins!`;
}
