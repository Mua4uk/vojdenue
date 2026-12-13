const KEY = "fuel_trips_v2", DEF_KEY = "fuel_defaults_v2";
const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MO = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];

let trips = {};
try { trips = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch {}

let defaults = { car: "", cons: "" };
try { defaults = Object.assign(defaults, JSON.parse(localStorage.getItem(DEF_KEY) || "{}")); } catch {}

let view = "month", cur = new Date(), sel = new Set(), drag = null;

const $ = (id) => document.getElementById(id);
const mon = (d) => (d.getDay() + 6) % 7;
const wknd = (d) => mon(d) >= 5;
const fN = (n) => Number(n.toFixed(2)).toString().replace(".", ",");
const toK = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const el = (t, c, s) => { const n = document.createElement(t); if (c) n.className = c; if (s !== undefined) n.textContent = s; return n; };
const calcLiters = (dist, cons) => (Math.max(0, Number(dist) || 0) / 100) * Math.max(0, Number(cons) || 0);

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(trips));
    localStorage.setItem(DEF_KEY, JSON.stringify(defaults));
  } catch {}
};

function updateCarSuggestions() {
  const list = $("carSuggestions");
  list.innerHTML = "";
  const uniqueCars = [...new Set(Object.values(trips).map((t) => (t.car || "").trim()).filter(Boolean))];
  uniqueCars.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    list.append(opt);
  });
}

function sum(keys, ov) {
  let days = 0, dist = 0, liters = 0;
  for (const k of keys) {
    const tr = ov || trips[k];
    if (!tr) continue;
    const d = Math.max(0, Number(tr.dist) || 0);
    const l = calcLiters(d, tr.cons);
    if (!d && !l) continue;
    days++;
    dist += d;
    liters += l;
  }
  return { days, dist, liters };
}

function syncSel() {
  $("calendar").querySelectorAll("[data-date]").forEach((c) => c.classList.toggle("selected", sel.has(c.dataset.date)));
  $("selectionBar").hidden = !sel.size || view === "year";
  if ($("selectionBar").hidden) return;
  const t = sum(sel);
  $("selectionCount").textContent = "Выбрано дней: " + sel.size + (t.dist ? " · Записано: " + fN(t.dist) + " км · " + fN(t.liters) + " л" : "");
}

function preview() {
  if (!sel.size) return;
  const list = [...sel].sort();
  const head = list.length === 1 ? "День: " + list[0] : "Дней: " + list.length + " (" + list[0] + " — " + list[list.length - 1] + ")";
  const dist = Math.max(0, Number($("distanceInput").value) || 0);
  const cons = Math.max(0, Number($("consumptionInput").value) || 0);
  const t = dist > 0 && cons > 0 ? sum(list, { dist, cons }) : null;
  $("selectedInfo").textContent = t ? head + " · Будет: " + fN(t.dist) + " км · " + fN(t.liters) + " л" : head;
}

function cell(d) {
  const k = toK(d), tr = trips[k];
  const c = el("div", "day" + (wknd(d) ? " weekend" : "") + (tr ? " filled" : "") + (sel.has(k) ? " selected" : ""));
  c.dataset.date = k;
  c.append(el("strong", "", view === "week" ? WD[mon(d)] + ", " + d.getDate() : String(d.getDate())));
  const m = el("div", "day-meta");
  if (tr) {
    const l = calcLiters(tr.dist, tr.cons);
    if (tr.car) {
      const badge = el("span", "car-badge", tr.car);
      badge.title = tr.car;
      m.append(badge);
    }
    m.append(
      el("span", "liters", fN(l) + " л"),
      el("span", "distance", fN(tr.dist) + " км")
    );
  }
  c.append(m);
  return c;
}

function box(x, y) {
  const l = Math.min(drag.x, x), t = Math.min(drag.y, y), r = Math.max(drag.x, x), b = Math.max(drag.y, y), mq = $("marquee");
  mq.hidden = false;
  mq.style.left = l + "px";
  mq.style.top = t + "px";
  mq.style.width = r - l + "px";
  mq.style.height = b - t + "px";
  const next = drag.tog ? new Set(drag.base) : new Set();
  drag.grid.querySelectorAll("[data-date]").forEach((c) => {
    const q = c.getBoundingClientRect();
    if (!(l < q.right && r > q.left && t < q.bottom && b > q.top)) return;
    if (drag.tog && drag.base.has(c.dataset.date)) next.delete(c.dataset.date);
    else next.add(c.dataset.date);
  });
  sel = next;
  syncSel();
}

const stop = () => {
  if (!drag) return;
  clearTimeout(drag.tm);
  drag.grid.classList.remove("dragging");
  drag = null;
  $("marquee").hidden = true;
};

function bind(grid) {
  grid.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const touch = e.pointerType !== "mouse";
    drag = {
      grid,
      id: e.pointerId,
      on: !touch,
      x: e.clientX,
      y: e.clientY,
      mv: false,
      sc: false,
      tog: touch || e.ctrlKey || e.metaKey || e.shiftKey,
      base: new Set(sel),
      cell: e.target.closest("[data-date]"),
      tm: null
    };
    if (touch) {
      drag.tm = setTimeout(() => {
        if (!drag || drag.sc) return;
        drag.on = drag.mv = true;
        drag.grid.classList.add("dragging");
        try { drag.grid.setPointerCapture(drag.id); } catch {}
        box(drag.x, drag.y);
      }, 300);
    }
  });
}

