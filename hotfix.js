/**
 * Hotfix: a small run-and-gun game that lives in the header banner.
 * It plays itself as a quiet demo until someone presses Play.
 * All art is drawn from the pixel maps below; there are no image or sound files.
 */
(function () {
  const wrapper = document.querySelector('.banner-wrapper');
  const banner = document.querySelector('.banner-bg');
  if (!wrapper || !banner) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  /* ---------- Level ---------- */
  const GROUND = 92, WORLD_H = 112, LENGTH = 2600, LIVES = 5;
  const STREET = [[0, 430], [462, 900], [940, 1240], [1284, 1700], [1740, 2060], [2100, LENGTH]];
  const DECKS = [
    [170, 250, 66], [280, 350, 44], [400, 500, 62], [560, 640, 66], [650, 740, 44], [820, 960, 64], [1010, 1080, 66],
    [1090, 1180, 46], [1210, 1310, 62], [1400, 1480, 66], [1500, 1600, 46], [1670, 1760, 62], [1830, 1910, 66],
    [1930, 2010, 46], [2040, 2120, 64], [2230, 2290, 66], [2436, 2492, 68]
  ];
  const SPAWNS = [
    ['crate', 245, 34, 'S'], ['sniper', 320, 44], ['flyer', 390, 40], ['flyer', 408, 48], ['flyer', 426, 40],
    ['server', 604, GROUND], ['sniper', 700, 44], ['crate', 770, 36, 'R'], ['flyer', 800, 52], ['flyer', 820, 44], ['server', 880, GROUND],
    ['sniper', 1050, 66], ['server', 1140, 46], ['crate', 1190, 30, 'C'], ['sniper', 1265, 62],
    ['flyer', 1350, 44], ['flyer', 1368, 54], ['flyer', 1386, 44], ['server', 1440, GROUND], ['crate', 1500, 30, 'S'], ['sniper', 1560, 46], ['server', 1640, GROUND],
    ['flyer', 1700, 40], ['flyer', 1720, 50], ['sniper', 1800, GROUND], ['server', 1880, 66], ['crate', 1905, 28, 'P'], ['sniper', 1970, 46], ['flyer', 2020, 40], ['flyer', 2040, 50],
    ['server', 2170, GROUND], ['crate', 2200, 34, 'C'], ['sniper', 2260, 66], ['flyer', 2310, 44], ['flyer', 2330, 54]
  ].map(([type, x, y, item]) => ({ type, x, y, item }));

  /* ---------- Sprites ---------- */
  const COLOURS = {
    h: '#231a2e', H: '#3d2f4d', o: '#ffb52e', s: '#d9986a', S: '#b87750', k: '#15101f', w: '#fff6e6', W: '#d9c9bd', j: '#3f7bf0', J: '#274fa8',
    g: '#9be84f', G: '#4fae3a', d: '#256b34', r: '#ff4f5e', R: '#b3263f', y: '#ffd84a', Y: '#e09a1f', v: '#ffffff', m: '#c7d0e4', M: '#7f8bab', n: '#3b4566', b: '#8fd0ff', c: '#7a4a2c'
  };
  const sprite = rows => {
    const make = flip => {
      const c = document.createElement('canvas'), w = Math.max(...rows.map(r => r.length));
      c.width = w; c.height = rows.length;
      const g = c.getContext('2d');
      rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (!COLOURS[ch]) return;
        g.fillStyle = COLOURS[ch];
        g.fillRect(flip ? w - 1 - x : x, y, 1, 1);
      }));
      return c;
    };
    return { right: make(false), left: make(true), w: Math.max(...rows.map(r => r.length)), h: rows.length };
  };
  const ART = {
    top: sprite(['..hhhhhh..', '.hhhhhhhh.', '.hoohhhss.', '.hoohssks.', '.hoosssss.', '..hhssss..', '...wsss...', '..wwwwww..', '.wwwwwwww.', '.WwwwwwwW.', '.WwwwwwwW.', '..wwwwww..', '..WwwwwW..']),
    stand: sprite(['..jjjjjj..', '..jjjjjj..', '..jjj.jj..', '..jj..jj..', '..JJ..jj..', '..JJ..jj..', '..vv..vv..', '..vvv.vvv.']),
    run: [
      sprite(['..jjjjjj...', '..JjjjjjJ..', '.JJj..jjj..', '.JJ....jjj.', 'JJ......jj.', 'JJ......jj.', 'vv......vvv', 'v..........']),
      sprite(['..jjjjjj...', '..jjjjj....', '..JJjjj....', '.JJ.jjj....', 'JJ..jj.....', 'vv..jj.....', 'v...vv.....', '....vvv....']),
      sprite(['..jjjjjj...', '..jJJJJjj..', '.jjJ..JJJ..', '.jj....JJJ.', 'jj......JJ.', 'jj......JJ.', 'vv......vvv', 'v..........']),
      sprite(['..jjjjjj...', '..jjJJJ....', '..jjJJJ....', '.jj.JJJ....', 'jj..JJ.....', 'vv..JJ.....', 'v...vv.....', '....vvv....'])
    ],
    spin: sprite(['....hhhh....', '..hhhhhhww..', '.hhoohhwwww.', '.hooosswwww.', '.hssssswwjj.', '.wsssswwjjjj', '.wwwwwwjjjjj', '..wwwwjjjjj.', '..WWwJjjjj..', '...vvJJjj...', '....vvv.....']),
    prone: sprite(['..............hhhhh.', '.............hoohhh.', '.............hoossk.', 'vvjjjjjjwwwwwwsssss.', 'vvJjjjjjwwwwwwwss...', '..JJJJJJWWWWWWW.....']),
    crawler: [
      sprite(['...gggggg...', '..gvggggGg..', '.kgggGggggG.', 'vkgggGgggGGG', '.gggGGGGGGd.', '..d.d.d.d.d.', '.d..d..d..d.']),
      sprite(['...gggggg...', '..gvggggGg..', '.kgggGggggG.', 'vkgggGgggGGG', '.gggGGGGGGd.', '.d.d.d.d.d..', 'd..d..d..d..'])
    ],
    flyer: [
      sprite(['..bb..bb....', '..bbb.bbb...', '...bb.bb....', '.kyyyyyyy...', 'vkyYyYyYyYk.', '.yyyyyyyy...', '..Y.Y.Y.....']),
      sprite(['............', '............', '.kyyyyyyy...', 'vkyYyYyYyYk.', '.yyybbybb...', '..bbb.bbb...', '..bb..bb....'])
    ],
    sniper: sprite(['..d....d..', '...d..d...', '..rrrrrr..', '.rvkrrrrr.', '.rkkrrrrR.', '..rrrrrR..', '...RRRR...', '..rrrrrr..', '.rRrrrrRr.', '.r.rrrr.r.', '...RRRR...', '..RR..RR..', '..R....R..', '.RR....RR.']),
    server: sprite(['.nnnnnnnnnnnn.', 'nmmmmmmmmmmmmn', 'nmMMMMMMMMMMmn', 'nmMkkkkkkkkMmn', 'nmMkkkkkkkkMmn', 'nmMMMMMMMMMMmn', 'nmmmmmmmmmmmmn', 'nmMMMMMMMMMMmn', 'nmMkkkkkkkkMmn', 'nmMMMMMMMMMMmn', 'nmmmmmmmmmmmmn', '.nnnnnnnnnnnn.']),
    crate: sprite(['bbbb....bbbb', '....nnnn....', '.oooooooooo.', '.oYYYYYYYYo.', '.oY......Yo.', '.oY......Yo.', '.oY......Yo.', '.oYYYYYYYYo.', '.oooooooooo.'].map(r => r.replace(/Y\.{6}Y/, 'YccccccY')))
  };
  const GLYPHS = { S: ['###', '#..', '###', '..#', '###'], R: ['##.', '#.#', '##.', '#.#', '#.#'], P: ['###', '#.#', '###', '#..', '#..'], C: ['###', '#..', '#..', '#..', '###'] };
  const THEMES = {
    night: { sky: [['#0a0e2a', '#2c0b22'], ['#2b479c', '#c2405f']], tint: ['#1b2f86', '#8c1f49'], far: '#26356f', near: '#1a2350', nearLit: '#2c3a78', stone: '#8f8aa8', stoneDark: '#5d5880', leaf: '#1d5148', blossom: '#a8517c', window: '#ffd68a', orb: '#fff3d6', page: '#0a0a0a', mist: '#1b1a2b', road: '#34385a', kerb: '#9aa3c7', soil: '#1d2040', brick: '#282c52', deck: '#aab2d0', deckDark: '#5a6390', lit: .5 },
    day: { sky: [['#4f8cf0', '#f0708c'], ['#cfe6ff', '#ffe3d6']], tint: ['#7fa9f5', '#f58ea3'], far: '#b9cdf5', near: '#8ba4dd', nearLit: '#a9bdec', stone: '#f3ead8', stoneDark: '#c3b3a8', leaf: '#4f9f7d', blossom: '#f79ac0', window: '#e8f2ff', orb: '#fffbe8', page: '#ffffff', mist: '#eaf0ff', road: '#5b6390', kerb: '#f4f1ea', soil: '#454c7c', brick: '#525a8e', deck: '#f1ede4', deckDark: '#8d8fb5', lit: 0 }
  };

  const rand = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return [c, c.getContext('2d')]; };
  const box = (g, x, y, w, h, colour) => { g.fillStyle = colour; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = (g, cx, cy, r, colour) => {
    g.fillStyle = colour;
    for (let y = Math.ceil(-r); y <= r; y++) { const half = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx) - half, Math.round(cy) + y, half * 2, 1); }
  };

  /* ---------- Scenery ---------- */
  let theme, VW = 1, VH = 1, skyArt, farArt, nearArt, mistArt, tintLayer, tintCtx;

  function paintScenery() {
    theme = THEMES[document.documentElement.classList.contains('dark') ? 'night' : 'day'];
    const night = theme === THEMES.night;
    let g;
    [skyArt, g] = layer(VW, VH);
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const [[tl, tr], [bl, br]] = theme.sky.map(row => row.map(rgb)), data = g.createImageData(VW, VH);
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const d = (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16, v = Math.min(5, Math.floor(y / (VH * .7) * 5 + d)) / 5, u = Math.min(11, Math.floor(x / VW * 11 + d)) / 11;
      const c = lerp(lerp(tl, tr, u), lerp(bl, br, u), v), i = (y * VW + x) * 4;
      data.data[i] = c[0]; data.data[i + 1] = c[1]; data.data[i + 2] = c[2]; data.data[i + 3] = 255;
    }
    g.putImageData(data, 0, 0);
    if (night) for (let i = 0; i < VW / 6; i++) { g.globalAlpha = .35 + rand(i, 3) * .65; box(g, rand(i, 1) * VW, rand(i, 2) * VH * .5, 1, 1, '#dfe8ff'); }
    g.globalAlpha = .16; disc(g, VW * .74, VH * .2, 12, theme.orb);
    g.globalAlpha = 1; disc(g, VW * .74, VH * .2, 7, theme.orb);

    [farArt, g] = layer(512, WORLD_H);
    for (let x = 0, i = 0; x < 512; i++) {
      const w = 10 + rand(i, 5) * 16, h = 18 + rand(i, 6) * 30;
      box(g, x, 84 - h, w, h + 40, theme.far);
      if (rand(i, 7) > .6) box(g, x + w / 2, 84 - h - 6, 1, 6, theme.far);
      for (let n = 0; n < 6; n++) if (rand(i * 9 + n, 8) < theme.lit) box(g, x + 2 + rand(i, n) * (w - 5), 84 - h + 3 + rand(n, i) * (h - 8), 1, 2, theme.window);
      x += w + 1;
    }

    [nearArt, g] = layer(768, WORLD_H);
    const house = (x, w, h, i) => {
      box(g, x, 88 - h, w, h + 30, theme.near); box(g, x, 88 - h, 2, h + 30, theme.nearLit); box(g, x - 1, 87 - h, w + 2, 2, theme.nearLit);
      for (let wy = 88 - h + 5; wy < 84; wy += 7) for (let wx = x + 4; wx < x + w - 4; wx += 6) box(g, wx, wy, 3, 4, rand(wx, wy) < (night ? .4 : .75) ? theme.window : theme.nearLit);
      if (i % 2) { box(g, x + 4, 83 - h, 6, 4, theme.near); box(g, x + 5, 82 - h, 4, 1, theme.nearLit); }   // rooftop water tank
    };
    for (let x = 0, i = 0; x < 760; i++) { const w = 20 + rand(i, 12) * 14; if (x < 150 || x > 300) house(x, Math.min(w, 766 - x), 20 + rand(i, 13) * 26, i); x += w + 3; }
    const tower = 470; house(tower, 26, 58, 0); house(tower + 5, 16, 68, 0); box(g, tower + 12, 10, 2, 10, theme.nearLit);
    // Vidhana Soudha
    const c = 226, base = 86, st = theme.stone, sd = theme.stoneDark;
    box(g, c - 60, base - 18, 120, 48, st); box(g, c - 60, base - 20, 120, 2, sd);
    for (let x = c - 56; x < c + 56; x += 5) box(g, x, base - 14, 2, 11, sd);
    box(g, c - 20, base - 28, 40, 58, st); box(g, c - 22, base - 30, 44, 2, sd);
    for (let x = c - 16; x < c + 16; x += 6) box(g, x, base - 24, 3, 20, sd);
    box(g, c - 9, base - 36, 18, 6, st); disc(g, c, base - 36, 9, st); box(g, c - 9, base - 36, 18, 1, sd); disc(g, c + 4, base - 38, 3, sd); box(g, c - 1, base - 51, 2, 6, theme.window);
    for (const x of [c - 55, c + 55, c - 17, c + 17]) { const top = Math.abs(x - c) > 30 ? 24 : 32; box(g, x - 4, base - top, 8, 6, st); disc(g, x, base - top, 4, st); box(g, x, base - top - 7, 1, 3, sd); }
    for (let i = 0; i < 46; i++) { const x = i * 17 + rand(i, 14) * 8, r = 5 + rand(i, 15) * 5, pink = rand(i, 16) > .68; disc(g, x, 90 - r * .4, r, pink ? theme.blossom : theme.leaf); }

    [mistArt, g] = layer(VW, VH);
    const puffs = (level, size, gap, seed, colour) => { for (let i = -1; i <= VW / gap + 1; i++) { const r = size * (.75 + rand(i, seed) * .5); disc(g, (i + rand(i, seed + 1) * .5) * gap, level + size, r, colour); } box(g, 0, level + size, VW, VH, colour); };
    puffs(VH * .745, 6, 8, 91, theme.mist);
    puffs(VH * .79, 7, 9, 95, theme.page);
    [tintLayer, tintCtx] = layer(VW, WORLD_H);
  }

  /* ---------- State ---------- */
  const keys = {};
  let playing = false, ready = true, touch = false, paused = false, over = '', soundOn = false, tick = 0, camX = 0, camY = 30, mist = 0, score = 0, shake = 0, bossOn = false, spawned = 0, konami = 0;
  let hero, boss, bugs, shots, stings, items, bits;
  let best = 0;
  try { best = +localStorage.getItem('hotfix-best') || 0; } catch (e) { /* private mode */ }

  function reset() {
    hero = { x: 40, y: GROUND, vx: 0, vy: 0, face: 1, aim: [1, 0], ground: true, prone: false, inv: 90, down: 0, weapon: 'N', cool: 0, shield: 0, lives: LIVES, drop: 0 };
    boss = { hp: 45, max: 45, hurt: 0, dying: 0 };
    bugs = []; shots = []; stings = []; items = []; bits = [];
    camX = 0; score = 0; tick = 0; shake = 0; bossOn = false; spawned = 0; over = ''; paused = false;
  }

  /* ---------- Sound: off until the visitor turns it on ---------- */
  let audio;
  function sound(kind) {
    if (!soundOn || !playing) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const [wave, from, to, len, vol] = { shot: ['square', 720, 240, .07, .025], jump: ['square', 220, 480, .12, .03], pop: ['sawtooth', 190, 40, .16, .05], get: ['triangle', 520, 1040, .22, .07], hurt: ['sawtooth', 320, 50, .45, .07], boom: ['sawtooth', 120, 24, .7, .1] }[kind];
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = wave; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  }

  /* ---------- Rules ---------- */
  const surfaces = () => [...STREET.map(([a, b]) => [a, b, GROUND]), ...DECKS];
  const SURFACES = surfaces();
  const landing = (x, from, to, skipDecks) => {
    let hit = null;
    for (const [a, b, y] of SURFACES) if (x >= a - 3 && x <= b + 3 && from <= y && to >= y && !(skipDecks && y < GROUND) && (hit === null || y < hit)) hit = y;
    return hit;
  };
  const burst = (x, y, colours, count = 10, power = 1.6) => {
    for (let i = 0; i < count; i++) { const a = Math.random() * 6.28, v = power * (.3 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .5, life: 16 + Math.random() * 16, colour: colours[i % colours.length], size: Math.random() < .4 ? 2 : 1 }); }
  };
  const muzzle = () => {
    const [dx, dy] = hero.aim, len = dx && dy ? 7 : 10;
    const sx = hero.prone ? hero.x + hero.face * 6 : hero.x + hero.face, sy = hero.prone ? hero.y - 3 : hero.ground ? hero.y - 10 : hero.y - 9;
    return { sx, sy, x: sx + dx * len, y: sy + dy * len };
  };
  function shoot() {
    const m = muzzle(), angle = Math.atan2(hero.aim[1], hero.aim[0]);
    const spread = hero.weapon === 'S' ? [-.3, -.15, 0, .15, .3] : [0];
    for (const off of spread) shots.push({ x: m.x, y: m.y, vx: Math.cos(angle + off) * 3.8, vy: Math.sin(angle + off) * 3.8, life: 80, kind: hero.weapon, hits: new Set() });
    hero.cool = { N: 11, R: 6, S: 15, P: 14 }[hero.weapon];
    sound('shot');
  }
  function sting(x, y, tx, ty, speed = 1.25) { const a = Math.atan2(ty - y, tx - x); stings.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 260 }); }
  function hurtHero() {
    if (hero.inv > 0 || hero.down > 0 || hero.shield > 0 || !playing || over) return;
    hero.down = 70; hero.vy = -2.6; hero.vx = -hero.face * .8; hero.weapon = 'N'; hero.lives--; shake = 10;
    burst(hero.x, hero.y - 10, ['#ffb52e', '#fff6e6', '#ff4f5e'], 16); sound('hurt'); hud();
  }
  function killBug(bug) {
    bug.gone = true;
    const [points, colours] = { crawler: [100, ['#9be84f', '#4fae3a']], flyer: [150, ['#ffd84a', '#8fd0ff']], sniper: [300, ['#ff4f5e', '#b3263f']], server: [500, ['#c7d0e4', '#ffb52e', '#ff4f5e']], crate: [100, ['#ffb52e', '#7a4a2c']] }[bug.type];
    score += points; burst(bug.x, bug.y - 6, colours, bug.type === 'server' ? 22 : 12); sound('pop');
    if (bug.type === 'crate') items.push({ x: bug.x, y: bug.y, vx: .5, vy: -2.4, kind: bug.item, life: 900 });
    hud();
  }

  // The demo player: runs right, hops gaps, and shoots whatever is closest
  function demoKeys() {
    const k = { right: true, fire: false };
    const ahead = landing(hero.x + 12, GROUND, GROUND) === null && hero.y >= GROUND - 1;
    let near = null, dist = 130;
    for (const b of bugs) { const d = Math.hypot(b.x - hero.x, b.y - hero.y); if (b.x > hero.x - 10 && d < dist) { near = b; dist = d; } }
    if (near) {
      const dy = near.y - 6 - (hero.y - 12), dx = near.x - hero.x;
      k.fire = true; k.up = dy < -10 && -dy > dx * .4; k.down = false;
      if (near.type === 'crawler' && dx < 20 && dx > 0) k.jump = true;
      if (near.type === 'server' && dx < 44) k.right = false;
    }
    if (ahead || (tick % 170 === 60)) k.jump = true;
    return k;
  }

  function step() {
    tick++;
    const k = playing ? keys : demoKeys();
    if (shake) shake--;

    /* Hero */
    if (hero.down > 0) {
      hero.down--; hero.vy += .2; hero.x += hero.vx; hero.y += hero.vy;
      const floor = hero.vy > 0 ? landing(hero.x, hero.y - hero.vy, hero.y) : null;
      if (floor !== null) { hero.y = floor; hero.vy = 0; hero.vx = 0; }
      if (hero.down === 0) {
        if (hero.lives <= 0) return finish('lost');
        let x = Math.max(camX + 30, 20);
        while (landing(x, GROUND, GROUND) === null) x += 6;
        Object.assign(hero, { x, y: 10, vx: 0, vy: 0, inv: 150, ground: false, prone: false });
      }
    } else if (!over) {
      const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      if (dir) hero.face = dir;
      hero.prone = hero.ground && k.down && !dir;
      hero.vx = hero.prone ? 0 : dir * 1.3;
      hero.aim = k.up ? (dir ? [hero.face, -1] : [0, -1]) : k.down && (dir || !hero.ground) ? (dir ? [hero.face, 1] : [0, 1]) : [hero.face, 0];
      if (hero.drop) hero.drop--;
      if (k.jump && !hero.held && hero.ground) {
        if (hero.prone && hero.y < GROUND) { hero.drop = 12; hero.ground = false; hero.prone = false; hero.y += 1; } else if (!hero.prone) { hero.vy = -4.1; hero.ground = false; sound('jump'); }
      }
      hero.held = !!k.jump && playing;
      const before = hero.y;
      if (!hero.ground) hero.vy = Math.min(hero.vy + .2, 4.5);
      hero.x = clamp(hero.x + hero.vx, camX + 8, bossOn ? LENGTH - 62 : LENGTH - 20);
      hero.y += hero.vy;
      const floor = hero.vy >= 0 ? landing(hero.x, before, hero.y + (hero.ground ? 1 : 0), hero.drop > 0) : null;
      if (floor !== null) { hero.y = floor; hero.vy = 0; hero.ground = true; } else hero.ground = false;
      if (hero.y > WORLD_H + 24) { if (playing) { hero.inv = 0; hero.shield = 0; hurtHero(); hero.vy = 0; hero.vx = 0; } else { hero.y = 10; hero.x += 30; } }
      if (hero.cool) hero.cool--;
      if (k.fire && !hero.cool) shoot();
      if (hero.inv) hero.inv--;
      if (hero.shield) hero.shield--;
    }
    camX = Math.max(camX, clamp(Math.round(hero.x - VW * .4), 0, LENGTH - VW));
    if (!playing && camX > LENGTH - VW - 220) return reset();

    /* Arrivals */
    while (spawned < SPAWNS.length && SPAWNS[spawned].x < camX + VW + 14) {
      const s = SPAWNS[spawned++];
      bugs.push({ ...s, born: tick, base: s.y, hp: { sniper: 2, server: 6 }[s.type] || 1, vy: 0 });
    }
    if (tick % 130 === 0 && !bossOn && bugs.length < 9) {
      const x = camX + VW + 12;
      if (landing(x, GROUND, GROUND) !== null) bugs.push({ type: 'crawler', x, y: GROUND, hp: 1, vy: 0, born: tick });
    }
    if (playing && !bossOn && camX >= LENGTH - VW) { bossOn = true; hud(); }

    /* Bugs */
    const heroMid = hero.y - (hero.prone ? 3 : 10);
    for (const b of bugs) {
      const age = tick - b.born, gap = Math.abs(b.x - hero.x);
      if (b.type === 'crawler') {
        b.x -= .75; b.vy += .2; const y = b.y + b.vy, floor = landing(b.x, b.y, y);
        if (floor !== null) { b.y = floor; b.vy = 0; } else b.y = y;
      } else if (b.type === 'flyer') { b.x -= 1.05; b.y = b.base + Math.sin(age / 14) * 9; }
      else if (b.type === 'crate') { b.x -= .55; b.y = b.base + Math.sin(age / 18) * 6; }
      else if (b.type === 'sniper' && age % 110 === 60 && b.x < camX + VW) sting(b.x - 4, b.y - 9, hero.x, heroMid);
      else if (b.type === 'server' && age % 80 === 40 && gap < 190 && b.x < camX + VW) sting(b.x, b.y - 8, hero.x, heroMid);
      if (b.hurt) b.hurt--;
      const half = b.type === 'server' ? 7 : 5, tall = b.type === 'sniper' ? 14 : b.type === 'server' ? 12 : 7;
      if (b.type !== 'crate' && gap < half + (hero.prone ? 8 : 3) && b.y > hero.y - (hero.prone ? 6 : hero.ground ? 19 : 14) && b.y - tall < hero.y) { if (hero.shield && playing) killBug(b); else hurtHero(); }
      if (b.x < camX - 24 || b.y > WORLD_H + 30) b.gone = true;
    }

    /* Boss */
    if (bossOn && !over) {
      if (boss.hurt) boss.hurt--;
      if (boss.dying) {
        boss.dying--; shake = 3;
        if (boss.dying % 7 === 0) { burst(LENGTH - 46 + Math.random() * 40, 24 + Math.random() * 60, ['#ffb52e', '#fff6e6', '#ff4f5e'], 18, 2.2); sound('boom'); }
        if (!boss.dying) { score += 5000 + hero.lives * 500; return finish('won'); }
      } else {
        const rage = boss.hp < boss.max / 2;
        if (tick % (rage ? 80 : 110) === 0) sting(LENGTH - 46, 30, hero.x, heroMid, 1.35);
        if (tick % (rage ? 80 : 110) === 45) sting(LENGTH - 46, 76, hero.x, heroMid, 1.35);
        if (tick % (rage ? 210 : 290) === 0) for (let i = -2; i <= 2; i++) stings.push({ x: LENGTH - 50, y: 54, vx: -1.15, vy: i * .3, life: 260 });
        if (tick % 200 === 100 && bugs.length < 4) bugs.push({ type: 'crawler', x: LENGTH - 56, y: GROUND, hp: 1, vy: 0, born: tick });
      }
    }

    /* Shots */
    for (const s of shots) {
      s.x += s.vx; s.y += s.vy; s.life--;
      if (s.x < camX - 6 || s.x > camX + VW + 6 || s.y < -10 || s.y > GROUND + 4) s.life = 0;
      for (const b of bugs) {
        if (b.gone || s.life <= 0 || s.hits.has(b) || b.x > camX + VW + 6) continue;
        const half = b.type === 'server' ? 8 : 7, tall = b.type === 'sniper' ? 15 : b.type === 'server' ? 13 : 11;
        if (Math.abs(s.x - b.x) < half && s.y > b.y - tall - 1 && s.y < b.y + 1) {
          s.hits.add(b); b.hp -= s.kind === 'P' ? 3 : 1; b.hurt = 4;
          if (s.kind !== 'P') s.life = 0;
          if (b.hp <= 0) killBug(b); else burst(s.x, s.y, ['#fff6e6'], 3, 1);
        }
      }
      if (bossOn && s.life > 0 && s.x > LENGTH - 50) {
        s.life = 0;
        const core = s.y > 42 && s.y < 66 && !boss.dying && !over;
        burst(s.x, s.y, core ? ['#ff4f5e', '#ffb52e'] : ['#7f8bab'], core ? 5 : 2, 1);
        if (core) { boss.hp -= s.kind === 'P' ? 2 : 1; boss.hurt = 5; score += 10; if (boss.hp <= 0) { boss.dying = 110; stings = []; bugs.forEach(b => { b.gone = true; }); } }
      }
    }
    for (const s of stings) {
      s.x += s.vx; s.y += s.vy; s.life--;
      if (Math.abs(s.x - hero.x) < (hero.prone ? 9 : 4) && s.y > hero.y - (hero.prone ? 6 : hero.ground ? 19 : 15) && s.y < hero.y) { s.life = 0; hurtHero(); }
      if (s.x < camX - 6 || s.x > camX + VW + 6 || s.y > GROUND + 12 || s.y < -10) s.life = 0;
    }
    for (const i of items) {
      i.life--; i.vy = Math.min(i.vy + .12, 3); const y = i.y + i.vy, floor = i.vy > 0 ? landing(i.x, i.y, y) : null;
      if (floor !== null) { i.y = floor; i.vy = 0; i.vx = 0; } else { i.y = y; i.x += i.vx; }
      if (hero.down === 0 && Math.abs(i.x - hero.x) < 10 && i.y > hero.y - 22 && i.y - 9 < hero.y) { i.life = 0; if (i.kind === 'C') hero.shield = 600; else hero.weapon = i.kind; score += 250; sound('get'); hud(); }
    }
    for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += .09; b.life--; }
    bugs = bugs.filter(b => !b.gone); shots = shots.filter(s => s.life > 0); stings = stings.filter(s => s.life > 0); items = items.filter(i => i.life > 0 && i.y < WORLD_H + 20); bits = bits.filter(b => b.life > 0);
  }

  /* ---------- Drawing ---------- */
  const show = (art, x, y, flip) => ctx.drawImage(flip ? art.left : art.right, Math.round(x - art.w / 2 - camX), Math.round(y - art.h - camY));
  const dot = (x, y, w, h, colour) => box(ctx, x - camX, y - camY, w, h, colour);

  function drawBackdrop() {
    ctx.drawImage(skyArt, 0, 0);
    const gradient = tintCtx.createLinearGradient(0, 0, VW, 0);
    gradient.addColorStop(0, theme.tint[0]); gradient.addColorStop(1, theme.tint[1]);
    for (const [art, speed, alpha] of [[farArt, .12, .6], [nearArt, .3, .42]]) {
      tintCtx.globalCompositeOperation = 'source-over'; tintCtx.globalAlpha = 1; tintCtx.clearRect(0, 0, VW, WORLD_H);
      const start = -Math.floor(camX * speed) % art.width;
      if (art === nearArt) {   // the metro line runs behind the houses' front row
        const train = (tick * .9) % (VW + 460) - 230;
        for (let x = start; x < VW; x += art.width) tintCtx.drawImage(art, x, 0);
        box(tintCtx, 0, 72, VW, 4, theme.stone); box(tintCtx, 0, 76, VW, 1, theme.stoneDark);
        for (let x = start % 48; x < VW; x += 48) box(tintCtx, x, 76, 4, 40, theme.stoneDark);
        for (let i = 0; i < 5; i++) {
          const x = train + i * 31;
          box(tintCtx, x, 62, 30, 9, '#eceaf2'); box(tintCtx, x, 69, 30, 2, '#8a3fc4'); box(tintCtx, x, 61, 30, 1, '#b7b2c6');
          for (let w = 3; w < 27; w += 5) box(tintCtx, x + w, 64, 3, 3, theme.lit ? theme.window : '#4b5680');
        }
      } else for (let x = start; x < VW; x += art.width) tintCtx.drawImage(art, x, 0);
      tintCtx.globalCompositeOperation = 'source-atop'; tintCtx.globalAlpha = alpha; tintCtx.fillStyle = gradient; tintCtx.fillRect(0, 0, VW, WORLD_H);
      ctx.drawImage(tintLayer, 0, Math.round(-camY));
    }
  }

  function drawLevel() {
    for (const [a, b] of STREET) {
      if (b < camX || a > camX + VW) continue;
      const from = Math.max(a, camX - 2), to = Math.min(b, camX + VW + 2);
      dot(from, GROUND, to - from, 60, theme.soil); dot(from, GROUND, to - from, 5, theme.road); dot(from, GROUND, to - from, 1, theme.kerb);
      for (let x = Math.floor(from / 12) * 12; x < to; x += 12) {
        if (x >= a && x + 6 <= b) dot(x, GROUND + 1, 1, 4, theme.soil);
        for (let r = 0; r < 4; r++) { const bx = x + (r % 2) * 6; if (bx >= a && bx + 10 <= b) dot(bx, GROUND + 7 + r * 5, 10, 3, theme.brick); }
      }
      if (a > 0) dot(a, GROUND, 2, 60, theme.kerb);
      if (b < LENGTH) dot(b - 2, GROUND, 2, 60, theme.kerb);
    }
    for (const [a, b, y] of DECKS) {
      if (b < camX || a > camX + VW) continue;
      dot(a, y, b - a, 2, theme.deck); dot(a, y + 2, b - a, 3, theme.deckDark); dot(a, y + 3, b - a, 1, '#8a3fc4');
      for (let x = a + 8; x < b - 6; x += 22) { dot(x, y + 5, 3, 3, theme.deckDark); dot(x + 1, y + 8, 1, 2, theme.deckDark); }
    }
  }

  function drawHero() {
    if (hero.inv && playing && ready && tick % 8 < 4) return;
    const flip = hero.face < 0, m = muzzle(), [dx, dy] = hero.aim;
    if (hero.down) {
      ctx.save(); ctx.translate(Math.round(hero.x - camX), Math.round(hero.y - camY - 3)); ctx.scale(-hero.face, 1); ctx.drawImage(ART.prone.right, -10, -3); ctx.restore();
      return;
    }
    if (hero.prone) show(ART.prone, hero.x, hero.y, flip);
    else if (!hero.ground) {
      ctx.save(); ctx.translate(Math.round(hero.x - camX), Math.round(hero.y - 9 - camY)); ctx.scale(hero.face, 1); ctx.rotate((Math.floor(tick / 5) % 4) * Math.PI / 2); ctx.drawImage(ART.spin.right, -6, -6); ctx.restore();
    } else {
      const legs = hero.vx ? ART.run[Math.floor(tick / 6) % 4] : ART.stand, bob = hero.vx && Math.floor(tick / 6) % 2 ? 1 : 0;
      show(legs, hero.x, hero.y, flip); show(ART.top, hero.x, hero.y - 8 + bob, flip);
    }
    if (hero.ground || tick % 10 < 6 || hero.cool > 6) {
      const n = dx && dy ? 7 : 10;
      for (let i = 0; i <= n; i++) dot(m.sx + dx * i - 1, m.sy + dy * i - 1, 2, 2, i < 2 ? '#d9c9bd' : i < 4 ? '#d9986a' : i === n ? '#ffb52e' : '#c7d0e4');
    }
    if (hero.cool > { N: 8, R: 4, S: 11, P: 10 }[hero.weapon]) { dot(m.x - 2, m.y - 1, 4, 2, '#fff6e6'); dot(m.x - 1, m.y - 2, 2, 4, '#ffd84a'); }
    if (hero.shield && (hero.shield > 120 || tick % 8 < 4)) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + tick / 12; dot(hero.x + Math.cos(a) * 14, hero.y - 11 + Math.sin(a) * 14, 1, 1, i % 2 ? '#ffd84a' : '#fff6e6'); }
  }

  function drawBadge(x, y, kind) {
    if (kind === 'C') {   // a tumbler of filter coffee
      dot(x - 3, y - 8, 7, 8, '#c7d0e4'); dot(x - 3, y - 8, 7, 2, '#7a4a2c'); dot(x - 4, y - 8, 1, 1, '#c7d0e4'); dot(x + 4, y - 8, 1, 1, '#c7d0e4'); dot(x + 2, y - 6, 1, 5, '#7f8bab');
      dot(x - 1 + (tick >> 4) % 2, y - 11, 1, 2, '#ffffff'); return;
    }
    dot(x - 5, y - 9, 11, 9, '#ff4f5e'); dot(x - 4, y - 10, 9, 11, '#ff4f5e'); dot(x - 4, y - 9, 9, 1, '#ffb9c0');
    GLYPHS[kind].forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') dot(x - 1 + i, y - 7 + j, 1, 1, '#ffffff'); }));
  }

  function drawBoss() {
    const x = LENGTH - 48;
    if (x > camX + VW) return;
    const flash = boss.hurt && tick % 4 < 2, body = '#d8cba9', shade = '#a8987a', dark = '#4c4254', wreck = over === 'won';
    dot(x, 14, 48, 78, wreck ? '#6b6070' : body); dot(x, 14, 2, 78, '#f3e9cf'); dot(x + 44, 14, 4, 78, shade); dot(x - 2, 12, 50, 4, shade); dot(x - 3, 88, 51, 4, dark);
    for (const y of [30, 76]) {   // tape reels double as guns
      disc(ctx, x + 14 - camX, y - camY, 8, dark); disc(ctx, x + 34 - camX, y - camY, 8, dark);
      for (const cx of [14, 34]) for (let i = 0; i < 3; i++) { const a = tick / 14 * (cx > 20 ? -1 : 1) + i * 2.09; dot(x + cx + Math.cos(a) * 5 - 1, y + Math.sin(a) * 5 - 1, 3, 3, wreck ? dark : '#c7d0e4'); }
      dot(x - 4, y - 2, 8, 4, dark);
    }
    dot(x + 3, 42, 42, 24, dark); dot(x + 5, 44, 38, 20, wreck ? '#15101f' : flash ? '#ffffff' : boss.hp < boss.max / 2 ? '#7a1230' : '#0f3b2c');
    if (!wreck) {   // an old terminal with an angry face
      const ink = boss.hp < boss.max / 2 ? '#ff8c97' : '#9be84f', open = tick % 60 < 30 ? 2 : 3;
      dot(x + 12, 49, 6, 3, ink); dot(x + 30, 49, 6, 3, ink); dot(x + 11, 47, 3, 2, ink); dot(x + 34, 47, 3, 2, ink); dot(x + 16, 57, 16, open, ink);
      for (let y = 45; y < 64; y += 3) dot(x + 5, y, 38, 1, 'rgba(0,0,0,.18)');
    }
    for (let i = 0; i < 6; i++) dot(x + 7 + i * 6, 18, 3, 2, !wreck && rand(i, tick >> 3) > .5 ? '#ff4f5e' : dark);
    if (bossOn && !over) { const w = Math.min(110, VW - 90); box(ctx, (VW - w) / 2 - 1, 23, w + 2, 5, '#15101f'); box(ctx, (VW - w) / 2, 24, w * Math.max(0, boss.hp) / boss.max, 3, '#ff4f5e'); }
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    drawBackdrop();
    if (shake) ctx.translate((tick % 2 ? 1 : -1), 0);
    drawLevel(); drawBoss();
    for (const b of bugs) {
      if (b.hurt && tick % 4 < 2) { dot(b.x - 6, b.y - 11, 12, 10, '#ffffff'); continue; }
      const f = (tick >> 3) % 2;
      if (b.type === 'server') {
        const a = Math.atan2(hero.y - 10 - (b.y - 6), hero.x - b.x);
        for (let i = 6; i < 12; i++) dot(b.x + Math.cos(a) * i - 1, b.y - 7 + Math.sin(a) * i - 1, 3, 3, '#7f8bab');
        show(ART.server, b.x, b.y, false);
        for (let i = 0; i < 4; i++) dot(b.x - 3 + i * 2, b.y - 8, 1, 1, rand(i, tick >> 4) > .5 ? '#ff4f5e' : '#9be84f');
      } else show(b.type === 'crawler' || b.type === 'flyer' ? ART[b.type][f] : ART[b.type], b.x, b.y, false);
      if (b.type === 'sniper') { const near = hero.y < b.y - 14; dot(b.x - 9, b.y - (near ? 11 : 8), 6, 2, '#c7d0e4'); }
    }
    for (const i of items) if (i.life > 120 || tick % 8 < 4) drawBadge(i.x, i.y, i.kind);
    drawHero();
    for (const s of shots) if (s.kind === 'P') { for (let i = 0; i < 5; i++) dot(s.x - s.vx * i * .5, s.y - s.vy * i * .5, 2, 2, i ? '#8fd0ff' : '#ffffff'); } else { dot(s.x - 1, s.y - 1, 3, 3, '#ffb52e'); dot(s.x, s.y, 1, 1, '#ffffff'); }
    for (const s of stings) { dot(s.x - 2, s.y - 1, 5, 3, '#ff4f5e'); dot(s.x - 1, s.y - 2, 3, 5, '#ff4f5e'); dot(s.x - 1, s.y - 1, 3, 3, tick % 10 < 5 ? '#ffffff' : '#ffd84a'); }
    for (const b of bits) dot(b.x, b.y, b.size, b.size, b.colour);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (mist < 1) ctx.drawImage(mistArt, 0, Math.round(mist * VH * .4));
  }

  /* ---------- Page controls ---------- */
  const make = (tag, className, text) => { const e = document.createElement(tag); e.className = className; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  canvas.className = 'game-canvas'; canvas.setAttribute('aria-hidden', 'true'); banner.appendChild(canvas);
  const play = make('button', 'game-button game-play', 'Play');
  play.setAttribute('aria-label', 'Play Hotfix, a small game');
  const bar = make('div', 'game-bar'), stats = make('span', 'game-stats'), mute = make('button', 'game-button', 'Sound off'), quit = make('button', 'game-button', 'Close');
  bar.append(stats, mute, quit);
  const card = make('div', 'game-card'), cardTitle = make('strong', 'game-card-title'), cardText = make('span', 'game-card-text'), again = make('button', 'game-button game-again', 'Play again');
  card.setAttribute('role', 'status'); card.append(cardTitle, cardText, again); card.hidden = true;
  const pad = make('div', 'game-pad');
  const stick = make('div', 'game-stick'), jumpButton = make('button', 'game-touch', 'Jump'), fireButton = make('button', 'game-touch game-touch-fire', 'Shoot');
  stick.append(make('i', 'game-stick-knob')); pad.append(stick, jumpButton, fireButton);
  wrapper.append(play, bar, card, pad);

  function hud() {
    if (!playing) return;
    const gun = { N: 'Blaster', S: 'Spread', R: 'Rapid', P: 'Pierce' }[hero.weapon];
    stats.textContent = `Lives ${Math.max(0, hero.lives)}   Score ${score}`;
    stats.append(make('span', 'game-weapon', '   ' + gun));
  }
  function message(title, text, button) { cardTitle.textContent = title; cardText.textContent = text; again.hidden = !button; again.textContent = button || ''; card.hidden = false; }
  function finish(result) {
    over = result;
    const record = score > best;
    if (record) { best = score; try { localStorage.setItem('hotfix-best', String(best)); } catch (e) { /* private mode */ } }
    message(result === 'won' ? 'Production is stable.' : 'Production is down.', `Score ${score}. ${record ? 'New best.' : `Best ${best}.`}`, 'Play again');
    again.focus({ preventScroll: true });
    hud();
  }
  const start = () => { if (playing && !ready) { ready = true; card.hidden = true; } };
  function begin() {
    playing = true; reset(); Object.keys(keys).forEach(k => { keys[k] = false; });
    touch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && window.innerWidth < 800;
    wrapper.classList.add('is-playing'); wrapper.classList.toggle('has-touch', touch);
    size(); hud();
    ready = false;
    message('Hotfix', touch ? 'Clear the bugs, then take down the mainframe. Drag the circle to start.' : 'Clear the bugs, then take down the mainframe. Arrows move and aim, X jumps, Z shoots. Press any of them to start.');
    if (document.activeElement) document.activeElement.blur();
    update();
  }
  function end() {
    playing = false; ready = true; card.hidden = true;
    wrapper.classList.remove('is-playing', 'has-touch'); reset(); size(); play.focus({ preventScroll: true }); update();
  }
  function pause(on) {
    if (!playing || !ready || over || paused === on) return;
    paused = on; Object.keys(keys).forEach(k => { keys[k] = false; });
    if (on) message('Paused', touch ? 'Tap Resume to carry on.' : 'Press P to carry on.', 'Resume'); else card.hidden = true;
  }
  play.addEventListener('click', begin);
  quit.addEventListener('click', end);
  again.addEventListener('click', () => paused ? pause(false) : begin());
  const toggleSound = () => { soundOn = !soundOn; mute.textContent = soundOn ? 'Sound on' : 'Sound off'; mute.setAttribute('aria-pressed', soundOn); };
  mute.addEventListener('click', () => { toggleSound(); mute.blur(); });

  const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyX: 'jump', KeyK: 'jump', Space: 'jump', KeyZ: 'fire', KeyJ: 'fire' };
  const CODE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
  window.addEventListener('keydown', e => {
    if (!playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); return end(); }
    if (over || (e.target.closest && e.target.closest('.game-button'))) return;
    if (!e.repeat) {
      konami = e.code === CODE[konami] ? konami + 1 : e.code === CODE[0] ? 1 : 0;
      if (konami === CODE.length) { konami = 0; hero.lives = 30; sound('get'); hud(); }
      if (e.code === 'KeyP') return pause(!paused);
      if (e.code === 'KeyM') return toggleSound();
    }
    if (MAP[e.code]) { e.preventDefault(); start(); keys[MAP[e.code]] = true; }
  });
  window.addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
  window.addEventListener('blur', () => pause(true));

  const steer = e => {
    const r = stick.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, far = Math.hypot(x, y) > 10, a = Math.atan2(y, x), pull = Math.min(1, 26 / Math.max(1, Math.hypot(x, y)));
    keys.right = far && Math.abs(a) < 1.18; keys.left = far && Math.abs(a) > 1.96; keys.down = far && a > .39 && a < 2.75; keys.up = far && a < -.39 && a > -2.75;
    stick.style.setProperty('--x', x * pull + 'px'); stick.style.setProperty('--y', y * pull + 'px');
  };
  const letGo = () => { keys.left = keys.right = keys.up = keys.down = false; stick.style.setProperty('--x', '0px'); stick.style.setProperty('--y', '0px'); };
  stick.addEventListener('pointerdown', e => { stick.setPointerCapture(e.pointerId); start(); steer(e); });
  stick.addEventListener('pointermove', e => { if (stick.hasPointerCapture(e.pointerId)) steer(e); });
  for (const name of ['pointerup', 'pointercancel']) stick.addEventListener(name, letGo);
  for (const [button, key] of [[jumpButton, 'jump'], [fireButton, 'fire']]) {
    button.addEventListener('pointerdown', e => { e.preventDefault(); button.setPointerCapture(e.pointerId); start(); keys[key] = true; });
    for (const name of ['pointerup', 'pointercancel']) button.addEventListener(name, () => { keys[key] = false; });
    button.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------- Loop ---------- */
  function size() {
    const width = wrapper.clientWidth;
    if (!width) return;
    if (playing) wrapper.style.setProperty('--game-height', Math.round(WORLD_H * width / (width < 600 ? 200 : 250)) + 'px');
    const height = banner.clientHeight, w = playing ? (width < 600 ? 200 : 250) : Math.ceil(width / 2), h = playing ? WORLD_H : Math.ceil(height / 2);
    if (w !== VW || h !== VH) { VW = w; VH = h; canvas.width = VW; canvas.height = VH; }
    camY = playing ? 0 : Math.round(GROUND - VH * .7); mist = playing ? 1 : 0;
    paintScenery(); draw();
  }
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, debt = 0, visible = true;
  const frame = now => {
    raf = requestAnimationFrame(frame);
    debt = Math.min(debt + now - last, 70); last = now;
    if (debt < 16) return;
    while (debt >= 16) { debt -= 1000 / 60; if (ready && !paused && !(over && !bits.length)) step(); if (over) { bits.forEach(b => { b.life--; }); } }
    draw();
  };
  const update = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden && (playing || !still.matches)) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  reset(); size();
  for (let i = 0; i < 260; i++) step();   // start the demo mid-run so the first frame has something in it
  draw(); update();
  new MutationObserver(() => { paintScenery(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  let lastWidth = wrapper.clientWidth;
  window.addEventListener('resize', () => { if (wrapper.clientWidth !== lastWidth) { lastWidth = wrapper.clientWidth; size(); } });
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (!visible) pause(true); update(); }).observe(wrapper);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); update(); });
  still.addEventListener('change', update);
})();
