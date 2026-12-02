/* ============================================================
   三国 · 领域 — Canvas 粒子特效
   ============================================================ */

const Effects = (() => {
  let cvs = null;
  let ctx = null;
  let W = 0;
  let H = 0;
  let dpr = 1;
  let parts = [];
  let rings = [];
  let arcs = [];
  let lastTs = 0;

  const ELEM = {
    wind: ['#bff0e4', '#7fd4c0', '#eafff8'],
    water: ['#5aa4e6', '#9fd6ff', '#2f6fae'],
    fire: ['#ffb066', '#ff6a35', '#ffd98a'],
    silver: ['#eaf1f8', '#b9c9d8', '#ffffff'],
    gold: ['#ffd98a', '#e6bd62', '#fff3c8'],
  };

  function init() {
    cvs = document.getElementById('fxCanvas');
    if (!cvs) return;
    ctx = cvs.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(loop);
  }

  function resize() {
    if (!cvs) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    cvs.width = Math.floor(W * dpr);
    cvs.height = Math.floor(H * dpr);
    cvs.style.width = W + 'px';
    cvs.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pos(side) {
    const sel = side === 'player' ? '.fighter-player' : '.fighter-enemy';
    const el = document.querySelector(sel);
    if (!el) return { x: W / 2, y: H / 2 };
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.42 };
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function addParticle(p) {
    if (parts.length > 1000) parts.shift();
    parts.push(p);
  }

  function burst(x, y, colors, count, opts = {}) {
    const {
      speed = 5,
      size = 3,
      life = 0.7,
      gravity = 0,
      type = 'spark',
      spread = Math.PI * 2,
      angle = 0,
    } = opts;
    for (let i = 0; i < count; i++) {
      const a = angle + rand(-spread / 2, spread / 2);
      const sp = rand(speed * 0.35, speed);
      addParticle({
        x,
        y: y + rand(-8, 8),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(life * 0.6, life),
        maxLife: life,
        size: rand(size * 0.5, size * 1.4),
        color: colors[Math.floor(Math.random() * colors.length)],
        gravity,
        type,
        rot: rand(0, Math.PI * 2),
        vr: rand(-6, 6),
      });
    }
  }

  function ring(x, y, color, opts = {}) {
    rings.push({
      x,
      y,
      r: opts.r0 || 6,
      maxR: opts.maxR || 180,
      life: opts.life || 0.7,
      maxLife: opts.life || 0.7,
      width: opts.width || 3,
      color,
    });
  }

  function slashArc(x, y, color, dir) {
    arcs.push({
      x,
      y,
      r: 90,
      maxR: 190,
      start: dir > 0 ? -1.2 : 2.0,
      end: dir > 0 ? 0.6 : 1.2,
      life: 0.32,
      maxLife: 0.32,
      color,
      width: 7,
    });
  }

  /* ---------------- 对外接口 ---------------- */

  function hit(side, element, strong) {
    const p = pos(side);
    const colors = ELEM[element] || ELEM.gold;
    const dir = side === 'player' ? 1 : -1;
    burst(p.x, p.y, colors, strong ? 46 : 26, {
      speed: strong ? 11 : 8,
      size: 4,
      life: 0.75,
      gravity: 0.06,
      type: 'spark',
    });
    burst(p.x, p.y, colors, 8, { speed: 12, size: 2, life: 0.4, type: 'streak' });
    ring(p.x, p.y, colors[0], { maxR: strong ? 210 : 150, life: 0.55, width: strong ? 6 : 4 });
    slashArc(p.x, p.y, colors[2], dir);
    if (strong) {
      ring(p.x, p.y, '#ffffff', { maxR: 260, life: 0.35, width: 2 });
    }
  }

  function heal(side) {
    const p = pos(side);
    for (let i = 0; i < 22; i++) {
      addParticle({
        x: p.x + rand(-45, 45),
        y: p.y + rand(-20, 60),
        vx: rand(-0.5, 0.5),
        vy: rand(-2.6, -1.2),
        life: rand(0.8, 1.5),
        maxLife: 1.5,
        size: rand(2, 5),
        color: Math.random() < 0.5 ? '#8fe6bd' : '#d8f7e8',
        gravity: -0.01,
        type: 'spark',
        rot: 0,
        vr: 0,
      });
    }
    ring(p.x, p.y, '#8fe6bd', { maxR: 120, life: 0.8, width: 2 });
  }

  function block(side) {
    const p = pos(side);
    burst(p.x, p.y, ['#bfe4f2', '#e8f7ff', '#8fc9dd'], 20, { speed: 6, size: 3, life: 0.5 });
    ring(p.x, p.y, '#a9d7ea', { maxR: 140, life: 0.5, width: 3 });
  }

  function burn(side) {
    const p = pos(side);
    for (let i = 0; i < 26; i++) {
      addParticle({
        x: p.x + rand(-55, 55),
        y: p.y + rand(0, 90),
        vx: rand(-0.6, 0.6),
        vy: rand(-3.4, -1.4),
        life: rand(0.7, 1.4),
        maxLife: 1.4,
        size: rand(2, 6),
        color: Math.random() < 0.5 ? '#ff8a4a' : '#ffcf7a',
        gravity: -0.03,
        type: 'spark',
        rot: 0,
        vr: 0,
      });
    }
    ring(p.x, p.y, '#ff8a4a', { maxR: 150, life: 0.6, width: 2 });
  }

  function domainOpen(side, color) {
    const p = pos(side);
    ring(p.x, p.y, color, { maxR: 520, life: 1.3, width: 6 });
    ring(p.x, p.y, '#ffffff', { maxR: 380, life: 0.8, width: 2 });
    for (let i = 0; i < 34; i++) {
      const a = rand(0, Math.PI * 2);
      const d = rand(40, 200);
      addParticle({
        x: p.x + Math.cos(a) * d * 0.35,
        y: p.y + Math.sin(a) * d * 0.35,
        vx: Math.cos(a) * rand(2, 5),
        vy: Math.sin(a) * rand(2, 5) - 0.4,
        life: rand(0.9, 1.8),
        maxLife: 1.8,
        size: rand(8, 26),
        color,
        gravity: -0.01,
        type: 'ink',
        rot: rand(0, 6),
        vr: rand(-1, 1),
      });
    }
    burst(p.x, p.y, [color, '#ffffff', color], 30, { speed: 9, size: 3, life: 1, gravity: 0.01 });
  }

  function domainSettle(side, color) {
    const p = pos(side);
    ring(p.x, p.y, color, { maxR: 300, life: 0.9, width: 4 });
    burst(p.x, p.y, [color, '#ffffff'], 18, { speed: 5, size: 2.5, life: 0.9, gravity: -0.01 });
  }

  function domainFade(side) {
    const p = pos(side);
    burst(p.x, p.y, ['#9b968a', '#d8d2c4', '#5c5a52'], 24, { speed: 3, size: 3, life: 1.2, gravity: -0.02 });
  }

  function clash() {
    const cx = W / 2;
    const cy = H / 2;
    ring(cx, cy, '#f2ddab', { maxR: 800, life: 1.4, width: 10 });
    ring(cx, cy, '#ffffff', { maxR: 600, life: 0.9, width: 4 });
    burst(cx, cy, ['#f2ddab', '#ffffff', '#d9b26a'], 90, {
      speed: 22,
      size: 5,
      life: 1.1,
      gravity: 0.12,
      type: 'shard',
    });
    for (let i = 0; i < 40; i++) {
      const a = rand(0, Math.PI * 2);
      addParticle({
        x: cx,
        y: cy,
        vx: Math.cos(a) * rand(3, 14),
        vy: Math.sin(a) * rand(3, 14),
        life: rand(0.8, 1.6),
        maxLife: 1.6,
        size: rand(10, 30),
        color: Math.random() < 0.5 ? '#d9b26a' : '#7a6132',
        gravity: 0.04,
        type: 'ink',
        rot: rand(0, 6),
        vr: rand(-2, 2),
      });
    }
  }

  function clear() {
    parts = [];
    rings = [];
    arcs = [];
    if (ctx) ctx.clearRect(0, 0, W, H);
  }

  /* ---------------- 渲染 ---------------- */

  function step(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        parts.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt * 60;
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.rot += p.vr * dt;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      rings[i].life -= dt;
      if (rings[i].life <= 0) rings.splice(i, 1);
    }
    for (let i = arcs.length - 1; i >= 0; i--) {
      arcs[i].life -= dt;
      if (arcs[i].life <= 0) arcs.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const r of rings) {
      const t = 1 - r.life / r.maxLife;
      const radius = r.r + (r.maxR - r.r) * t;
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(0, radius), 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, (r.life / r.maxLife) * 0.85);
      ctx.lineWidth = Math.max(0.5, r.width * (1 - t * 0.6));
      ctx.stroke();
    }

    for (const a of arcs) {
      const t = 1 - a.life / a.maxLife;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r + (a.maxR - a.r) * t, a.start, a.end);
      ctx.strokeStyle = a.color;
      ctx.globalAlpha = Math.max(0, (a.life / a.maxLife) * 0.9);
      ctx.lineWidth = a.width * (1 - t * 0.7);
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    for (const p of parts) {
      const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.type === 'streak') {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.6, p.y - p.vy * 2.6);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.7;
        ctx.stroke();
      } else if (p.type === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.35);
        ctx.restore();
      } else if (p.type === 'ink') {
        ctx.globalAlpha = alpha * 0.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function loop(ts) {
    requestAnimationFrame(loop);
    if (!ctx) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    step(dt);
    draw();
  }

  return { init, hit, heal, block, burn, domainOpen, domainSettle, domainFade, clash, clear, resize };
})();
