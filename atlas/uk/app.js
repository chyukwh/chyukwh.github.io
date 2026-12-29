"use strict";
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const icon = (n, size = 18) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  ICONS[n] +
  "</svg>";
const key = "travel-atlas.uk.1";
let db = { items: [], scores: {}, notes: {} },
  en = false,
  unavailable = false;
try {
  db = JSON.parse(localStorage.getItem(key)) || db;
  en = localStorage.getItem("atlas.lang") === "en";
} catch {
  unavailable = true;
}
const t = (cn, eng) => (en ? eng : cn),
  tr = (a) => t(a[0], a[1]);
const regions = {
  E: ["英格兰", "England"],
  W: ["威尔士", "Wales"],
  S: ["苏格兰", "Scotland"],
  N: ["北爱尔兰", "Northern Ireland"],
};
const types = [
  ["海岸与岛屿", "Coasts & islands", "waves", "#287bab"],
  ["山脉与高地", "Mountains", "mountain-snow", "#27745e"],
  ["城市", "Cities", "building-2", "#c56342"],
  ["乡村与小镇", "Villages", "house", "#bd8832"],
  ["自然景观", "Nature", "trees", "#678640"],
  ["历史与文化", "Heritage", "castle", "#82669c"],
  ["徒步路线", "Trails", "footprints", "#257f85"],
  ["特色体验", "Experiences", "ticket", "#ae5376"],
];
const topics = {
  sea: ["海岸与滨水", "Coast & waterfront"],
  walk: ["徒步", "Hiking"],
  cotswolds: ["Cotswolds", "Cotswolds", "科茨沃尔德"],
};
const priority = [
  ["高", "High"],
  ["中", "Medium"],
  ["低", "Low"],
];
const picks = [34, 43, 26, 2, 15, 19, 46, 42, 30, 16, 9, 13, 22, 37, 6, 48, 45];
let places,
  trips,
  filtered,
  view = "map",
  q = "",
  year = "",
  region = "",
  type = "",
  tag = "",
  order = "0",
  selected = "",
  showWishes = true;
const modal = $("dialog");
function notify(msg) {
  (modal.open ? modal : document.body).append($("#toast"));
  $("#toast").textContent = msg;
  $("#toast").classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => $("#toast").classList.remove("show"), 3500);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(db));
    unavailable = false;
  } catch {
    unavailable = true;
    notify(
      t(
        "无法保存到浏览器，请导出备份",
        "Storage unavailable. Export a backup.",
      ),
    );
  }
}
function refreshData() {
  const visited = db.items.filter((p) => p.date);
  places = [...PLACES, ...visited];
  trips = [
    ...TRIPS,
    ...(db.revisits || []),
    ...visited.map((p) => ({
      id: p.id,
      start: p.date,
      end: p.date,
      places: [p.id],
    })),
  ].sort((a, b) => a.start.localeCompare(b.start));
}
const byId = (id) =>
  places.find((p) => p.id == id) || db.items.find((p) => p.id == id);
const visits = (id) => trips.filter((r) => r.places.includes(id));
// Chinese aliases are for search only. Older backups may lack an English name.
const hasHan = (text) => /\p{Script=Han}/u.test(text ?? "");
const placeName = (p) => (p.en && !hasHan(p.en) ? p.en : "Unnamed place");
const title = (p) => esc(placeName(p));
const loc = (p) => regions[p.region][1];
// Keep personal text intact when displaying the English interface.
const hiddenText = (text) => en && hasHan(text);
const personalText = (text) =>
  hiddenText(text) ? "Available in ZH" : esc(text);
const placeDate = (r) =>
  r.start.replaceAll("-", ".") +
  (r.start === r.end ? "" : " – " + r.end.replaceAll("-", "."));
const years = () => [...new Set(trips.map((r) => r.start.slice(0, 4)))];
const color = (p) => types[p.type][3];
const glyph = (p) => types[p.type][2];
const btn = (act, ic, label, cls = "") =>
  `<button class="icon ${cls}" data-action="${act}" title="${label}" aria-label="${label}">${icon(ic)}</button>`;
const opts = (items, value) =>
  items
    .map(
      ([id, name]) =>
        `<option value="${id}" ${String(value) === String(id) ? "selected" : ""}>${esc(name)}</option>`,
    )
    .join("");
const regOpts = () => Object.entries(regions).map(([k, v]) => [k, v[1]]);
const catOpts = () => types.map((a, i) => [i, tr(a)]);
const yrOpts = (orderedYears = years().reverse()) => [
  ["", t("全部年份", "All years")],
  ...orderedYears.map((v) => [v, v]),
];
const dropdown = (id, ic, items, v) =>
  `<label class="select">${ic ? icon(ic, 16) : ""}<span>${esc(items.find((a) => a[0] == v)?.[1])}</span>${icon("chevron-down", 14)}<select aria-label="${esc(items[0][1])}" id="${id}">${opts(items, v)}</select></label>`;
const thumb = (p) =>
  CREDITS[p.id]
    ? `<img loading="lazy" alt="" src="assets/${p.id}.webp">`
    : `<span class="fallback" style="color:${color(p)}">${icon(glyph(p), 32)}</span>`;
