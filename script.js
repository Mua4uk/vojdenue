const SB = ["https://xhlmxpgurbeamtfyvmbc", "supabase.co"].join(".");
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhobG14cGd1cmJlYW10Znl2bWJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4OTg2MTgsImV4cCI6MjExMjQ3NDYxOH0.t6618V3m7PvqmTOMHItPZIBd37tCMvEfHItzcQ2GaAc";
const EJ = ["https://api", "emailjs.com", "api/v1.0/email/send"].join("/");
const EJ_K = "bPhnl3PZqIoNpZ0qL", EJ_S = "service_fwvmzps", EJ_T = "template_qmdgnpi";

let st = {
  masterInfo: { master: "Света (сертифицированный лэшмейкер)", address: "ул. Будённого, д. 67, кв.", phone: "+7 (961) 440-21-37" },
  prices: [{ id: 1, name: "Наращивание", price: "-₽" }, { id: 2, name: "Ламинирование", price: "-₽" }, { id: 3, name: "Коррекция", price: "-₽" }, { id: 4, name: "Окрашивание", price: "-₽" }],
  slots: [{ id: 1, date: "2026-12-12", time: "10:00", client: "" }],
  reviews: [{ id: 1, name: "Екатерина", date: "05.12.2026", text: "Реснички держатся идеально! Спасибо!" }],
  photos: []
};
let sel = null, taps = 0, tapT = null, folder = "", lbList = [], lbI = 0;
let zoomed = false, lastTap = 0, panX = 0, panY = 0, drag = false, moved = false, sx = 0, sy = 0;

const $ = id => document.getElementById(id);
const mk = (t, c, x, v) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (v != null) e.value = v; return e; };
const cache = () => { try { localStorage.setItem("lash_v5", JSON.stringify(st)); } catch (e) {} };
try { const c = JSON.parse(localStorage.getItem("lash_v5")); if (c && c.masterInfo) st = Object.assign({}, st, c); } catch (e) {}

const fNames = () => st.prices.map(p => p.name);
const inFolder = () => st.photos.filter(p => (p.folder || fNames().at(0) || "") === folder);
const btn = (t, c, f) => { const b = mk("button", "sm " + c, t); b.type = "button"; b.onclick = f; return b; };
const drop = (k, id) => async () => { if (!confirm("Удалить?")) return; st[k] = st[k].filter(x => x.id !== id); await push(); drawAdmin(); };

function applyPan() {
  const im = $("lb-img");
  if (zoomed) {
    const mx = im.offsetWidth / 2, my = im.offsetHeight / 2;
    panX = Math.max(-mx, Math.min(mx, panX));
    panY = Math.max(-my, Math.min(my, panY));
  } else {
    panX = 0; panY = 0;
  }
  im.style.setProperty("--px", panX + "px");
  im.style.setProperty("--py", panY + "px");
  im.style.setProperty("--sc", zoomed ? "2" : "1");
}

function setZoom(on) {
  zoomed = on;
  if (!on) { panX = 0; panY = 0; }
  $("lb-img").classList.toggle("zoom", on);
  applyPan();
}

const closeLb = () => { drag = false; $("lb-img").classList.remove("drag"); setZoom(false); $("lb").classList.remove("on"); };

async function pull() {
  try {
    const r = await fetch(SB + "/rest/v1/lash_data?id=eq.1&select=content", { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
    if (!r.ok) return;
    const d = (await r.json()).at(0)?.content;
    if (!d || !d.masterInfo) return push();
    st = { masterInfo: d.masterInfo, prices: d.prices || [], slots: d.slots || [], reviews: d.reviews || [], photos: d.photos || [] };
    cache(); draw();
    if ($("admin").style.display === "block") drawAdmin();
  } catch (e) {}
}

async function push() {
  cache(); draw();
  try {
    const r = await fetch(SB + "/rest/v1/lash_data?id=eq.1", {
      method: "PATCH",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ content: st })
    });
    if (!r.ok) alert("Ошибка базы: " + r.status);
  } catch (e) { alert("Ошибка сети"); }
}

