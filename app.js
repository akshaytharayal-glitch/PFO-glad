(() => {
"use strict";
const C = window.CFG, $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
const ext = url => `href="${esc(url)}" target="_blank" rel="noopener"`;

/* content */
$("#name").textContent = C.name;
$("#handle").textContent = "@" + C.handle;
$("#dname").textContent = "@" + C.handle;
$("#bio").textContent = C.bio;
$("#profileLink").href = $("#discordCard").href = "https://discord.com/users/" + C.discordId;
$("#services").innerHTML = C.services.map(s => `<span>${esc(s)}</span>`).join("");
$("#real").innerHTML = C.realTools.map(([n, c]) => `<div><i style="--c:${c}">${esc(n[0])}</i>${esc(n)}</div>`).join("");
$("#list").innerHTML = C.projects.map(p => `<a class="card project" ${ext(p.url)}>
  <img src="${esc(p.image)}" alt="Preview of ${esc(p.title)}">
  <div><h2>${esc(p.title)}</h2><p>${esc(p.text)}</p><span class="pills">${p.tags.map(t => `<span>${esc(t)}</span>`).join("")}</span></div></a>`).join("");
$("#links").innerHTML = C.links.map(l => l.url
  ? `<a class="card" ${ext(l.url)}><h3>${esc(l.label)}</h3>${esc(l.text)}</a>`
  : `<button class="card" data-copy="${esc(l.copy)}"><h3>${esc(l.label)}</h3><span>${esc(l.text)}</span></button>`).join("");

/* top bar */
const PAGES = {
  home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  projects: '<path d="M3 6h6l2 3h10v11H3z"/>',
  contact: '<path d="M4 5h16v11H9l-5 4z"/>'
};
const bar = $("#bar"), blob = $("#blob");
bar.insertAdjacentHTML("beforeend", Object.entries(PAGES).map(([id, icon]) =>
  `<button data-page="${id}" data-label="${id}" aria-label="${id}"><svg viewBox="0 0 24 24">${icon}</svg><span class="t">${id}</span></button>`).join(""));
const tabs = [...bar.querySelectorAll("button")];
let current = "home", pos = null;

function place(animate) {
  const b = bar.querySelector(".on"), to = { left: b.offsetLeft, width: b.offsetWidth };
  Object.assign(blob.style, { left: to.left + "px", width: to.width + "px" });
  if (animate && pos) {
    // liquid jump: stretch across both tabs, then snap with a bounce
    const l = Math.min(pos.left, to.left), r = Math.max(pos.left + pos.width, to.left + to.width);
    blob.animate([
      { left: pos.left + "px", width: pos.width + "px", transform: "scaleY(1)" },
      { left: l + "px", width: r - l + "px", transform: "scaleY(.55)", offset: .45 },
      { left: to.left + "px", width: to.width + "px", transform: "scaleY(1.18)", offset: .8 },
      { left: to.left + "px", width: to.width + "px", transform: "scaleY(1)" }
    ], { duration: 480, easing: "ease-in-out" });
  }
  pos = to;
}
function go(id, ev) {
  if (id === current) return;
  current = id;
  tabs.forEach(t => t.classList.toggle("on", t.dataset.page === id));
  document.querySelectorAll(".page").forEach(p => p.classList.remove("on", "enter"));
  const page = $("#" + id);
  page.classList.add("on");
  scrollTo(0, 0);
  const box = page.getBoundingClientRect(), tab = bar.querySelector(".on").getBoundingClientRect();
  page.style.setProperty("--x", (ev?.clientX || tab.x + tab.width / 2) - box.x + "px");
  page.style.setProperty("--y", (ev?.clientY || tab.y) - box.y + "px");
  page.classList.add("enter");
  page.addEventListener("animationend", () => page.classList.remove("enter"), { once: true });
  // measure after the label has finished expanding
  place(true);
  setTimeout(() => place(false), 500);
}
// tap, or slide a finger along the bar: labels preview, release selects
let sliding = false;
const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest("#bar button");
const peek = b => tabs.forEach(t => t.classList.toggle("peek", t === b));
bar.addEventListener("pointerdown", e => { sliding = true; bar.setPointerCapture(e.pointerId); peek(under(e)); });
bar.addEventListener("pointermove", e => { if (sliding || e.pointerType === "mouse") peek(under(e)); });
bar.addEventListener("pointerup", e => { sliding = false; const b = under(e); peek(); if (b) go(b.dataset.page, e); });
bar.addEventListener("pointercancel", () => { sliding = false; peek(); });
bar.addEventListener("pointerleave", () => peek());
bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b && !e.detail) go(b.dataset.page); }); // keyboard
tabs[0].classList.add("on");
place();
addEventListener("resize", () => place());
document.fonts?.ready.then(() => place());

