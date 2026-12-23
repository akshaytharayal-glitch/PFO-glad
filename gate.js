// Fake "Aw, Snap!" intro + glass shatter. Replaces FX.gate from fx.js. Turn off: INTRO = false.
(() => {
"use strict";
const INTRO = true, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
window.FX.gate = (cv, done) => {
  if (!INTRO) { cv.remove(); return done(); }
  const dark = matchMedia("(prefers-color-scheme: dark)"), page = document.createElement("canvas");
  const title = document.title;
  document.title = location.host;
  let w, h, d, ctx, broken = false;
  function paint() {
    if (broken) return;
    w = innerWidth; h = innerHeight; d = Math.min(devicePixelRatio || 1, 2);
    for (const c of [page, cv]) { c.width = w * d; c.height = h * d; }
    const p = page.getContext("2d"); p.setTransform(d, 0, 0, d, 0, 0);
    const [bg, head, text, link, ink, icon] = dark.matches
      ? ["#1f1f1f", "#e3e3e3", "#c7c7c7", "#a8c7fa", "#062e6f", "#9aa0a6"]
      : ["#fff", "#1f1f1f", "#474747", "#0b57d0", "#fff", "#535353"];
    const font = (s, wt = 400) => p.font = `${wt} ${s}px "Google Sans",Roboto,system-ui,sans-serif`;
    const col = Math.min(w - 66, 600), x = (w - col) / 2;
    let y = Math.max(40, h * .29);
    p.fillStyle = bg; p.fillRect(0, 0, w, h);
    p.fillStyle = icon;
    [[9,0,35,9],[44,0,9,27],[53,0,33,9],[77,9,10,9],[44,18,81,9],[116,23,9,83],[0,97,125,9],[0,9,9,97],
     [25,78,10,8],[35,70,37,8],[72,78,13,8],[85,86,14,8]].forEach(r => p.fillRect(x + r[0] * .36, y + r[1] * .36, r[2] * .36, r[3] * .36));
    for (const ex of [25, 76]) for (const [a, b] of [[0,0],[2,0],[1,1],[0,2],[2,2]])
      p.fillRect(x + (ex + a * 8) * .36, y + (38 + b * 8) * .36, 3, 3);
    y += 82; p.fillStyle = head; font(23, 500); p.fillText("Aw, Snap!", x, y);
    y += 14; font(14);
    for (const para of ["Something went wrong while displaying this web page.",
                        "If you’re seeing this frequently, try these suggestions.",
                        "I think this dev is stupid."]) {
      y += 26; let cx = x;
      for (const word of para.split(" ")) {
        const ww = p.measureText(word).width;
        if (cx + ww > x + col) { cx = x; y += 20; }
        const isLink = word === "suggestions.";
        p.fillStyle = isLink ? link : text; p.fillText(word, cx, y);
        if (isLink) p.fillRect(cx, y + 3, p.measureText("suggestions").width, 1);
        cx += ww + p.measureText(" ").width;
      }
    }
    y += 30;
    const bw = w > 600 ? 104 : col, bx = x + col - bw;
    p.fillStyle = link; p.beginPath();
    p.arc(bx + 19, y + 19, 19, Math.PI / 2, Math.PI * 1.5);
    p.arc(bx + bw - 19, y + 19, 19, -Math.PI / 2, Math.PI / 2);
    p.fill();
    p.fillStyle = ink; font(14, 500); p.textAlign = "center"; p.fillText("Reload", bx + bw / 2, y + 24);
    ctx = cv.getContext("2d"); ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.drawImage(page, 0, 0, w, h);
  }
  const finish = () => { removeEventListener("resize", paint); dark.removeEventListener("change", paint); document.title = title; cv.remove(); done(); };
  function smash(x, y) {
    if (broken) return;
    broken = true;
    cv.style.pointerEvents = "none";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cv.animate([{ opacity: 1 }, { opacity: 0 }], 400).onfinish = finish; return;
    }
    const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 40, n = 10;
    const angles = Array.from({ length: n }, (_, i) => (i + rnd(-.3, .3)) / n * TAU);
    const rings = [0, .1, .24, .45, .72, 1.15].map(f => angles.map(a => {
      const r = f * far * rnd(.88, 1.12);
      return [x + Math.cos(a) * r, y + Math.sin(a) * r];
    }));
    const shards = [];
    const add = poly => {
      const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]);
      if (Math.max(...xs) < 0 || Math.min(...xs) > w || Math.max(...ys) < 0 || Math.min(...ys) > h) return;
      const cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
      shards.push({ poly, cx, cy, delay: rnd(0, .12) + Math.hypot(cx - x, cy - y) / far * .15,
        vx: (cx - x) * rnd(.2, .7), vy: rnd(-120, 40), spin: rnd(-1.8, 1.8), flip: rnd(-3, 3) });
    };
    for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) {
      const m = (i + 1) % n, a = rings[k][i], b = rings[k + 1][i], c = rings[k + 1][m], e = rings[k][m];
      if (!k) add([a, b, c]);
      else if (Math.random() < .3) { add([a, b, c]); add([a, c, e]); }
      else add([a, b, c, e]);
    }
    const trace = poly => { ctx.beginPath(); poly.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); };
    const t0 = performance.now();
    (function frame(now) {
      const t = Math.max(0, (now - t0) / 1000);
      ctx.clearRect(0, 0, w, h);
      if (t < .3) {
        ctx.drawImage(page, 0, 0, w, h);
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, far * t / .3, 0, TAU); ctx.clip();
        for (const s of shards) {
          trace(s.poly);
          ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.stroke();
          ctx.lineWidth = 1; ctx.strokeStyle = "#fff"; ctx.stroke();
        }
        ctx.restore();
        return requestAnimationFrame(frame);
      }
      let alive = 0;
      for (const s of shards) {
        const f = Math.max(0, t - .3 - s.delay), alpha = 1 - f / 1.2;
        if (alpha <= 0) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(s.cx + s.vx * f, s.cy + s.vy * f + 1100 * f * f);
        ctx.rotate(s.spin * f);
        ctx.scale(Math.max(.15, Math.abs(Math.cos(s.flip * f))), 1);
        ctx.translate(-s.cx, -s.cy);
        trace(s.poly);
        ctx.save(); ctx.clip(); ctx.drawImage(page, 0, 0, w, h);
        ctx.fillStyle = `rgba(255,255,255,${Math.abs(Math.sin(s.flip * f)) * .25})`; ctx.fill(); ctx.restore();
        ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
      if (alive) requestAnimationFrame(frame); else finish();
    })(t0);
  }
  cv.addEventListener("pointerdown", e => smash(e.clientX, e.clientY));
  cv.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") smash(w / 2, h / 2); });
  addEventListener("resize", paint);
  dark.addEventListener("change", paint);
  paint();
  cv.focus();
};
})();