window.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
  if (!drag.on) {
    if (d > 8) {
      drag.sc = true;
      clearTimeout(drag.tm);
    }
    return;
  }
  if (!drag.mv && d < 6) return;
  drag.mv = true;
  drag.grid.classList.add("dragging");
  box(e.clientX, e.clientY);
});

window.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  stop();
  if (d.mv || d.sc) return;
  const k = d.cell && d.cell.dataset ? d.cell.dataset.date : "";
  if (!k) sel.clear();
  else if (sel.has(k)) sel.delete(k);
  else sel.add(k);
  syncSel();
});

window.addEventListener("pointercancel", stop);
function openM() {
  if (!sel.size) return;
  updateCarSuggestions();
  const first = [...sel].sort()[0], m = $("fuelModal");
  const existing = trips[first];
  $("carInput").value = existing ? (existing.car || "") : (defaults.car || "");
  $("distanceInput").value = existing ? existing.dist : "";
  $("consumptionInput").value = existing ? existing.cons : (defaults.cons || "");
  preview();
  m.showModal ? m.showModal() : m.setAttribute("open", "");
}

const closeM = () => {
  const m = $("fuelModal");
  m.close ? m.close() : m.removeAttribute("open");
};

function render() {
  const y = cur.getFullYear(), m = cur.getMonth(), keys = [];
  if (view === "month") {
    $("title").textContent = MO[m] + " " + y;
    const head = el("div", "weekdays"), grid = el("div", "days-grid");
    WD.forEach((w) => head.append(el("div", "", w)));
    for (let i = 0; i < mon(new Date(y, m, 1)); i++) grid.append(el("div", "day empty"));
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const dt = new Date(y, m, d);
      keys.push(toK(dt));
      grid.append(cell(dt));
    }
    bind(grid);
    $("calendar").replaceChildren(head, grid);
  } else if (view === "week") {
    const s = new Date(cur), grid = el("div", "days-grid");
    s.setDate(cur.getDate() - mon(cur));
    for (let i = 0; i < 7; i++) {
      const dt = new Date(s);
      dt.setDate(s.getDate() + i);
      keys.push(toK(dt));
      grid.append(cell(dt));
    }
    $("title").textContent = keys[0] + " — " + keys[6];
    bind(grid);
    $("calendar").replaceChildren(grid);
  } else {
    $("title").textContent = y + " год";
    const wrap = el("div", "year-grid");
    for (let i = 0; i < 12; i++) {
      const b = el("div", "mini-month"), mini = el("div", "mini-days");
      b.append(el("strong", "", MO[i]));
      b.addEventListener("click", () => {
        cur = new Date(y, i, 1);
        setView("month");
      });
      for (let p = 0; p < mon(new Date(y, i, 1)); p++) mini.append(el("div"));
      for (let d = 1; d <= new Date(y, i + 1, 0).getDate(); d++) {
        const k = toK(new Date(y, i, d));
        keys.push(k);
        mini.append(el("div", trips[k] ? "mini-day filled" : "mini-day", String(d)));
      }
      b.append(mini);
      wrap.append(b);
    }
    $("calendar").replaceChildren(wrap);
  }
  const t = sum(keys);
  $("summary").textContent = "Дней: " + t.days + " · Пробег: " + fN(t.dist) + " км · Потрачено: " + fN(t.liters) + " л";
  syncSel();
}

const setView = (v) => {
  view = v;
  document.querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  render();
};

const step = (n) => {
  if (view === "month") cur.setMonth(cur.getMonth() + n);
  else if (view === "week") cur.setDate(cur.getDate() + 7 * n);
  else cur.setFullYear(cur.getFullYear() + n);
  render();
};

document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => setView(b.dataset.view)));
$("prevBtn").addEventListener("click", () => step(-1));
$("nextBtn").addEventListener("click", () => step(1));
$("openModalBtn").addEventListener("click", openM);
$("distanceInput").addEventListener("input", preview);
$("consumptionInput").addEventListener("input", preview);
$("unselectBtn").addEventListener("click", () => { sel.clear(); syncSel(); });
$("cancelBtn").addEventListener("click", closeM);

$("clearBtn").addEventListener("click", () => {
  sel.forEach((k) => delete trips[k]);
  save();
  sel.clear();
  closeM();
  render();
});

$("fuelForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const car = $("carInput").value.trim();
  const dist = Math.max(0, Number($("distanceInput").value) || 0);
  const cons = Math.max(0, Number($("consumptionInput").value) || 0);
  if (!dist || !cons) return alert("Укажите расстояние и средний расход больше 0.");
  sel.forEach((k) => { trips[k] = { car, dist, cons }; });
  defaults = { car, cons: String(cons) };
  save();
  sel.clear();
  closeM();
  render();
});

window.addEventListener("keydown", (e) => {
  if ($("fuelModal").hasAttribute("open")) return;
  if (e.key === "Enter" && sel.size) openM();
  if (e.key === "Escape" && sel.size) { sel.clear(); syncSel(); }
});

render();