document.addEventListener("click", e => {
  const to = e.target.closest("[data-go]"), copy = e.target.closest("[data-copy]");
  if (to) go(to.dataset.go);
  if (copy) navigator.clipboard?.writeText(copy.dataset.copy).then(() => {
    const s = copy.querySelector("span"), old = s.textContent;
    s.textContent = "copied!"; setTimeout(() => s.textContent = old, 1500);
  });
});

/* live Discord data through Lanyard */
let live = null, shown = "";
const mmss = ms => { const s = Math.max(0, ms / 1000 | 0), h = s / 3600 | 0; return (h ? h + ":" : "") + String(s / 60 % 60 | 0).padStart(h ? 2 : 1, "0") + ":" + String(s % 60).padStart(2, "0"); };
const src = (el, url) => { if (el.getAttribute("src") !== url) el.src = url; };

function assetUrl(a) {
  const img = a.assets?.large_image;
  if (!img) return "";
  if (img.startsWith("mp:")) return "https://media.discordapp.net/" + img.slice(3);
  return a.application_id ? `https://cdn.discordapp.com/app-assets/${a.application_id}/${img}.png` : "";
}
function activity() {
  const box = $("#activity");
  const custom = live?.activities?.find(a => a.type === 4);
  const sp = live?.spotify, a = live?.activities?.find(x => x.type !== 4);
  let img = "", title = "no activity", line = custom?.state || "", extra = "", pct = -1;
  if (sp) {
    img = sp.album_art_url; title = sp.song; line = "by " + sp.artist;
    const { start, end } = sp.timestamps;
    pct = Math.min(100, (Date.now() - start) / (end - start) * 100);
    extra = "listening on Spotify";
  } else if (a) {
    img = assetUrl(a); title = a.name; line = a.details || a.state || "";
    if (a.timestamps?.start) extra = mmss(Date.now() - a.timestamps.start) + " elapsed";
  }
  const key = img + title + line;
  if (key !== shown) {
    shown = key;
    box.innerHTML = `${img ? `<img src="${esc(img)}" alt="">` : ""}<div><b>${esc(title)}</b><small>${esc(line)}</small><small class="x"></small><div class="prog" hidden><i></i></div></div>`;
  }
  box.querySelector(".x").textContent = extra;
  const prog = box.querySelector(".prog");
  prog.hidden = pct < 0;
  prog.firstChild.style.width = pct + "%";
}
function presence(d) {
  if (!d?.discord_user) return;
  live = d;
  const u = d.discord_user, status = d.discord_status;
  $("#name").textContent = u.display_name || u.global_name || C.name;
  $("#handle").textContent = $("#dname").textContent = "@" + u.username;
  if (u.avatar) src($("#avatar"), `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.${u.avatar.startsWith("a_") ? "gif" : "png"}?size=256`);
  const deco = u.avatar_decoration_data?.asset;
  $("#deco").hidden = !deco;
  if (deco) src($("#deco"), `https://cdn.discordapp.com/avatar-decoration-presets/${deco}.png?size=160&passthrough=true`);
  $("#dot").className = status;
  $("#dstatus").textContent = { online: "online", idle: "idle", dnd: "do not disturb" }[status] || "offline";
  activity();
}
function connect() {
  const ws = new WebSocket("wss://api.lanyard.rest/socket");
  let beat;
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.op === 1) {
      ws.send(JSON.stringify({ op: 2, d: { subscribe_to_id: C.discordId } }));
      beat = setInterval(() => ws.send('{"op":3}'), m.d.heartbeat_interval);
    } else if (m.op === 0) presence(m.d);
  };
  ws.onclose = () => { clearInterval(beat); setTimeout(connect, 5000); };
}
function tick() {
  $("#clock").textContent = new Date().toLocaleTimeString([], { hour12: false });
  activity();
}
tick(); setInterval(tick, 1000);
connect();

/* effects */
document.body.classList.add("locked");
FX.gate($("#gate"), () => {
  document.body.classList.remove("locked");
});
FX.snow($("#snow"), $("#glass"), $("#grab"), $(".liquid"));
let started = false;
const start = () => { if (!started) { started = true; FX.cloth($("#cloth"), C.codeCubes); } };
$("#gate").addEventListener("pointerdown", () => setTimeout(start, 700), { once: true });
$("#gate").addEventListener("keydown", () => setTimeout(start, 700), { once: true });
})();
