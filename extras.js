// Snowballs, logo cloth, logo tools, contact page removal. Load after fx.js, before app.js.
(() => {
"use strict";
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const DEV = "https://cdn.jsdelivr.net/npm/devicon@2.16.0/icons/", AI = "https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@1.45.0/icons/";
const dev = (n, v = "original") => `${DEV}${n}/${n}-${v}.svg`;
const TOOLS = { "Claude": AI + "claude-color.svg", "ChatGPT": AI + "openai.svg", "Replit": dev("replit"),
  "GitHub": dev("github"), "Vercel": dev("vercel") };
function fit(cv, w, h) {
  const d = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0);
  return c;
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelector('#bar [data-page="contact"]')?.remove();
  document.getElementById("contact")?.remove();
  dispatchEvent(new Event("resize"));
  document.querySelectorAll("#real > div").forEach(el => {
    const url = TOOLS[el.lastChild.textContent], box = el.querySelector("i");
    if (!url) return;
    const img = new Image(34, 34), letter = box.textContent;
    img.alt = ""; img.onerror = () => { box.textContent = letter; box.style.color = "#000"; };
    img.src = url; box.replaceChildren(img);
  });
});

/* snow: ledge pile, rollable balls, snowmen */
window.FX.snow = (cv, panel, grab) => {
  let w, h, ctx, flakes = [], pile = [], balls = [], held = null, last = 0;
  const BIN = 6, MAX = 24;
  const flake = top => { const z = Math.random(); return { x: rnd(0, w), y: top ? -10 : rnd(0, h), z, r: 1 + z * z * 3.5, p: rnd(0, TAU) }; };
  const resize = () => { w = innerWidth; h = innerHeight; ctx = fit(cv, w, h);
    flakes = Array.from({ length: Math.min(170, w * h / 5500 | 0) }, () => flake(false)); };
  resize(); addEventListener("resize", resize);

  const local = e => { const b = panel.getBoundingClientRect(); return [e.clientX - b.left, b.top - e.clientY, b.width]; };
  grab.addEventListener("pointerdown", e => {
    const [x, up] = local(e);
    held = balls.find(s => !s.fall && Math.abs(s.x - x) < s.r + 12);
    if (!held) { held = { x, y: 0, vx: 0, vy: 0, r: 7, n: 1, rot: 0 }; balls.push(held); if (balls.length > 12) balls.shift(); }
    held.drag = true; grab.setPointerCapture(e.pointerId);
  });
  grab.addEventListener("pointermove", e => {
    if (!held) return;
    const [x, up] = local(e), dx = x - held.x;
    held.x = x;
    held.y = up > 40 ? up - held.r : 0;
    if (held.y || held.n > 1) return;
    held.rot += dx / held.r;
    for (let i = (x - held.r) / BIN | 0; i <= (x + held.r) / BIN; i++) if (pile[i] > 1) {
      held.r = Math.min(19, held.r + pile[i] * .012); pile[i] *= .5;
    }
  });
  const release = () => {
    const s = held; held = null;
    if (!s) return;
    s.drag = false; s.vy = 0;
    const W = panel.getBoundingClientRect().width;
    const onto = balls.find(o => o !== s && !o.fall && o.n + s.n <= 3 && Math.abs(o.x - s.x) < o.r + 12);
    if (onto) { onto.n += s.n; onto.r = Math.max(onto.r, s.r, 14); balls.splice(balls.indexOf(s), 1); }
    else if (s.x < s.r + 8 || s.x > W - s.r - 8) { s.fall = true; s.vx = s.x < W / 2 ? -70 : 70; }
  };
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => grab.addEventListener(n, release));

  const dot = (x, y, r, c = "#161616") => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  const line = (pts, width, c) => { ctx.strokeStyle = c; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
  function ball(x, y, r, rot) {
    const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
    g.addColorStop(0, "#fff"); g.addColorStop(1, "#c4c8ce");
    dot(x, y, r, g);
    for (let i = 0; i < 4; i++) dot(x + Math.cos(rot + i * 1.7) * r * .6, y + Math.sin(rot + i * 1.7) * r * .6, r * .07, "#b4b8c0");
  }
  function draw(s, x, base) {
    const R = [s.r, s.r * .76, s.r * .58].slice(0, s.n), Y = [base - s.r];
    for (let i = 1; i < s.n; i++) Y[i] = Y[i - 1] - (R[i - 1] + R[i]) * .8;
    R.forEach((r, i) => ball(x, Y[i], r, i ? 0 : s.rot));
    if (s.n < 2) return;
    const r = R[1], y = Y[1];
    for (const d of [-1, 1]) line([[x + d * r * .8, y], [x + d * r * 2, y - r * .7], [x + d * r * 2.3, y - r * .5]], 1.8, "#8a7a6a");
    for (const k of [-.4, 0, .4]) dot(x, y + r * k, r * .11);
    if (s.n < 3) return;
    const q = R[2], t = Y[2];
    dot(x - q * .35, t - q * .2, q * .13); dot(x + q * .35, t - q * .2, q * .13);
    for (const k of [-2, -1, 0, 1, 2]) dot(x + k * q * .2, t + q * (.55 - k * k * .05), q * .07);
    line([[x, t + q * .1], [x + q * 1.1, t + q * .25]], q * .22, "#f08a24");
    line([[x - q * .8, t + q * .85], [x + q * .8, t + q * .85], [x + q * .5, t + q * 2]], q * .35, "#c0392b");
    ctx.fillStyle = "#161616";
    ctx.fillRect(x - q * 1.05, t - q * .95, q * 2.1, q * .25);
    ctx.fillRect(x - q * .65, t - q * 2.1, q * 1.3, q * 1.2);
  }

  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05); last = now;
    const t = now / 1000, wind = Math.sin(t / 11) * 30;
    const b = panel.getBoundingClientRect(), on = b.width > 0, bins = Math.ceil(b.width / BIN);
    if (on && pile.length !== bins) pile = Array.from({ length: bins }, (_, i) => pile[i] || 0);
    ctx.clearRect(0, 0, w, h);
    for (const f of flakes) {
      const py = f.y;
      f.y += (18 + f.z * 70) * dt;
      f.x = (f.x + (wind * (.3 + f.z) + Math.sin(t * 1.4 + f.p) * 14) * dt + w) % w;
      if (on && f.z > .35 && py < b.top && f.y >= b.top && f.x > b.left && f.x < b.right) {
        const j = (f.x - b.left) / BIN | 0;
        if (pile[j] < MAX) pile[j] += f.r;
        Object.assign(f, flake(true));
      }
      if (f.y > h + 10) Object.assign(f, flake(true));
      dot(f.x, f.y, f.r, `rgba(255,255,255,${.3 + f.z * .6})`);
    }
    if (!on) return;
    for (let k = 0; k < 3; k++) { const j = Math.random() * bins | 0; if (pile[j] < MAX) pile[j] += 30 * dt; }
    for (let i = 0; i < bins - 1; i++) { const d = pile[i] - pile[i + 1]; if (Math.abs(d) > 2) { pile[i] -= d * .2; pile[i + 1] += d * .2; } }
    ctx.fillStyle = "#eef0f3"; ctx.beginPath(); ctx.moveTo(b.left + 16, b.top + 3);
    for (let i = 2; i < bins - 2; i++) ctx.lineTo(b.left + i * BIN + 3, b.top + 2 - pile[i] * clamp(Math.min(i, bins - i) / 6, 0, 1));
    ctx.lineTo(b.right - 16, b.top + 3); ctx.fill();
    balls = balls.filter(s => {
      if (!s.drag && (s.fall || s.y > 0)) {
        s.vy -= 900 * dt; s.y += s.vy * dt; s.x += s.vx * dt; s.rot += s.vx * dt / s.r;
        if (!s.fall && s.y <= 0) s.y = s.vy = 0;
      }
      draw(s, b.left + s.x, b.top - s.y + 3);
      return s.drag || b.top - s.y < h + 120;
    });
  });
};

