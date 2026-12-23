// Effects: breaking 404 page, snow with pile, silk cloth.
(() => {
"use strict";
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

function fit(cv, w, h) {
  const d = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const c = cv.getContext("2d");
  c.setTransform(d, 0, 0, d, 0, 0);
  return c;
}

/* ---------- 404 gate ---------- */
function gate(cv, done) {
  let w, h, ctx, broken = false;
  const page = document.createElement("canvas");
  const paint = () => {
    w = innerWidth; h = innerHeight;
    const p = fit(page, w, h);
    p.fillStyle = "#fff"; p.fillRect(0, 0, w, h);
    p.fillStyle = "#000"; p.textAlign = "center";
    const line = (t, size, y) => {
      p.font = size + "px serif";
      const s = Math.min(size, size * (w - 32) / p.measureText(t).width);
      p.font = s + "px serif"; p.fillText(t, w / 2, y);
    };
    line("Page not found", 32, h / 2 - 12);
    line("I think this dev is stupid", 18, h / 2 + 24);
    ctx = fit(cv, w, h);
    ctx.drawImage(page, 0, 0, w, h);
  };
  paint();
  const onResize = () => { if (!broken) paint(); };
  addEventListener("resize", onResize);

  function smash(x, y) {
    if (broken) return;
    broken = true;
    removeEventListener("resize", onResize);
    const finish = () => { cv.remove(); done(); };
    if (calm) return finish();

    // spider-web mesh centred on the tap
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 40;
    const radii = [0, 34]; while (radii[radii.length - 1] < far) radii.push(radii[radii.length - 1] * 1.75);
    const n = 13, angles = Array.from({ length: n }, (_, i) => (i + rnd(-.3, .3)) / n * TAU);
    const pts = radii.map((r, k) => angles.map(a => {
      const j = k && k < radii.length - 1 ? rnd(.82, 1.18) : 1;
      return [x + Math.cos(a) * r * j, y + Math.sin(a) * r * j];
    }));
    const shards = [];
    for (let k = 0; k < radii.length - 1; k++) for (let i = 0; i < n; i++) {
      const m = (i + 1) % n;
      const poly = k ? [pts[k][i], pts[k + 1][i], pts[k + 1][m], pts[k][m]] : [pts[0][0], pts[1][i], pts[1][m]];
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
      const x0 = clamp(Math.min(...xs), 0, w), x1 = clamp(Math.max(...xs), 0, w);
      const y0 = clamp(Math.min(...ys), 0, h), y1 = clamp(Math.max(...ys), 0, h);
      if (x1 - x0 < 1 || y1 - y0 < 1) continue;
      const cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
      shards.push({ poly, x0, y0, bw: x1 - x0, bh: y1 - y0, cx, cy,
        delay: k ? .45 + k * .17 + rnd(0, .2) : rnd(0, .08), spin: rnd(-2.5, 2.5), vx: (cx - x) * rnd(.2, .6) });
    }
    const t0 = performance.now(), d = page.width / w;
    (function frame(now) {
      const t = Math.max(0, (now - t0) / 1000);
      ctx.clearRect(0, 0, w, h);
      let alive = 0;
      for (const s of shards) {
        const f = Math.max(0, t - s.delay), dy = 1500 * f * f;
        if (s.cy + dy > h + 300) continue;
        alive++;
        ctx.save();
        ctx.translate(s.cx + s.vx * f, s.cy + dy);
        ctx.rotate(s.spin * f);
        const k = Math.max(.4, 1 - f * .45);
        ctx.scale(k, k);
        ctx.translate(-s.cx, -s.cy);
        ctx.beginPath();
        s.poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
        ctx.closePath();
        ctx.save(); ctx.clip();
        ctx.drawImage(page, s.x0 * d, s.y0 * d, s.bw * d, s.bh * d, s.x0, s.y0, s.bw, s.bh);
        ctx.restore();
        ctx.strokeStyle = f ? "#8a93a8" : "rgba(20,25,40,.45)"; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      if (alive) requestAnimationFrame(frame); else finish();
    })(t0);
  }
  cv.addEventListener("pointerdown", e => smash(e.clientX, e.clientY));
  cv.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") smash(w / 2, h / 2); });
  cv.focus();
}

/* ---------- snow ---------- */
function snow(cv, panel, grab, liquid) {
  let w, h, ctx, flakes = [], pile = [], loose = [], last = 0, sky = -1;
  const BIN = 6, R = 28, MAX = 24;
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 32;
  const s = sprite.getContext("2d"), g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, "#fff"); g.addColorStop(.4, "rgba(230,242,255,.85)"); g.addColorStop(1, "rgba(200,225,255,0)");
  s.fillStyle = g; s.fillRect(0, 0, 32, 32);

  const flake = top => {
    const z = Math.random();
    return { x: rnd(0, w), y: top ? -10 : rnd(0, h), z, r: 1.5 + z * z * 5, p: rnd(0, TAU) };
  };
  const resize = () => {
    w = innerWidth; h = innerHeight; ctx = fit(cv, w, h);
    flakes = Array.from({ length: Math.min(170, Math.round(w * h / 5500)) }, () => flake(false));
  };
  resize();
  addEventListener("resize", resize);

  // brush the pile: snow leaves toward the nearer side
  function brush(e) {
    const b = panel.getBoundingClientRect();
    if (!b.width) return;
    const at = Math.floor((e.clientX - b.left) / BIN), dir = e.clientX < b.left + b.width / 2 ? -1 : 1;
    for (let i = at - 4; i <= at + 4; i++) {
      if (!(pile[i] > 1)) continue;
      for (let k = 0; k < Math.min(3, pile[i] / 4); k++)
        if (loose.length < 160) loose.push({ x: i * BIN + rnd(0, BIN), dir, v: rnd(40, 150), r: rnd(2, 5), mode: 0, a: 0, y: 0, vy: 0 });
      pile[i] *= .25;
    }
  }
  grab.addEventListener("pointerdown", e => { grab.setPointerCapture(e.pointerId); brush(e); });
  grab.addEventListener("pointermove", brush);

  function roll(dt, b) {
    const W = b.width;
    loose = loose.filter(p => {
      if (p.mode === 0) {            // along the top
        p.v += 260 * dt; p.x += p.dir * p.v * dt;
        if (p.x < R || p.x > W - R) p.mode = 1;
      } else if (p.mode === 1) {     // round the corner
        p.v += 500 * dt; p.a += p.v * dt / R;
        if (p.a >= Math.PI / 2) { p.mode = 2; p.y = R; p.drop = rnd(R + 40, b.height * .7); }
      } else {                       // down the side, then free fall
        p.vy = p.mode === 2 ? Math.min(p.v, 180) : p.vy + 700 * dt;
        p.y += p.vy * dt;
        if (p.mode === 2 && p.y > p.drop) p.mode = 3;
        if (p.mode === 3) p.x += p.dir * 18 * dt;
      }
      let x = p.x, y = -p.r / 2;
      if (p.mode === 1) { x = (p.dir < 0 ? R : W - R) + p.dir * Math.sin(p.a) * (R + p.r / 2); y = R - Math.cos(p.a) * (R + p.r / 2); }
      else if (p.mode > 1) { x = p.mode === 2 ? (p.dir < 0 ? -p.r / 2 : W + p.r / 2) : p.x + p.dir * R; y = p.y; }
      ctx.drawImage(sprite, b.left + x - p.r * 1.5, b.top + y - p.r * 1.5, p.r * 3, p.r * 3);
      return b.top + y < h + 10;
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    const t = now / 1000, hour = new Date().getHours();
    const part = hour < 5 || hour >= 20 ? 0 : hour < 10 ? 1 : hour < 17 ? 2 : 3;
    if (part !== sky) {
      sky = part;
      [["--a", "--b", "--c"]].forEach(keys => keys.forEach((k, i) => liquid.style.setProperty(k, [
        ["#3b4cc0", "#0e7fa8", "#6d3fb0"], ["#b4527a", "#3b6fc4", "#c98a4b"],
        ["#2f7fd1", "#12a0a0", "#5668d8"], ["#8a3fa8", "#c2565a", "#35489c"]][part][i])));
    }
    const wind = Math.sin(t / 11) * 30 + Math.sin(t / 4.3) * 12;
    const heavy = .7 + .3 * Math.sin(t / 23);
    ctx.clearRect(0, 0, w, h);

    const b = panel.getBoundingClientRect(), on = b.width > 0;
    const bins = on ? Math.ceil(b.width / BIN) : 0;
    if (on && pile.length !== bins) pile = Array.from({ length: bins }, (_, i) => pile[i] || 0);

    const count = Math.round(flakes.length * heavy);
    for (let i = 0; i < count; i++) {
      const f = flakes[i], py = f.y;
      f.y += (18 + f.z * 70) * dt;
      f.x += (wind * (.3 + f.z) + Math.sin(t * 1.4 + f.p) * 14) * dt;
      if (on && f.z > .35 && py < b.top && f.y >= b.top && f.x > b.left && f.x < b.right) {
        const j = Math.floor((f.x - b.left) / BIN);
        if (pile[j] < MAX) pile[j] += f.r * .7;
        Object.assign(f, flake(true));
      }
      if (f.y > h + 10) Object.assign(f, flake(true));
      f.x = (f.x + w) % w;
      ctx.globalAlpha = .35 + f.z * .6;
      ctx.drawImage(sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    ctx.globalAlpha = 1;
    if (!on) { loose = []; return; }

    // steady build-up, then let steep parts settle
    for (let k = 0; k < 3; k++) { const j = Math.random() * bins | 0; if (pile[j] < MAX) pile[j] += 30 * dt * heavy; }
    for (let i = 0; i < bins - 1; i++) {
      const d = pile[i] - pile[i + 1];
      if (Math.abs(d) > 2) { const m = (d - Math.sign(d) * 2) * .25; pile[i] -= m; pile[i + 1] += m; }
    }
    ctx.beginPath();
    ctx.moveTo(b.left + 16, b.top + 3);
    for (let i = 0; i < bins; i++) {
      const x = i * BIN + BIN / 2, edge = clamp(Math.min(x, b.width - x) / R, 0, 1);
      if (x > 14 && x < b.width - 14) ctx.lineTo(b.left + x, b.top + 2 - pile[i] * edge);
    }
    ctx.lineTo(b.right - 16, b.top + 3);
    ctx.closePath();
    ctx.fillStyle = "rgba(235,244,255,.93)";
    ctx.fill();
    roll(dt, b);
  }
  requestAnimationFrame(frame);
}

/* ---------- silk cloth ---------- */
function cloth(cv, labels) {
  const COLS = 11, ROWS = 15, DROP = 40;
  const HUES = [48, 210, 130, 12, 265, 190, 330];
  let w = 0, h = 0, ctx, pts, links, sx, sy, held = null, visible = true, clock = 0, last = 0, cubes;

  function build() {
    if (!cv.clientWidth) return;
    w = cv.clientWidth; h = cv.clientHeight; ctx = fit(cv, w, h);
    sx = w / (COLS - 1); sy = h / (ROWS - 1);
    pts = []; links = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * sx, y = r * sy;
      pts.push({ x, y, px: x, py: y, hx: x, hy: y, pin: r === 0 });
      if (c) links.push([r * COLS + c - 1, r * COLS + c, sx]);
      if (r) links.push([(r - 1) * COLS + c, r * COLS + c, sy]);
    }
    // code cubes rest in a stack at the bottom
    const size = Math.min(46, w / 6), per = Math.floor(w / (size + 8));
    cubes = labels.map((text, i) => ({
      text, size, hue: HUES[i % HUES.length],
      u: (i % per + .5 + (Math.floor(i / per) % 2) * .18) * (w / (per + .2)),
      floor: h - size * .7 - Math.floor(i / per) * (size + 5),
      y: -size, vy: 0, wait: i * .22, tilt: rnd(-.2, .2)
    }));
  }

  const point = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener("pointerdown", e => {
    if (!pts) return;
    cv.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    const grip = pts.filter(p => !p.pin)
      .map(p => ({ p, d: Math.hypot(p.x - x, p.y - y) }))
      .filter(o => o.d < 46).map(o => ({ p: o.p, dx: o.p.x - x, dy: o.p.y - y }));
    held = { x, y, grip };
  });
  cv.addEventListener("pointermove", e => { if (held) [held.x, held.y] = point(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => cv.addEventListener(n, () => held = null));

  function step(dt, t) {
    for (const p of pts) {
      if (p.pin) continue;
      const vx = (p.x - p.px) * .94, vy = (p.y - p.py) * .94;
      p.px = p.x; p.py = p.y;
      const breeze = calm ? 0 : Math.sin(t * 1.6 + p.hy * .02 + p.hx * .012) * .05;
      p.x += vx + (p.hx - p.x) * .006 + breeze;
      p.y += vy + (p.hy - p.y) * .006;
    }
    for (let k = 0; k < 4; k++) {
      if (held) for (const g of held.grip) { g.p.x = held.x + g.dx; g.p.y = held.y + g.dy; }
      for (const [a, b, len] of links) {
        const p = pts[a], q = pts[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
        const f = (d - len) / d * (d > len ? .38 : .12);   // silk: stretches, folds easily
        if (!p.pin) { p.x += dx * f; p.y += dy * f; }
        if (!q.pin) { q.x -= dx * f; q.y -= dy * f; }
      }
    }
    for (const c of cubes) {
      if (clock < c.wait) continue;
      c.vy += 1400 * dt; c.y += c.vy * dt;
      if (c.y > c.floor) { c.y = c.floor; c.vy = c.vy > 90 ? -c.vy * .35 : 0; }
    }
  }

  // cloth position of a rest coordinate (bilinear over the grid)
  function warp(u, v) {
    const c = clamp(Math.floor(u / sx), 0, COLS - 2), r = clamp(Math.floor(v / sy), 0, ROWS - 2);
    const fu = u / sx - c, fv = v / sy - r, i = r * COLS + c;
    const a = pts[i], b = pts[i + 1], d = pts[i + COLS], e = pts[i + COLS + 1];
    const tx = a.x + (b.x - a.x) * fu, ty = a.y + (b.y - a.y) * fu;
    const bx = d.x + (e.x - d.x) * fu, by = d.y + (e.y - d.y) * fu;
    return [tx + (bx - tx) * fv, ty + (by - ty) * fv, Math.atan2(b.y - a.y, b.x - a.x)];
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1;
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
      const i = r * COLS + c, a = pts[i], b = pts[i + 1], e = pts[i + COLS + 1], d = pts[i + COLS];
      const light = clamp(27 + (b.y - a.y) * .7 + (sx - (b.x - a.x)) * .55 + Math.sin(c * 1.3) * 6, 12, 68);
      ctx.fillStyle = ctx.strokeStyle = `hsl(${236 + c * 3 + r},48%,${light}%)`;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff"; ctx.font = "600 15px Onest,sans-serif";
    let [x, y] = warp(w / 2, DROP * .6);
    ctx.fillText("tools i use", x, y);
    ctx.font = "12px Onest,sans-serif"; ctx.fillStyle = "#ffffffaa";
    [x, y] = warp(w / 2, DROP * 1.2);
    ctx.fillText("pull the silk ↕", x, y);
    for (const c of cubes) {
      if (c.y < 0) continue;
      const [px, py, ang] = warp(c.u, c.y), z = c.size, o = z * .16;
      ctx.save(); ctx.translate(px, py); ctx.rotate(ang + c.tilt);
      ctx.fillStyle = `hsl(${c.hue},60%,28%)`; ctx.fillRect(-z / 2 + o, -z / 2 + o, z, z);
      ctx.fillStyle = `hsl(${c.hue},70%,52%)`; ctx.fillRect(-z / 2, -z / 2, z, z);
      ctx.fillStyle = "#ffffff45"; ctx.fillRect(-z / 2, -z / 2, z, z * .16);
      ctx.fillStyle = "#fff"; ctx.font = `700 ${z * .28}px ui-monospace,monospace`;
      ctx.fillText(c.text, 0, 1);
      ctx.restore();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .033); last = now;
    if (!visible) return;
    if (cv.clientWidth && (cv.clientWidth !== w || cv.clientHeight !== h)) build();
    if (!pts || !cv.clientWidth) return;
    clock += dt;
    step(dt, now / 1000);
    draw();
  }
  new IntersectionObserver(e => visible = e[0].isIntersecting).observe(cv);
  requestAnimationFrame(frame);
}

window.FX = { gate, snow, cloth };
})();