function match(p) {
  return (
    (!region || region === p.region) &&
    (!type || +type === p.type) &&
    (!tag || p.tags.includes(tag)) &&
    [
      p.en,
      p.zh,
      ...regions[p.region],
      ...types[p.type].slice(0, 2),
      ...p.tags.flatMap((a) => topics[a]),
      p.id === 26 ? "Yr Wyddfa" : "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );
}
function filter() {
  filtered = places.filter(
    (p) =>
      match(p) && (!year || visits(p.id).some((r) => r.start.startsWith(year))),
  );
  const rank = (p) => (picks.includes(p.id) ? picks.indexOf(p.id) : 100);
  const latest = (p) => visits(p.id).at(-1).start;
  filtered.sort((a, b) =>
    order === "2"
      ? a.en.localeCompare(b.en)
      : order === "3"
        ? visits(b.id).length - visits(a.id).length || a.id - b.id
        : (order === "0" ? rank(a) - rank(b) : 0) ||
          latest(b).localeCompare(latest(a)),
  );
}
function header() {
  document.documentElement.lang = t("zh-CN", "en");
  document.title = "United Kingdom · Travel Atlas";
  const tabs = [
    ["map", "map", "足迹地图", "Map"],
    ["journal", "book-open", "旅行时间轴", "Journal"],
    ["stats", "chart-no-axes-column", "数据洞察", "Insights"],
    ["wish", "bookmark", "愿望清单", "Wishlist"],
  ];
  $("header").innerHTML =
    `<button class="brand" data-action="home"><img src="assets/compass.svg" alt="">Travel Atlas</button>
 <nav>${tabs.map(([id, ic, a, b]) => `<button data-view="${id}" aria-pressed="${id === view}">${icon(ic)}${t(a, b)}</button>`).join("")}</nav>
 <div class="end"><button data-action="lang" class="lang" aria-label="${t("切换至英文", "Switch to Chinese")}">${icon("globe", 17)}${t("EN", "ZH")}</button><i></i>${btn("settings", "settings", t("档案设置与备份", "Settings & backups"))}</div>`;
}
function sidebar() {
  $("#intro").innerHTML =
    `<div class="art"></div><div class="eyebrow">${t("旅行足迹", "TRAVEL ATLAS · UK")}</div><h1>United Kingdom</h1>
 <div class="metrics">${[
   [places.length, "目的地", "Places"],
   [trips.length, "次旅行", "Trips"],
   [new Set(places.map((p) => p.region)).size, "个地区", "Nations"],
 ]
   .map(([n, a, b]) => `<div><b>${n}</b>${t(a, b)}</div>`)
   .join("")}</div>`;
  $("#tools").innerHTML =
    `<div class="search">${icon("search", 19)}<input type="search" aria-label="${t("搜索", "Search")}" placeholder="${t("搜索地点、地区或标签…", "Search places, regions, tags…")}" value="${esc(q)}">${btn("filter", "sliders-horizontal", t("筛选", "Filter"), region || tag || type || year ? "active" : "")}</div>
 <div class="sub"><strong>${t("目的地", "Places")} <small id="num"></small></strong>${dropdown(
   "sort",
   "arrow-up-down",
   [
     [0, t("精选优先", "Highlights")],
     [1, t("最近到访", "Latest")],
     [2, t("名称排序", "Name")],
     [3, t("到访次数", "Visits")],
   ],
   order,
 )}</div>`;
  $(".search input").oninput = (e) => {
    q = e.target.value;
    selected = "";
    update(true);
  };
  $("#sort").onchange = (e) => {
    order = e.target.value;
    sidebar();
    update();
  };
}
function row(p) {
  return `<button class="row ${p.id == selected ? "chosen" : ""}" data-place="${p.id}">
 ${thumb(p)}<span class="summary"><b>${title(p)}</b>
 <span class="meta"><span style="color:${color(p)}">${icon(glyph(p), 14)}${tr(types[p.type])}</span><em>·</em>${loc(p)}</span></span>${icon("chevron-right", 17)}</button>`;
}
function update(fit = false) {
  filter();
  $("#num").textContent = filtered.length;
  $("#rows").innerHTML =
    filtered.map(row).join("") ||
    `<div class="empty">${t("没有符合条件的地点", "No matches")}<br><button class="link" data-action="reset">${t("清除筛选", "Clear filters")}</button></div>`;
  $("#rows").scrollTop = 0;
  if (fit) fitPlaces(filtered);
  markers();
}
function reset() {
  year = type = tag = region = q = selected = "";
}
function render() {
  refreshData();
  header();
  $("#page").hidden = view === "map";
  $("main").classList.toggle("reading", view !== "map");
  if (view === "map") {
    sidebar();
    mapUI();
    map.invalidateSize();
    update();
  } else {
    pages();
    $("#page").scrollTop = 0;
  }
}

// The relief is projected in Web Mercator, with no network tile requests.
const map = L.map("map", {
  attributionControl: false,
  zoomControl: false,
  zoomSnap: 0,
  zoomDelta: 0.65,
  zoomAnimation: false,
  maxZoom: 12,
  maxBounds: [
    [44.1, -23.9],
    [63.54, 15.46],
  ],
  maxBoundsViscosity: 1,
});
const relief = L.imageOverlay("assets/relief.webp", [
  [44.087585028, -23.90625],
  [63.54855223, 15.46875],
]).addTo(map);
const pins = L.layerGroup().addTo(map),
  labels = L.layerGroup().addTo(map);
const homeBounds = [
  [49.55, -8.85],
  [57.94, 1.3],
];
function home() {
  map.setMinZoom(2);
  map.fitBounds(homeBounds, { padding: [12, 12], animate: false });
  map.setMinZoom(
    Math.max(map.getBoundsZoom(relief.getBounds(), true), map.getZoom() - 0.86),
  );
}
home();
function fitPlaces(data) {
  if (!data.length || data.length === places.length) {
    home();
    return;
  }
  map.fitBounds(
    data.map((p) => p.point),
    { maxZoom: 8.7, padding: [55, 70], animate: false },
  );
}
function mapUI() {
  $("#filters").innerHTML =
    dropdown(
      "region",
      "map-pin",
      [["", t("全部地区", "All nations")], ...regOpts()],
      region,
    ) +
    dropdown("year", "calendar-days", yrOpts(), year) +
    (tag || year || type || region
      ? btn("reset", "x", t("清除筛选", "Clear filters"))
      : "");
  $("#year").onchange = (e) => {
    year = e.target.value;
    applyFilters();
  };
  $("#region").onchange = (e) => {
    region = e.target.value;
    applyFilters();
  };
  $("#controls").innerHTML =
    `<button data-action="center" class="north" title="${t("返回全图", "Recenter")}">N<svg viewBox="0 0 26 34" width="25" height="32"><path fill="#274c47" d="M13 1 2 32 13 25Z"/><path stroke="#274c47" stroke-width="1.3" fill="#fff" d="M13 3 24 32 13 25Z"/></svg></button>
 <div class="zoom">${btn("expand", document.body.classList.contains("wide") ? "minimize" : "maximize", t("切换大地图", "Expand / restore"))}${btn("center", "locate", t("返回全图", "Recenter"))}<div>${btn("in", "plus", t("放大", "Zoom in"))}${btn("out", "minus", t("缩小", "Zoom out"))}</div></div>`;
  $("#key").innerHTML = types
    .map(
      (a, i) =>
        `<button data-type="${i}" class="${type !== "" && +type !== i ? "dim" : ""}"><i style="background:${a[3]}"></i>${t(["海岸", "山地", "城市", "乡村", "自然", "历史", "徒步", "体验"][i], ["Coast", "Peaks", "City", "Village", "Nature", "History", "Trail", "Activity"][i])}</button>`,
    )
    .join("");
}
function applyFilters() {
  selected = "";
  sidebar();
  mapUI();
  update(true);
}
const geo = [
  [57.28, -4.18, "SCOTLAND", "country"],
  [52.82, -0.94, "ENGLAND", "country"],
  [52.4, -3.71, "WALES", "country"],
  [53.1, -8.6, "IRELAND", "country"],
  [54.53, -7.47, "NORTHERN<br>IRELAND", "country small"],
  [55.62, 1.6, "North Sea", "sea"],
  [53.65, -5.04, "Irish Sea", "sea"],
  [50.03, -0.25, "English Channel", "sea"],
  [50.49, -7.34, "Celtic Sea", "sea"],
  [55.93, -10.46, "Atlantic Ocean", "sea"],
  [48.98, 1.9, "FRANCE", "country"],
  [57.48, -4.23, "Inverness"],
  [57.15, -2.09, "Aberdeen"],
  [53.8, -1.55, "Leeds"],
  [53.35, -6.26, "Dublin"],
  [51.9, -8.47, "Cork"],
  [52.95, -1.15, "Nottingham"],
  [52.63, 1.3, "Norwich"],
  [50.38, -4.14, "Plymouth"],
  [51.75, -1.26, "Oxford"],
  [50.83, -0.14, "Brighton"],
  [54.89, -2.94, "Carlisle"],
  [51.45, -2.59, "Bristol"],
  [56.46, -2.97, "Dundee"],
  [52.2, 0.12, "Cambridge"],
  [54.27, -0.4, "Scarborough"],
  [53.27, -9.05, "Galway"],
  [51.05, 3.72, "Ghent"],
  [51.92, 4.48, "Rotterdam"],
];
function markers() {
  if (!$("#filters").children.length || view !== "map") return;
  pins.clearLayers();
  labels.clearLayers();
  const z = map.getZoom(),
    groups = [],
    project = (pt) => map.latLngToContainerPoint(pt);
  const items = filtered
    .slice()
    .sort((a, b) => Number(b.id == selected) - Number(a.id == selected));
  if (showWishes && !year)
    items.push(...db.items.filter((p) => !p.date && p.point && match(p)));
  for (const p of items) {
    const xy = project(p.point);
    const found = groups.find((g) => g.xy.distanceTo(xy) < (z < 6 ? 32 : 37));
    if (found) found.list.push(p);
    else groups.push({ p, xy, list: [p] });
  }
  const taken = groups.map(({ xy }) => [
    xy.x - 18,
    xy.y - 19,
    xy.x + 18,
    xy.y + 19,
  ]);
  const bounds = $("#stage").getBoundingClientRect();
  for (const selector of ["#filters", ".zoom", "#key", ".north", "#credits"]) {
    const rect = $(selector).getBoundingClientRect();
    if (rect.width)
      taken.push([
        rect.left - bounds.left - 3,
        rect.top - bounds.top - 3,
        rect.right - bounds.left + 3,
        rect.bottom - bounds.top + 3,
      ]);
  }
  function label(pt, name, cls, w, ox = 0, oy = 0, h = 18) {
    const { x, y } = project(pt),
      l = x + ox - w / 2,
      top = y + oy - h / 2;
    if (
      l < 3 ||
      top < 3 ||
      l + w > bounds.width - 3 ||
      top + h > bounds.height - 3
    )
      return false;
    if (
      taken.some(([a, b, c, d]) => l < c && l + w > a && top < d && top + h > b)
    )
      return false;
    taken.push([l, top, l + w, top + h]);
    L.marker(pt, {
      interactive: false,
      keyboard: false,
      icon: L.divIcon({
        className: "label " + cls,
        html: name,
        iconSize: [w, h],
        iconAnchor: [w / 2 - ox, h / 2 - oy],
      }),
    }).addTo(labels);
    return true;
  }
  for (const { p, list } of groups) {
    const n = list.length,
      plan = !visits(p.id).length;
    const html = `<span style="--c:${color(p)}" class="pin ${p.id == selected ? "focus" : ""} ${plan ? "plan" : ""}">${icon(plan ? "bookmark" : glyph(p), 18)}${n > 1 ? "<sup>" + n + "</sup>" : ""}</span>`;
    const marker = L.marker(p.point, {
      title: placeName(p),
      alt: placeName(p),
      icon: L.divIcon({ className: "pinbox", html, iconSize: [34, 34] }),
    }).addTo(pins);
    marker.getElement().dataset.marker = p.id;
    marker.getElement().setAttribute("aria-label", placeName(p));
    marker.bindTooltip(list.map((p) => title(p)).join(" · "), {
      direction: "top",
      offset: [0, -20],
    });
    marker.on("click", () => {
      if (n === 1) {
        plan ? editWish(p) : detail(p);
        return;
      }
      if (z >= 11.9) {
        openDialog(t("附近地点", "Nearby places"), list.map(row).join(""));
        return;
      }
      map.setView(p.point, Math.min(12, z + 1.6), { animate: false });
    });
  }
  for (const [lat, lng, name, cls] of geo.filter((a) => a[3])) {
    if (z > 8 && cls.includes("country")) continue;
    label(
      [lat, lng],
      name,
      cls,
      cls === "sea"
        ? name.length * 8
        : cls.includes("small")
          ? 80
          : name.length * 11,
      0,
      0,
      cls.includes("small") ? 34 : 18,
    );
  }
  for (const { p, list } of groups) {
    if (
      z < 7.1 &&
      !(
        [
          43, 41, 42, 19, 26, 11, 15, 9, 50, 8, 2, 34, 44, 17, 4, 46, 1, 6,
        ].includes(p.id) || items.length < 18
      )
    )
      continue;
    const name = title(p),
      w = Math.min(
        195,
        placeName(p).length * (bounds.width < 520 ? 6.4 : 7.5) + 11,
      ),
      sign = [17, 11, 26, 34, 42].includes(p.id) ? -1 : 1;
    if (!label(p.point, name, "town strong", w, sign * (w / 2 + 23), 2))
      label(p.point, name, "town strong", w, -sign * (w / 2 + 23), 2);
  }
  for (const [lat, lng, s, cls] of geo.filter((a) => !a[3]))
    label([lat, lng], "· " + s, "town", s.length * 6.4 + 10);
}
map.on("moveend", markers);
new ResizeObserver(() => {
  if (view === "map" && $("#stage").clientWidth) {
    map.invalidateSize();
    if (!selected && !year && !region && !q && !type && !tag) home();
    markers();
  }
}).observe($("#stage"));
function filterForm() {
  openDialog(
    t("筛选地点", "Filter places"),
    `<form id="filterForm">
 ${field("region", t("地区", "Nation"), [["", t("全部地区", "All nations")], ...regOpts()], region)}
 ${field("year", t("年份", "Year"), yrOpts(), year)}
 ${field("type", t("分类", "Category"), [["", t("全部分类", "All categories")], ...catOpts()], type)}
 ${field("tag", t("主题", "Theme"), [["", t("全部主题", "All themes")], ...Object.entries(topics).map(([k, v]) => [k, tr(v)])], tag)}
 <div class="actions"><button type="button" data-action="reset">${t("重置", "Reset")}</button><button class="primary">${t("应用筛选", "Apply")}</button></div></form>`,
  );
  $("#filterForm").onsubmit = (e) => {
    e.preventDefault();
    ({ region, year, type, tag } = Object.fromEntries(new FormData(e.target)));
    modal.close();
    applyFilters();
  };
}
function field(name, label, items, value) {
  return `<label>${label}<select name="${name}">${opts(items, value)}</select></label>`;
}
function openDialog(name, body) {
  document.body.append($("#toast"));
  modal.innerHTML = `<div class="modalhead"><h2>${name}</h2>${btn("close", "x", t("关闭", "Close"))}</div><div class="body">${body}</div>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
function source(p) {
  const c = CREDITS[p.id];
  return !c
    ? ""
    : `<a rel="noopener noreferrer" target="_blank" href="${esc(c[0])}">${en && c[1] === "瑞丽江的河水" ? "Ruilijiang de Heshui" : esc(c[1])}</a> · <a rel="noopener noreferrer" target="_blank" href="${esc(c[3])}">${esc(c[2])}</a>`;
}

// Integer arithmetic preserves zero scores and rounds once at the very end.
function evaluate(id, kind) {
  const input = db.scores[id] || [];
  let weight = 0,
    sum = 0;
  RUBRIC[kind].forEach(([, , w], i) => {
    if (Number.isInteger(input[i])) {
      weight += w;
      sum += input[i] * w;
    }
  });
  const score =
    weight >= 60 ? Math.floor((sum * 20 + weight) / (2 * weight)) / 10 : null;
  const grade =
    score === null
      ? ""
      : [
          [95, "S+"],
          [90, "S"],
          [85, "A+"],
          [80, "A"],
          [75, "B+"],
          [70, "B"],
          [60, "C"],
          [50, "D"],
          [0, "E"],
        ].find(([v]) => score >= v)[1];
  return { weight, score, grade };
}
function badge(id, kind) {
  const { weight, score, grade } = evaluate(id, kind);
  return (
    (score === null ? t("未评分", "Unrated") : score.toFixed(1) + " " + grade) +
    (weight ? " · " + weight + "%" : "") +
    (weight >= 60 && weight < 80 ? t(" 暂定", " Provisional") : "")
  );
}
function detail(p) {
  if (!visits(p.id).length) {
    editWish(p);
    return;
  }
  selected = p.id;
  if (view === "map") {
    map.panTo(p.point, { animate: false });
    markers();
    all("#rows .row").forEach((r) =>
      r.classList.toggle("chosen", r.dataset.place == p.id),
    );
  }
  openDialog(
    title(p),
    `<div class="subtitle">${loc(p)}</div>
 ${CREDITS[p.id] ? `<figure>${thumb(p)}<figcaption>${t("地点配图", "Illustrative photo")} · ${source(p)}</figcaption></figure>` : ""}
 <div class="tags">${[tr(types[p.type]), ...p.tags.map((k) => tr(topics[k]))].map((s) => "<span>" + s + "</span>").join("")}</div>
 ${p.note ? "<blockquote>" + tr(p.note) + "</blockquote>" : ""}
 <button class="score" data-score="${p.id}">${icon("star")}${t("目的地评分", "Destination")}<b>${badge(p.id, p.type)}</b>${icon("pencil", 15)}</button>
 <h3>${t("旅行记录", "Trips")} · ${visits(p.id).length}</h3>
 ${visits(p.id)
   .reverse()
   .map(
     (r) => `<article><strong>${placeDate(r)}</strong>
 <p>${tripLinks(r)}</p>${db.notes[p.id + "-" + r.id] ? '<p class="note">' + personalText(db.notes[p.id + "-" + r.id]) + "</p>" : ""}
 <button class="score" data-score="${p.id}-${r.id}">${icon("notebook-pen")}${t("体验与日记", "Visit & diary")}<b>${badge(p.id + "-" + r.id, 8)}</b>${icon("pencil", 15)}</button></article>`,
   )
   .join("")}
 <button class="link" data-action="revisit">${icon("plus", 16)}${t("记录一次重访", "Log another visit")}</button>
 <p class="fine">${t("日期为整趟旅行的记录范围。地图使用近似地标位置。", "Dates cover the whole trip. The map uses approximate landmarks.")}</p>
 ${view !== "map" ? `<button class="primary" data-locate="${p.id}">${icon("map-pin")}${t("在地图中查看", "Show on map")}</button>` : ""}`,
  );
}
function revisit() {
  const p = byId(selected);
  const now = new Date();
  const max = new Date(+now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  openDialog(
    title(p),
    `<form id="again"><label>${t("重访日期", "Revisit date")}<input name="date" required type="date" max="${max}"></label>
 <p class="fine">${t("将作为一次独立行程保存在本机。", "Saved as a separate trip in this browser.")}</p>
 <div class="actions"><button type="button" data-place="${p.id}">${t("返回", "Back")}</button><button class="primary">${t("保存到本机", "Save locally")}</button></div></form>`,
  );
  $("#again").onsubmit = (e) => {
    e.preventDefault();
    const date = new FormData(e.target).get("date");
    if (
      visits(p.id).some(
        (r) => r.start.length === 10 && date >= r.start && date <= r.end,
      )
    )
      return notify(t("这天已有相关行程", "Already visited on this date"));
    (db.revisits ??= []).push({
      id: Date.now(),
      start: date,
      end: date,
      places: [p.id],
    });
    save();
    render();
    detail(p);
  };
}
function scoreForm(id) {
  const [pid, rid] = id.split("-"),
    p = byId(pid),
    kind = rid ? 8 : p.type;
  openDialog(
    title(p) +
      " · " +
      (rid ? t("当次体验", "Visit") : t("目的地评分", "Destination")),
    `<p class="fine">${rid ? placeDate(trips.find((r) => r.id == rid)) + " · " : ""}${t("分项填 0–100 整数，未知留空。覆盖率 60% 起生成分数，80% 起可参与同类排名。", "Use integers from 0 to 100. Leave unknowns blank. A score requires 60% coverage and ranking requires 80%.")}</p>
 <form id="scoreForm">${RUBRIC[kind].map(([zh, eng, w], i) => `<label class="criterion">${t(zh, eng)} <small>${w}%</small><input type="number" min="0" max="100" step="1" placeholder="N/A" value="${db.scores[id]?.[i] ?? ""}"></label>`).join("")}
 ${
   rid
     ? hiddenText(db.notes[id])
       ? "<p>Switch to ZH to read or edit this diary entry.</p>"
       : `<label>${t("私人日记", "Private diary")}<textarea maxlength="6000" rows="3">${esc(db.notes[id])}</textarea></label>`
     : field(
         "return",
         t("愿意再去吗", "Would you return?"),
         [
           ["", t("尚未决定", "Undecided")],
           ["yes", t("愿意", "Yes")],
           ["no", t("不愿意", "No")],
         ],
         db.intent?.[id],
       )
 }
 <div class="actions"><button data-place="${pid}" type="button">${t("返回", "Back")}</button><button class="primary">${t("保存到本机", "Save locally")}</button></div></form>`,
  );
  $("#scoreForm").onsubmit = (e) => {
    e.preventDefault();
    db.scores[id] = all("#scoreForm input").map((i) =>
      i.value === "" ? null : i.valueAsNumber,
    );
    if (rid) {
      if ($("#scoreForm textarea"))
        db.notes[id] = $("#scoreForm textarea").value.trim();
    } else (db.intent ??= {})[id] = new FormData(e.target).get("return");
    save();
    if (view !== "map") pages();
    detail(p);
  };
}
const tripLinks = (r) =>
  r.places
    .map(
      (i) =>
        `<button class="link" data-place="${i}">${title(byId(i))}</button>`,
    )
    .join(" <em>·</em> ");
let journalYear = "",
  statRegion = "",
  statType = "0";
function pages() {
  const titles = {
    journal: ["旅行时间轴", "Travel journal"],
    stats: ["数据洞察", "Travel insights"],
    wish: ["愿望清单", "Wishlist"],
  };
  $("#page").innerHTML =
    `<div class="wrap"><div class="eyebrow">UNITED KINGDOM</div><div class="pagehead"><h1>${tr(titles[view])}</h1>
 ${view === "wish" ? `<button data-action="add" class="primary">${icon("plus")}${t("添加地点", "Add a place")}</button>` : view === "journal" ? dropdown("journalYear", "calendar-days", yrOpts(years()), journalYear) : ""}</div><div id="content"></div></div>`;
  if (view === "journal") {
    $("#journalYear").onchange = (e) => {
      journalYear = e.target.value;
      pages();
    };
    $("#content").innerHTML = years()
      .filter((y) => !journalYear || journalYear === y)
      .map((y) => {
        const group = trips.filter((r) => r.start.startsWith(y));
        return `<section class="year"><h2>${y}<small>${group.length} ${t("次旅行", "trips")}</small></h2><div>${group
          .map((r) => {
            const cover = byId(r.places.find((i) => CREDITS[i]) || r.places[0]);
            const notes = r.places
              .map((i) => db.notes[i + "-" + r.id])
              .filter(Boolean);
            return `<article><button data-place="${cover.id}">${thumb(cover)}</button><div><small>${placeDate(r)}</small><h3>${tripLinks(r)}</h3>${notes.map((n) => '<p class="note">' + personalText(n) + "</p>").join("")}</div></article>`;
          })
          .join("")}</div></section>`;
      })
      .join("");
  } else if (view === "stats") stats();
  else {
    const planned = db.items
      .filter((p) => !p.date)
      .sort((a, b) => a.priority - b.priority);
    $("#content").innerHTML =
      `<p class="fine">${t("仅保存在本机浏览器，可在设置中导出。", "Stored in this browser only. Export a backup in Settings.")}</p>
  ${
    planned.length
      ? planned
          .map(
            (
              p,
            ) => `<article class="wish"><div><h3>${title(p)}</h3>${loc(p)} · ${tr(priority[p.priority])} · ${personalText(p.season)}<p>${personalText(p.why)}</p></div>
  <button class="link" data-edit="${p.id}">${t("编辑 / 记为到访", "Edit / mark visited")}${icon("chevron-right")}</button></article>`,
          )
          .join("")
      : `<div class="empty">${icon("bookmark", 36)}<h3>${t("还没有计划中的地点", "No places planned yet")}</h3>${t("收藏想去的地方，记下季节和出发的理由。", "Save a place, the best season and why you want to go.")}</div>`
  }`;
  }
}
function stats() {
  const counts = years()
    .map((y) => {
      const group = trips.filter((r) => r.start.startsWith(y));
      const seen = new Set(
        trips.filter((r) => r.start.slice(0, 4) < y).flatMap((r) => r.places),
      );
      const fresh = new Set(
        group.flatMap((r) => r.places).filter((i) => !seen.has(i)),
      );
      return [y, group.length, fresh.size];
    });
  const bar = (label, value, max, col) =>
    `<div class="bar"><span>${label}</span><div><i style="background:${col};width:${(100 * value) / max}%"></i></div><b>${value}</b></div>`;
  const max = Math.max(...counts.flatMap((r) => r.slice(1)));
  const distribution = catOpts()
    .map(([k, v]) => [
      v,
      places.filter((p) => p.type === k).length,
      types[k][3],
    ])
    .sort((a, b) => b[1] - a[1]);
  const ranking = places
    .filter(
      (p) => p.type == statType && (!statRegion || p.region === statRegion),
    )
    .map((p) => ({ p, ...evaluate(p.id, p.type) }))
    .filter((s) => s.weight >= 80)
    .sort((a, b) => b.score - a.score);
  $("#content").innerHTML =
    `<div class="insights"><section><h2>${t("行程与新足迹", "Trips & new places")}</h2>
 ${counts.map(([y, n, m]) => "<h3>" + y + "</h3>" + bar(t("行程", "Trips"), n, max, "#267165") + bar(t("首次到访", "New places"), m, max, "#d49552")).join("")}
 <p class="fine">${t("按记录归组估算行程，每个地点仅在首次出现的年份计入新增。", "Trip groupings are estimates. Places count as new in the first year on record.")}</p></section>
 <section><h2>${t("目的地类型", "Destination mix")}</h2>${distribution.map(([v, n, c]) => bar(v, n, distribution[0][1], c)).join("")}
 <p class="fine">${t("按主分类去重。海岸与滨水主题跨分类共", "Unique places by primary category. Coast and waterfront tags across categories — ")}${places.filter((p) => p.tags.includes("sea")).length}${t(" 条。", " places.")}</p></section></div>
 <div class="ranking"><h2>${t("同类目的地排名", "Destination rankings")}</h2>${dropdown("statType", "star", catOpts(), statType)}${dropdown("statRegion", "map-pin", [["", "United Kingdom"], ...regOpts()], statRegion)}</div>
 ${ranking.length ? ranking.map(({ p, score, weight, grade }) => `<button class="score" data-place="${p.id}">#${ranking.findIndex((x) => x.score === score) + 1}　${title(p)}<b>${score.toFixed(1)} ${grade} · ${weight}%</b></button>`).join("") : `<p>${t("这个分类暂无覆盖率达到 80% 的评分。可从地点详情开始打分。", "No ratings with at least 80% coverage here yet. Rate a place from its details.")}</p>`}`;
  $("#statType").onchange = (e) => {
    statType = e.target.value;
    stats();
  };
  $("#statRegion").onchange = (e) => {
    statRegion = e.target.value;
    stats();
  };
}

function editWish(p = {}) {
  const input = (key, label, value = "", props = "") =>
    hiddenText(value)
      ? `<label>${label}<input value="Available in ZH" disabled></label>`
      : `<label>${label}<input name="${key}" value="${esc(value)}" ${props}></label>`;
  const today = new Date(),
    local = new Date(+today - today.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  openDialog(
    p.id ? title(p) : t("添加地点", "Add a place"),
    `<form id="wishForm">
 ${input("en", t("英文地名", "English name"), hasHan(p.en) ? "" : p.en, 'maxlength="100" required')}
 <div class="pair">${field("region", t("地区", "Nation"), regOpts(), p.region)}${field("type", t("分类", "Category"), catOpts(), p.type)}</div>
 <div class="pair">${field(
   "priority",
   t("优先级", "Priority"),
   priority.map((a, i) => [i, tr(a)]),
   p.priority ?? 1,
 )}${input("season", t("推荐季节", "Best season"), p.season)}</div>
 ${input("why", t("想去的理由", "Why visit"), p.why)}
 <p class="fine">${t("地图定位可选，请使用公共地标的近似坐标。记为到访时需要坐标。", "Optional map position. Use approximate public landmarks. Required when logging a visit.")}</p>
 <div class="pair">${input("lat", t("纬度", "Latitude"), p.point?.[0], 'type="number" step="any" min="49" max="61"')}${input("lon", t("经度", "Longitude"), p.point?.[1], 'type="number" step="any" min="-9" max="2.5"')}</div>
 ${input("date", t("实际到访日期（留空保留愿望）", "Visit date (blank to keep on wishlist)"), "", 'type="date" max="' + local + '"')}
 <div class="actions">${p.id ? btn("remove", "trash-2", t("移除", "Remove")) : ""}<button class="primary">${t("保存到本机", "Save locally")}</button></div></form>`,
  );
  if (p.id)
    $('[data-action="remove"]').onclick = () => {
      if (confirm(t("移除这条愿望？", "Remove this wish?"))) {
        db.items = db.items.filter((a) => a.id !== p.id);
        save();
        modal.close();
        render();
      }
    };
  $("#wishForm").onsubmit = (e) => {
    e.preventDefault();
    const o = Object.fromEntries(new FormData(e.target));
    o.season ??= p.season;
    o.why ??= p.why;
    o.en = o.en.trim();
    if (!o.en || hasHan(o.en))
      return notify(t("请填写英文地名", "Enter a place name in English"));
    if ((o.date || o.lat || o.lon) && (!o.lat || !o.lon))
      return notify(t("请填写一对坐标", "Enter both coordinates"));
    if (
      [...PLACES, ...db.items].some(
        (a) => p.id !== a.id && a.en.toLowerCase() === o.en.toLowerCase(),
      )
    )
      return notify(t("档案中已有这个地点", "Place already in atlas"));
    const item = {
      ...o,
      zh: p.zh || o.en,
      id: p.id || Date.now(),
      type: +o.type,
      priority: +o.priority,
      tags: [],
      point: o.lat ? [+o.lat, +o.lon] : null,
    };
    db.items = db.items.filter((a) => a.id !== item.id).concat(item);
    save();
    modal.close();
    if (item.date) {
      view = "map";
      reset();
      selected = item.id;
    }
    render();
    if (item.date) detail(item);
  };
}
function settings() {
  openDialog(
    t("档案设置", "Atlas settings"),
    `<h3>${t("个人旅行档案 · UK", "Personal Travel Atlas · UK")}</h3>
 <p>${t("按历史记录归组，路线与独立地点分别收录，重访只计一个目的地。底图与配图均存放在站内。", "Grouped from historic records. Routes and landmarks have separate entries and repeat visits count as one place. Map and imagery are bundled locally.")}</p>
 <p class="fine">${t("日记、评分与新增地点仅在此浏览器保存。清理浏览器或更换设备前请备份。导入会替换本机补充记录。", "Notes, scores and added places stay in this browser. Back up before clearing storage or switching devices. Import replaces local edits.")}</p>
 ${unavailable ? t("当前浏览器无法保存", "Browser storage unavailable") : ""}
 <div class="actions"><button data-action="export" class="primary">${icon("download")}${t("导出备份", "Export")}</button><button data-action="import">${icon("upload")}${t("导入备份", "Import")}</button><input hidden id="file" type="file" accept=".json"></div>
 <label class="check"><input type="checkbox" id="showWishes" ${showWishes ? "checked" : ""}>${t("地图显示已定位愿望", "Show mapped wishes")}</label>
 <button class="link" data-action="sources">${t("地图与图片来源", "Map and photo credits")}${icon("chevron-right")}</button>`,
  );
  $("#showWishes").onchange = (e) => {
    showWishes = e.target.checked;
    markers();
  };
  $("#file").onchange = async (e) => {
    if (!e.target.files[0]) return;
    try {
      const { version, data } = JSON.parse(await e.target.files[0].text());
      const validPoint = (a) =>
        Array.isArray(a) &&
        a.length === 2 &&
        a.every(Number.isFinite) &&
        a[0] >= 49 &&
        a[0] <= 61 &&
        a[1] >= -9 &&
        a[1] <= 2.5;
      const isDate = (v) =>
        typeof v === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(v) &&
        new Date(v).toISOString().slice(0, 10) === v;
      const record = (v) =>
        v !== null && typeof v === "object" && !Array.isArray(v);
      if (
        version !== 1 ||
        !record(data.scores) ||
        !record(data.notes) ||
        (data.intent !== undefined && !record(data.intent)) ||
        !Array.isArray(data.items) ||
        !data.items.every(
          (a) =>
            Number.isSafeInteger(a.id) &&
            a.id > 50 &&
            Object.hasOwn(regions, a.region) &&
            Number.isInteger(a.type) &&
            types[a.type] &&
            priority[a.priority] &&
            typeof a.en === "string" &&
            typeof a.zh === "string" &&
            Array.isArray(a.tags) &&
            !a.tags.length &&
            (!a.date || isDate(a.date)) &&
            ((!a.point && !a.date) || validPoint(a.point)),
        ) ||
        !Array.isArray(data.revisits || []) ||
        !(data.revisits || []).every(
          (r) =>
            Number.isSafeInteger(r.id) &&
            isDate(r.start) &&
            r.start === r.end &&
            Array.isArray(r.places) &&
            r.places.length === 1 &&
            [...PLACES, ...data.items.filter((a) => a.date)].some(
              (p) => p.id === r.places[0],
            ),
        ) ||
        !Object.values(data.scores).every(
          (s) =>
            Array.isArray(s) &&
            s.every(
              (x) => x === null || (Number.isInteger(x) && x >= 0 && x <= 100),
            ),
        ) ||
        new Set([...data.items, ...(data.revisits || [])].map((a) => a.id))
          .size !==
          data.items.length + (data.revisits || []).length ||
        !Object.values(data.notes).every((s) => typeof s === "string")
      )
        throw Error();
      if (
        confirm(
          t(
            "用备份替换本机补充记录？",
            "Replace local edits with this backup?",
          ),
        )
      ) {
        db = data;
        save();
        modal.close();
        reset();
        journalYear = "";
        render();
      }
    } catch {
      notify(t("备份格式不正确", "Invalid backup"));
    }
  };
}
function sources() {
  openDialog(
    t("地图与配图", "Map & image credits"),
    `<p>Leaflet · Natural Earth · Mapzen Terrain Tiles (<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noreferrer">sources</a>) · Lucide · Manrope · Newsreader</p>
 <p class="fine">UK terrain © Environment Agency copyright and/or database right 2015. All rights reserved. Europe terrain produced using Copernicus data and information funded by the European Union – EU-DEM layers. Norway © Kartverket. GMTED2010 and SRTM courtesy of the U.S. Geological Survey. ETOPO1 courtesy of NOAA.</p>
 <p>${t("以下均为维基共享资源的地点配图，经缩放、转码和裁切，沿用原许可。并非个人实拍。", "Illustrative Wikimedia Commons images, resized, converted and cropped under their original licenses. These are not personal photos.")}</p>
 ${PLACES.filter((p) => CREDITS[p.id])
   .map((p) => `<p>${title(p)} · ${source(p)}</p>`)
   .join("")}`,
  );
}
const actions = {
  revisit,
  home: () => {
    reset();
    view = "map";
    render();
    home();
  },
  lang: () => {
    en = !en;
    if (hiddenText(q)) q = "";
    $("#toast").classList.remove("show");
    try {
      localStorage.setItem("atlas.lang", en ? "en" : "zh");
    } catch {}
    render();
  },
  center: () => {
    selected = "";
    home();
    markers();
  },
  expand: () => {
    document.body.classList.toggle("wide");
    mapUI();
  },
  in: () => map.zoomIn(),
  out: () => map.zoomOut(),
  close: () => modal.close(),
  filter: filterForm,
  settings,
  sources,
  reset: () => {
    modal.close();
    reset();
    applyFilters();
  },
  add: () => editWish(),
  export: () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, data: db }, null, 2)], {
        type: "application/json",
      }),
    );
    a.download =
      "atlas-private-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  import: () => $("#file").click(),
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.view) {
    view = d.view;
    document.body.classList.remove("wide");
    render();
  } else if (d.place) detail(byId(d.place));
  else if (d.action) actions[d.action]?.();
  else if (d.edit) editWish(byId(d.edit));
  else if (d.score) scoreForm(d.score);
  else if (d.type != null) {
    type = type === d.type ? "" : d.type;
    applyFilters();
  } else if (d.locate) {
    modal.close();
    reset();
    view = "map";
    selected = +d.locate;
    render();
    map.setView(byId(selected).point, 8.4);
    markers();
  }
});
$("#rows").addEventListener("mouseover", (e) => {
  const r = e.target.closest(".row");
  if (!r) return;
  all(".pinbox").forEach((m) =>
    m.classList.toggle("lit", m.dataset.marker === r.dataset.place),
  );
});
$("#rows").addEventListener("mouseleave", () =>
  all(".lit").forEach((m) => m.classList.remove("lit")),
);
render();