/* silk cloth: greyscale silk, logo blocks */
window.FX.cloth = (cv, names) => {
  const COLS = 11, ROWS = 15;
  const logos = names.map(n => { const i = new Image(); i.src = dev(n, n === "npm" ? "original-wordmark" : "original"); return i; });
  let w = 0, h, ctx, pts, links, sx, sy, cubes, held = null, visible = true, clock = 0, last = 0;
  function build() {
    w = cv.clientWidth; h = cv.clientHeight; ctx = fit(cv, w, h);
    sx = w / (COLS - 1); sy = h / (ROWS - 1); pts = []; links = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const x = c * sx, y = r * sy;
      pts.push({ x, y, px: x, py: y, hx: x, hy: y, pin: !r });
      if (c) links.push([r * COLS + c - 1, r * COLS + c, sx]);
      if (r) links.push([(r - 1) * COLS + c, r * COLS + c, sy]);
    }
    const size = Math.min(44, w / 6), per = Math.floor(w / (size + 8));
    cubes = logos.map((img, i) => ({ img, size, u: (i % per + .6) * w / (per + .2),
      floor: h - size * .7 - (i / per | 0) * (size + 6), y: -size, vy: 0, wait: i * .22, tilt: rnd(-.2, .2) }));
  }
  const point = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener("pointerdown", e => {
    if (!pts) return;
    cv.setPointerCapture(e.pointerId);
    const [x, y] = point(e);
    held = { x, y, grip: pts.filter(p => !p.pin && Math.hypot(p.x - x, p.y - y) < 46).map(p => ({ p, dx: p.x - x, dy: p.y - y })) };
  });
  cv.addEventListener("pointermove", e => { if (held) [held.x, held.y] = point(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => cv.addEventListener(n, () => held = null));
  function warp(u, v) {
    const c = clamp(u / sx | 0, 0, COLS - 2), r = clamp(v / sy | 0, 0, ROWS - 2), fu = u / sx - c, fv = v / sy - r, i = r * COLS + c;
    const a = pts[i], b = pts[i + 1], d = pts[i + COLS], e = pts[i + COLS + 1];
    const tx = a.x + (b.x - a.x) * fu, ty = a.y + (b.y - a.y) * fu;
    return [tx + (d.x + (e.x - d.x) * fu - tx) * fv, ty + (d.y + (e.y - d.y) * fu - ty) * fv, Math.atan2(b.y - a.y, b.x - a.x)];
  }
  new IntersectionObserver(e => visible = e[0].isIntersecting).observe(cv);
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .033); last = now;
    if (!visible || !cv.clientWidth) return;
    if (cv.clientWidth !== w || cv.clientHeight !== h) build();
    clock += dt;
    for (const p of pts) {
      if (p.pin) continue;
      const vx = (p.x - p.px) * .94, vy = (p.y - p.py) * .94;
      p.px = p.x; p.py = p.y;
      p.x += vx + (p.hx - p.x) * .006 + (calm ? 0 : Math.sin(now / 625 + p.hy * .02 + p.hx * .012) * .05);
      p.y += vy + (p.hy - p.y) * .006;
    }
    for (let k = 0; k < 4; k++) {
      if (held) for (const g of held.grip) { g.p.x = held.x + g.dx; g.p.y = held.y + g.dy; }
      for (const [a, b, len] of links) {
        const p = pts[a], q = pts[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, f = (d - len) / d * (d > len ? .38 : .12);
        if (!p.pin) { p.x += dx * f; p.y += dy * f; }
        if (!q.pin) { q.x -= dx * f; q.y -= dy * f; }
      }
    }
    ctx.clearRect(0, 0, w, h);
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
      const i = r * COLS + c, a = pts[i], b = pts[i + 1], e = pts[i + COLS + 1], d = pts[i + COLS];
      ctx.fillStyle = ctx.strokeStyle = `hsl(0,0%,${clamp(24 + (b.y - a.y) * .7 + (sx - b.x + a.x) * .55 + Math.sin(c * 1.3) * 7, 8, 72)}%)`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(e.x, e.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "600 15px Onest,sans-serif";
    ctx.fillText("tools i use", ...warp(w / 2, 26).slice(0, 2));
    for (const c of cubes) {
      if (clock < c.wait) continue;
      c.vy += 1400 * dt; c.y += c.vy * dt;
      if (c.y > c.floor) { c.y = c.floor; c.vy = c.vy > 90 ? -c.vy * .35 : 0; }
      if (c.y < 0) continue;
      const [x, y, ang] = warp(c.u, c.y), z = c.size;
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang + c.tilt);
      ctx.fillStyle = "#8d8d8d"; ctx.fillRect(-z / 2 + 5, -z / 2 + 5, z, z);
      ctx.fillStyle = "#fff"; ctx.fillRect(-z / 2, -z / 2, z, z);
      if (c.img.complete && c.img.naturalWidth) ctx.drawImage(c.img, -z * .36, -z * .36, z * .72, z * .72);
      ctx.restore();
    }
  });
};
})();