function showLb(i) {
  if (!lbList.length) return;
  setZoom(false);
  lbI = (i + lbList.length) % lbList.length;
  const p = lbList.at(lbI);
  $("lb-img").src = p.src;
  $("lb-cap").textContent = [p.folder, p.caption].filter(Boolean).join(" · ") + ` (${lbI + 1}/${lbList.length})`;
  $("lb").classList.add("on");
}

function draw() {
  const a = $("about"); a.innerHTML = "";
  [["Мастер: ", st.masterInfo.master], ["Где проходит: ", st.masterInfo.address], ["Телефон / Max: ", st.masterInfo.phone]].forEach((x, i) => {
    if (i) a.append(mk("br"));
    a.append(mk("strong", "", x.at(0)), document.createTextNode(x.at(1) || ""));
  });

  const pEl = $("prices"); pEl.innerHTML = "";
  st.prices.forEach(p => { const d = mk("div", "price"); d.append(mk("span", "", p.name), mk("strong", "", p.price)); pEl.append(d); });

  const names = fNames();
  const cs = $("c-srv"), prevSrv = cs.value; cs.innerHTML = "";
  st.prices.forEach(p => cs.append(mk("option", "", p.name + " (" + p.price + ")", p.name)));
  if (names.includes(prevSrv)) cs.value = prevSrv;

  if (!names.includes(folder)) folder = names.at(0) || "";
  const fl = $("folders"); fl.innerHTML = "";
  names.forEach(n => {
    const cnt = st.photos.filter(p => (p.folder || names.at(0) || "") === n).length;
    const b = mk("button", "fbtn" + (n === folder ? " on" : ""), `${n} (${cnt})`);
    b.type = "button"; b.onclick = () => { folder = n; draw(); };
    fl.append(b);
  });

  lbList = inFolder();
  const g = $("gal"); g.innerHTML = "";
  if (!lbList.length) { const e = mk("p", "", "В этой папке пока нет фото."); e.style.cssText = "grid-column:1/-1;text-align:center;color:#888"; g.append(e); }
  lbList.forEach((p, i) => {
    const f = mk("figure", "card"), im = mk("img");
    im.src = p.src; im.alt = p.caption || folder; im.onclick = () => showLb(i);
    f.append(im, mk("figcaption", "", p.caption || "")); g.append(f);
  });

  const sEl = $("slots"); sEl.innerHTML = "";
  st.slots.slice().sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time)).forEach(s => {
    const d = mk("div", "slot" + (s.client ? " busy" : ""));
    d.append(mk("strong", "", s.date), mk("br"), document.createTextNode(s.time), mk("br"), mk("small", "", s.client ? "Занято" : "Свободно"));
    if (!s.client) d.onclick = () => { sel = s.id; $("slot-lbl").textContent = s.date + " в " + s.time; $("modal").style.display = "block"; };
    sEl.append(d);
  });

  const rEl = $("revs"); rEl.innerHTML = "";
  if (!st.reviews.length) { const e = mk("p", "", "Пока нет отзывов."); e.style.cssText = "text-align:center;color:#888"; rEl.append(e); }
  st.reviews.forEach(r => {
    const c = mk("div", "rev"), top = mk("div", "rev-top");
    top.append(mk("strong", "", r.name), mk("span", "", r.date));
    c.append(top, mk("div", "", r.text)); rEl.append(c);
  });
}
function drawAdmin() {
  $("e-master").value = st.masterInfo.master || ""; $("e-addr").value = st.masterInfo.address || ""; $("e-phone").value = st.masterInfo.phone || "";
  const ap = $("a-prices"); ap.innerHTML = "";
  st.prices.forEach(p => {
    const r = mk("div", "arow"), l = mk("div"), ri = mk("div", "row2");
    l.append(mk("b", "", p.name), document.createTextNode(" — " + p.price));
    ri.append(btn("Изм.", "yel", async () => {
      const n = prompt("Услуга:", p.name), pr = n !== null ? prompt("Цена:", p.price) : null;
      if (!n || !pr) return;
      const old = p.name; p.name = n.trim(); p.price = pr.trim();
      st.photos.forEach(ph => { if (ph.folder === old) ph.folder = p.name; });
      await push(); drawAdmin();
    }), btn("Х", "red", drop("prices", p.id)));
    r.append(l, ri); ap.append(r);
  });

  const as = $("a-slots"); as.innerHTML = "";
  st.slots.forEach(s => {
    const r = mk("div", "arow"), l = mk("div"), ri = mk("div", "row2"), t = mk("span", "", s.client || "Свободно");
    t.style.color = s.client ? "green" : "gray";
    l.append(mk("b", "", s.date + " " + s.time), mk("br"), t);
    ri.append(
      btn("Время", "yel", async () => { const d = prompt("Дата:", s.date), tm = d !== null ? prompt("Время:", s.time) : null; if (d && tm) { s.date = d.trim(); s.time = tm.trim(); await push(); drawAdmin(); } }),
      btn("Клиент", "yel", async () => { const c = prompt("Клиент:", s.client); if (c !== null) { s.client = c.trim(); await push(); drawAdmin(); } }),
      btn("Х", "red", drop("slots", s.id))
    );
    r.append(l, ri); as.append(r);
  });

  const ar = $("a-revs"); ar.innerHTML = "";
  st.reviews.forEach(rv => {
    const r = mk("div", "arow"), l = mk("div");
    l.append(mk("b", "", rv.name), mk("small", "", " (" + rv.date + ")"), mk("br"), mk("span", "", rv.text));
    r.append(l, btn("Удалить", "red", drop("reviews", rv.id))); ar.append(r);
  });

  const nf = $("n-folder"), prev = nf.value, names = fNames(); nf.innerHTML = "";
  names.forEach(n => nf.append(mk("option", "", n)));
  if (names.includes(prev)) nf.value = prev;

  const aph = $("a-photos"); aph.innerHTML = "";
  st.photos.forEach(ph => {
    const r = mk("div", "arow"), l = mk("div", "row2"), im = mk("img");
    l.style.alignItems = "center"; im.src = ph.src; im.style.cssText = "width:48px;height:48px;object-fit:cover;border-radius:6px";
    l.append(im, mk("span", "", `[${ph.folder || names.at(0) || "—"}] ${ph.caption || "Без подписи"}`));
    r.append(l, btn("Удалить", "red", drop("photos", ph.id))); aph.append(r);
  });
}

