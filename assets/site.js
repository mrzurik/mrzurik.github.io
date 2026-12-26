const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Hero: the ball breaks a crown made of the game's own bricks */
(() => {
  const c = document.getElementById('field'), g = c.getContext('2d');
  const W = 720, H = 1240, COLS = 9, BW = 68, BH = 30, GAP = 6;
  const X0 = (W - COLS * BW - (COLS - 1) * GAP) / 2, Y0 = 150;
  const MAP = ['y...y...y', 'o...y...o', 'oy.yoy.yo', 'oyyyoyyyo', 'yoyo*oyoy', 'ooooooooo', 'pcgrbrgcp', 'yyyyyyyyy'];
  const NAME = { y: 'brick-yellow', o: 'brick-orange', p: 'brick-purple', c: 'brick-cyan', g: 'brick-green', r: 'brick-red', b: 'brick-blue', '*': 'brick-explosive' };
  const TINT = { y: '#ffd84a', o: '#ff9a3c', p: '#b06bff', c: '#4fe3ff', g: '#5cf08a', r: '#ff5d6c', b: '#5b86ff', '*': '#ff7a2c' };
  const img = {};
  const load = n => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = 'assets/' + n + '.webp'; img[n] = i; });
  let bricks, ball, pad, bits, trail, wait, age, last = 0, seen = true;

  function reset() {
    bricks = [];
    MAP.forEach((row, r) => [...row].forEach((k, q) => k !== '.' && bricks.push({ k, x: X0 + q * (BW + GAP), y: Y0 + r * (BH + GAP + 4) })));
    pad = { x: W / 2, w: 190, y: H - 130, aim: 0 };
    ball = { x: W / 2 + 40, y: H - 260, vx: 300, vy: -640 };
    bits = []; trail = []; wait = 0; age = 0;
  }
  function pop(b) {
    bricks.splice(bricks.indexOf(b), 1);
    for (let i = 0; i < 9; i++) bits.push({ x: b.x + BW / 2, y: b.y + BH / 2, vx: (Math.random() - .5) * 460, vy: (Math.random() - .7) * 420, t: .6, c: TINT[b.k] });
    if (b.k === '*') bricks.filter(o => Math.hypot(o.x - b.x, (o.y - b.y) * 1.6) < 130).forEach(o => bricks.includes(o) && pop(o));
  }
  function step(d) {
    age += d;
    for (const p of bits) { p.t -= d; p.x += p.vx * d; p.y += p.vy * d; p.vy += 900 * d; }
    bits = bits.filter(p => p.t > 0);
    if (!bricks.length || age > 70) { wait += d; if (wait > 1.2) reset(); return; }
    ball.x += ball.vx * d; ball.y += ball.vy * d;
    if (ball.x < 34) { ball.x = 34; ball.vx = Math.abs(ball.vx); }
    if (ball.x > W - 34) { ball.x = W - 34; ball.vx = -Math.abs(ball.vx); }
    if (ball.y < 34) { ball.y = 34; ball.vy = Math.abs(ball.vy); }
    const want = Math.max(120, Math.min(W - 120, ball.x - pad.aim));
    pad.x += (want - pad.x) * Math.min(1, d * (ball.vy > 0 ? 12 : 3));
    if (ball.vy > 0 && ball.y > pad.y - 24) {
      /* steer towards a random remaining brick */
      const t = bricks[Math.random() * bricks.length | 0];
      const a = Math.max(-1.05, Math.min(1.05, Math.atan2(t.x + BW / 2 - ball.x, ball.y - t.y)));
      ball.vx = Math.sin(a) * 760; ball.vy = -Math.cos(a) * 760; ball.y = pad.y - 24;
      pad.x = Math.max(ball.x - 80, Math.min(ball.x + 80, pad.x));
      pad.aim = (Math.random() - .5) * 110;
    }
    const R = 15;
    const b = bricks.find(b => ball.x + R > b.x && ball.x - R < b.x + BW && ball.y + R > b.y && ball.y - R < b.y + BH);
    if (b) {
      const dx = Math.min(ball.x + R - b.x, b.x + BW - ball.x + R), dy = Math.min(ball.y + R - b.y, b.y + BH - ball.y + R);
      if (dx < dy) ball.vx = Math.abs(ball.vx) * (ball.x < b.x + BW / 2 ? -1 : 1);
      else ball.vy = Math.abs(ball.vy) * (ball.y < b.y + BH / 2 ? -1 : 1);
      pop(b);
    }
    trail.push({ x: ball.x, y: ball.y }); if (trail.length > 14) trail.shift();
  }
  function halo(x, y, r, col) {
    const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, col); f.addColorStop(1, 'transparent');
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function draw() {
    g.fillStyle = '#050813'; g.fillRect(0, 0, W, H);
    const f = img.field; if (f.naturalWidth) g.drawImage(f, 0, (H - f.naturalHeight * W / f.naturalWidth) / 2, W, f.naturalHeight * W / f.naturalWidth);
    for (const b of bricks) g.drawImage(img[NAME[b.k]], b.x, b.y, BW, BH);
    trail.forEach((p, i) => { g.globalAlpha = i / 40; g.fillStyle = '#7fe6ff'; g.beginPath(); g.arc(p.x, p.y, 3 + i * .8, 0, 7); g.fill(); }); g.globalAlpha = 1;
    halo(ball.x, ball.y, 64, '#4fe3ff88'); g.drawImage(img['ball-normal'], ball.x - 17, ball.y - 17, 34, 34);
    g.save(); g.translate(pad.x, pad.y); g.scale(1, .35); halo(0, 20, 150, '#4fe3ff66'); g.restore();
    const p = img.paddle, ph = pad.w * p.naturalHeight / p.naturalWidth; g.drawImage(p, pad.x - pad.w / 2, pad.y - 8, pad.w, ph || 30);
    for (const q of bits) { g.globalAlpha = Math.min(1, q.t * 2.5); g.fillStyle = q.c; g.fillRect(q.x - 5, q.y - 5, 10, 10); } g.globalAlpha = 1;
  }
  function loop(t) {
    const d = Math.min(.033, (t - last) / 1000 || 0); last = t;
    if (seen) { step(d / 2); step(d / 2); draw(); }
    requestAnimationFrame(loop);
  }
  reset();
  Promise.all(['field', 'ball-normal', 'paddle', ...Object.values(NAME)].map(load)).then(() => {
    draw();
    if (still) return;
    new IntersectionObserver(e => seen = e[0].isIntersecting).observe(c);
    requestAnimationFrame(loop);
  });
})();