const shrink = f => new Promise((ok, err) => {
  const im = new Image(), u = URL.createObjectURL(f);
  im.onload = () => {
    const k = Math.min(1, 900 / Math.max(im.width, im.height)), cv = mk("canvas");
    cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(u); ok(cv.toDataURL("image/jpeg", 0.72));
  };
  im.onerror = err; im.src = u;
});

$("b-works").onclick = () => { const w = $("works"); w.style.display = w.style.display === "none" ? "block" : "none"; };
$("b-cancel").onclick = () => { $("modal").style.display = "none"; };
$("b-exit").onclick = () => { $("admin").style.display = "none"; };
$("lb-x").onclick = closeLb;
$("lb-p").onclick = () => showLb(lbI - 1);
$("lb-n").onclick = () => showLb(lbI + 1);
$("lb").onclick = e => { if (e.target.id === "lb") closeLb(); };

const img = $("lb-img");
img.ondblclick = () => setZoom(!zoomed);
img.onpointerdown = e => {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  drag = true; moved = false; sx = e.clientX; sy = e.clientY;
  img.setPointerCapture(e.pointerId);
  if (zoomed) img.classList.add("drag");
};
img.onpointermove = e => {
  if (!drag || !zoomed) return;
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
  sx = e.clientX; sy = e.clientY;
  panX += dx; panY += dy;
  applyPan();
};
img.onpointerup = e => {
  if (!drag) return;
  drag = false; img.classList.remove("drag");
  if (e.pointerType === "touch") {
    const now = Date.now();
    if (!moved && now - lastTap < 300) { setZoom(!zoomed); lastTap = 0; return; }
    if (!moved) lastTap = now;
    if (!zoomed) {
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 40) showLb(lbI + (dx < 0 ? 1 : -1));
    }
  }
};
img.onpointercancel = () => { drag = false; img.classList.remove("drag"); };

document.onkeydown = e => {
  if (!$("lb").classList.contains("on")) return;
  if (e.key === "Escape") closeLb();
  if (e.key === "ArrowLeft") showLb(lbI - 1);
  if (e.key === "ArrowRight") showLb(lbI + 1);
};
$("secret").onclick = () => {
  taps++; clearTimeout(tapT);
  if (taps === 3) { taps = 0; if (prompt("Пароль:") === "2846") { $("admin").style.display = "block"; drawAdmin(); } }
  tapT = setTimeout(() => { taps = 0; }, 2000);
};
$("b-book").onclick = async () => {
  const name = $("c-name").value.trim(), phone = $("c-phone").value.trim(), srv = $("c-srv").value;
  if (!name || !phone) return alert("Заполните имя и телефон!");
  await pull();
  const s = st.slots.find(x => x.id === sel);
  if (!s || s.client) { alert("Это время уже заняли!"); $("modal").style.display = "none"; return; }
  s.client = name + " (" + phone + ")" + (srv ? " · " + srv : "");
  await push();
  fetch(EJ, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ service_id: EJ_S, template_id: EJ_T, user_id: EJ_K, template_params: { date: s.date, time: s.time, name, phone, service: srv } })
  }).catch(() => {});
  alert("Вы успешно записаны!");
  $("c-name").value = ""; $("c-phone").value = ""; $("modal").style.display = "none";
};
$("b-rev").onclick = async () => {
  const name = $("r-name").value.trim(), text = $("r-text").value.trim();
  if (!name || !text) return alert("Укажите имя и текст отзыва!");
  await pull();
  st.reviews.unshift({ id: Date.now(), name, date: new Date().toLocaleDateString("ru-RU"), text });
  await push(); $("r-name").value = ""; $("r-text").value = ""; alert("Спасибо за отзыв!");
};
$("b-info").onclick = async () => { st.masterInfo = { master: $("e-master").value.trim(), address: $("e-addr").value.trim(), phone: $("e-phone").value.trim() }; await push(); alert("Сохранено!"); };
$("b-price").onclick = async () => {
  const name = $("n-srv").value.trim(), price = $("n-prc").value.trim();
  if (!name || !price) return alert("Заполните поля!");
  st.prices.push({ id: Date.now(), name, price }); $("n-srv").value = ""; $("n-prc").value = ""; await push(); drawAdmin();
};
$("b-slot").onclick = async () => {
  const date = $("n-date").value, time = $("n-time").value;
  if (!date || !time) return alert("Выберите дату и время!");
  st.slots.push({ id: Date.now(), date, time, client: "" }); await push(); drawAdmin();
};
$("b-photo").onclick = async () => {
  const f = $("n-file").files.item(0);
  if (!f) return alert("Выберите фото!");
  const fl = $("n-folder").value || fNames().at(0) || "";
  st.photos.unshift({ id: Date.now(), folder: fl, src: await shrink(f), caption: $("n-cap").value.trim() });
  folder = fl; $("n-file").value = ""; $("n-cap").value = ""; await push(); drawAdmin();
};

draw(); pull(); setInterval(pull, 10000);