/* Races: eight small fields cleared at different speeds */
(() => {
  const box = document.getElementById('lanes');
  const names = ['You', 'Nova', 'Rex', 'Kira', 'Bolt', 'Echo', 'Vex', 'Juno'];
  const cols = ['#ff5d6c', '#ff9a3c', '#ffd84a', '#5cf08a', '#4fe3ff', '#b06bff'];
  const lanes = names.map((n, i) => {
    const el = document.createElement('div'); el.className = 'lane' + (i ? '' : ' you');
    el.innerHTML = '<div class="cells">' + cols.map(c => `<i style="background:${c}"></i>`.repeat(4)).join('') + '</div><b></b>';
    box.append(el);
    return { el, label: el.querySelector('b'), cells: [...el.querySelectorAll('i')], n };
  });
  let run = false, over = 0;
  function start() {
    over = 0;
    lanes.forEach(l => { l.left = [...l.cells]; l.cells.forEach(c => c.classList.remove('off')); l.el.classList.remove('win'); l.label.textContent = l.n; l.speed = .3 + Math.random() * .3; });
  }
  function hit(l) {
    /* bricks nearest the paddle go first, with a little luck */
    const k = Math.max(0, l.left.length - 1 - (Math.random() * 6 | 0));
    l.left.splice(k, 1)[0].classList.add('off');
  }
  start();
  if (still) { lanes.forEach((l, i) => { for (let k = 0; k < 6 + i * 5 % 13; k++) hit(l); }); return; }
  new IntersectionObserver(e => run = e[0].isIntersecting).observe(box);
  setInterval(() => {
    if (!run) return;
    if (over) { if (++over > 22) start(); return; }
    for (const l of lanes) {
      if (Math.random() < l.speed) hit(l);
      if (!l.left.length) { l.el.classList.add('win'); l.label.textContent = l.n === 'You' ? 'You win' : l.n + ' wins'; over = 1; break; }
    }
  }, 170);
})();
