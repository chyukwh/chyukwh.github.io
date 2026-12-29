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
const picks = [19, 43, 26, 34, 15, 46, 2, 42, 30, 16, 9, 13, 22, 37, 6, 48, 45];
let places,
  trips,
  filtered,
  view = location.hash === "#journal" ? "journal" : "map",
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
const thumb = (p) => {
  const shot = personalAlbum.best(p);
  if (shot)
    return `<img loading="lazy" alt="" src="${personalAlbum.src(shot, true)}">`;
  return CREDITS[p.id]
    ? `<img loading="lazy" alt="" src="assets/${p.id}.webp">`
    : `<span class="fallback" style="color:${color(p)}">${icon(glyph(p), 32)}</span>`;
};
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
const globe = `<svg viewBox="0 0 40 40" width="34" height="34" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><g transform="rotate(28 20 20)"><circle cx="20" cy="20" r="18"/><ellipse cx="20" cy="20" rx="9" ry="18"/><path d="M2 20h36M5 10q15 7 30 0M5 30q15-7 30 0"/></g></svg>`;
function header() {
  document.body.classList.toggle("atlas", view === "map");
  document.documentElement.lang = t("zh-CN", "en");
  document.title = "United Kingdom · Travel Atlas";
  const tabs = [
    ["map", "map", "足迹地图", "Map"],
    ["journal", "book-open", "旅行时间轴", "Journal"],
    ["stats", "chart-no-axes-column", "数据洞察", "Insights"],
    ["wish", "bookmark", "愿望清单", "Wishlist"],
  ];
  $("header").innerHTML =
    `<button class="brand" data-action="home">${globe}Travel Atlas</button>
 <nav>${tabs.map(([id, ic, a, b]) => `<button data-view="${id}" aria-pressed="${id === view}">${icon(ic)}${t(a, b)}</button>`).join("")}</nav>
 <div class="end">${view === "map" ? btn("browse", "search", t("搜索目的地", "Search places")) : ""}<button data-action="lang" class="lang" aria-label="${t("切换至英文", "Switch to Chinese")}">${icon("globe", 17)}${t("EN", "ZH")}</button><i></i>${btn("settings", "settings", t("档案设置与备份", "Settings & backups"))}</div>`;
}
function toggleBrowse(open) {
  $("#browse").hidden = !open;
  $("#intro").hidden = open;
  document.body.classList.remove("wide");
  if (open) $(".search input").focus({ preventScroll: true });
  else if (view === "map")
    requestAnimationFrame(() => {
      map.invalidateSize();
      markers();
    });
}
function cover(p, r) {
  const shot = personalAlbum.best(p, r);
  if (shot) return personalAlbum.src(shot);
  const file = CREDITS[p.id] ? "full-" + p.id : "relief";
  return `assets/${file}.webp`;
}
// Width / height of the actual cover, including a public illustration when needed.
function coverRatio(p, r) {
  return PHOTO_RATIOS[cover(p, r).slice(7, -5)] || 4 / 3;
}
const currentVisit = (p) =>
  visits(p.id).find((r) => view === "map" && r.start.startsWith(year)) ||
  visits(p.id)[0];
const summary = (p, r) =>
  p.note
    ? tr(p.note)
    : r.places.length > 1
      ? r.places.map((id) => title(byId(id))).join(" · ")
      : loc(p) + " · " + tr(types[p.type]);
const isFiltered = () => Boolean(q || year || type || region || tag);
function arrows(kind) {
  return `<div class="arrows"><button data-${kind}="-1" aria-label="${t("上一站", "Previous")}">${icon("arrow-left", 21)}</button><button data-${kind}="1" aria-label="${t("下一站", "Next")}">${icon("arrow-right", 21)}</button></div>`;
}
function feature() {
  const p = filtered.find((p) => p.id == selected) || filtered[0];
  selected = p?.id || "";
  const r = p && currentVisit(p);
  const range = years();
  $("#intro").innerHTML = `
 <div class="over"><i></i> 01 &nbsp; / &nbsp; ${range[0]} — ${range.at(-1)}</div>
 <h1>United <br>Kingdom<span>.</span></h1>
 <div class="metrics"><button data-action="browse">${places.length} ${t("个目的地", "places")}</button><em>/</em><button data-view="journal">${trips.length} ${t("次旅行", "trips")}</button><em>/</em><button data-action="filter">${new Set(places.map((p) => p.region)).size} ${t("个地区", "nations")}</button></div>
 <div id="story">${
   p
     ? `<div class="step"><span>${t("旅行手记", "JOURNAL")} &nbsp; / &nbsp; ${placeDate(r)}</span>${filtered.length > 1 ? arrows("step") : ""}</div>
 <button class="photo ${coverRatio(p, r) < 1 ? "vertical" : coverRatio(p, r) > 2 ? "panorama" : ""}" data-place="${p.id}">
 <img src="${cover(p, r)}" alt=""><span class="mapCopy"><strong>${title(p)}&nbsp;↗</strong><span>${summary(p, r)}</span></span></button>`
     : `<p>${t("没有符合条件的目的地", "No matching destinations")}</p>`
 }</div>
 <div class="quick"><button data-action="browse">${icon("list", 16)}${isFiltered() ? t("筛选结果", "Matches") + " · " + filtered.length : t("全部目的地", "All places")}</button>
 ${isFiltered() ? `<button data-action="reset">${t("清除筛选", "Clear filters")}${icon("x", 14)}</button>` : ""}
 <button data-action="filter">${icon("sliders-horizontal", 15)}${t("筛选", "Filters")}</button></div>`;
}
function sidebar() {
  $("#tools").innerHTML =
    `<div class="browsetop"><h2>${t("地点索引", "Place index")}</h2>${btn("dismiss", "x", t("返回地图", "Back to map"))}</div><div class="search">${icon("search", 19)}<input type="search" aria-label="${t("搜索", "Search")}" placeholder="${t("搜索地点、地区或标签…", "Search places, regions, tags…")}" value="${esc(q)}">${btn("filter", "sliders-horizontal", t("筛选", "Filter"), region || tag || type || year ? "active" : "")}</div>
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
  feature();
  $("#num").textContent = filtered.length;
  $("#rows").innerHTML =
    filtered.map(row).join("") ||
    `<div class="empty">${t("没有符合条件的地点", "No matches")}<br><button class="link" data-action="reset">${t("清除筛选", "Clear filters")}</button></div>`;
  $("#rows").scrollTop = 0;
  const clear = $("#filters [data-action=reset]");
  if (clear) clear.hidden = !isFiltered();
  if (fit) fitPlaces(filtered);
  markers();
}
function reset() {
  year = type = tag = region = q = selected = "";
}
function render() {
  refreshData();
  header();
  $("#journalPage").hidden = view !== "journal";
  $("#page").hidden = view === "map" || view === "journal";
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
// Reserve the left side of the desktop map for the journal cover or the index.
function padding() {
  const w = map.getSize().x;
  return window.innerWidth > 800 && !document.body.classList.contains("wide")
    ? Math.max(320, w * 0.31)
    : 0;
}
function frame(bounds, zoom, margin) {
  map.fitBounds(bounds, {
    maxZoom: zoom,
    paddingTopLeft: [padding() + margin, margin],
    paddingBottomRight: [margin, margin],
    animate: false,
  });
}
function home() {
  map.setMinZoom(2);
  frame(
    [
      [49.5, -9.3],
      [58.35, 1.9],
    ],
    9,
    12,
  );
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
  frame(
    data.map((p) => p.point),
    8.7,
    48,
  );
}
function focusPlace(p, z = map.getZoom()) {
  const offset = L.point(padding() / 2, 0);
  map.setView(map.unproject(map.project(p.point, z).subtract(offset), z), z, {
    animate: false,
  });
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
    btn("reset", "x", t("清除筛选", "Clear filters"));
  $("#year").onchange = (e) => {
    year = e.target.value;
    applyFilters();
  };
  $("#region").onchange = (e) => {
    region = e.target.value;
    applyFilters();
  };
  $("#controls").innerHTML =
    `<button data-action="center" class="north" title="${t("返回全图", "Recenter")}">N<svg viewBox="0 0 30 48" width="26"><path fill="currentColor" d="M15 0 9 24 15 20Z M15 48 21 24 15 28Z"/><path stroke="currentColor" fill="none" d="M15 1 21 24 15 47 9 24Z"/></svg></button>
 <div class="zoom">${btn("expand", document.body.classList.contains("wide") ? "minimize" : "maximize", t("切换大地图", "Expand / restore"))}${btn("center", "locate", t("返回全图", "Recenter"))}${btn("in", "plus", t("放大", "Zoom in"))}${btn("out", "minus", t("缩小", "Zoom out"))}</div>`;
}
function applyFilters() {
  selected = "";
  sidebar();
  mapUI();
  update(true);
}
// Reference labels only appear when zooming into a region.
const geo = [
  [57.48, -4.23, "Inverness"],
  [57.15, -2.09, "Aberdeen"],
  [53.8, -1.55, "Leeds"],
  [53.35, -6.26, "Dublin"],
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
];
function markers() {
  if (!filtered || view !== "map") return;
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
    const found = groups.find((g) => g.xy.distanceTo(xy) < (z < 6 ? 18 : 16));
    if (found) found.list.push(p);
    else groups.push({ p, xy, list: [p] });
  }
  const taken = groups.map(({ xy }) => [
    xy.x - 10,
    xy.y - 11,
    xy.x + 10,
    xy.y + 11,
  ]);
  const bounds = $("#stage").getBoundingClientRect();
  if (padding()) taken.push([0, 0, padding() + 25, bounds.height]);
  for (const selector of [".zoom", ".north", "#credits"]) {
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
    const active = p.id == selected;
    const html = `<span class="pin ${active ? "focus" : ""} ${plan ? "plan" : ""}">${plan ? icon("bookmark", 12) : ""}</span>`;
    const marker = L.marker(p.point, {
      title: placeName(p),
      alt: placeName(p),
      zIndexOffset: active ? 1200 : 0,
      icon: L.divIcon({ className: "pinbox", html, iconSize: [20, 20] }),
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
      openDialog(t("附近地点", "Nearby places"), list.map(row).join(""));
    });
  }
  for (const { p, list } of groups) {
    if (
      p.id != selected &&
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
      sign = [15, 17, 11, 26, 34, 41, 42, 8].includes(p.id) ? -1 : 1;
    const active = p.id == selected;
    const offset = w / 2 + (active ? 26 : 14);
    const draw = (x, y) => {
      const shown = label(
        p.point,
        name,
        active ? "highlight" : "strong",
        w,
        x,
        y,
        active ? 30 : 18,
      );
      // Keep displaced labels connected to the selected place on small screens.
      if (shown && active && y) {
        const end = map.containerPointToLatLng(project(p.point).add([x, y]));
        L.polyline([p.point, end], {
          color: "#694c40",
          weight: 1.3,
          opacity: 0.8,
          interactive: false,
        }).addTo(labels);
      }
      return shown;
    };
    if (!draw(sign * offset, 0) && !draw(-sign * offset, 0) && active) {
      for (const y of [-32, 32, -56, 56])
        if (draw(0, y) || draw(offset, y) || draw(-offset, y)) break;
    }
  }
  if (z > 7.3)
    for (const [lat, lng, s] of geo)
      label([lat, lng], "· " + s, "town", s.length * 6.4 + 10);
}
map.on("moveend", markers);
new ResizeObserver(() => {
  if (view === "map" && $("#stage").clientWidth) {
    map.invalidateSize();
    fitPlaces(filtered || places);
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
  modal.classList.remove("cinema");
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
function galleryPlaces(p) {
  const pool =
    view === "map" && filtered.some((x) => x.id === p.id) ? filtered : places;
  const sequence = [43, 19, 26, 34, 15, 46];
  const rank = (x) =>
    sequence.includes(x.id) ? sequence.indexOf(x.id) : Infinity;
  return pool.slice().sort((a, b) => rank(a) - rank(b));
}
function gallery(p) {
  const ordered = galleryPlaces(p);
  const i = ordered.findIndex((x) => x.id === p.id);
  const start = Math.max(0, Math.min(i - 2, ordered.length - 6));
  const strip = ordered.slice(start, start + 6);
  const pad = (n) => String(n).padStart(2, "0");
  const r = currentVisit(p);
  const personal = personalAlbum.match(p);
  const own = personalAlbum.best(p, r);
  return `<div class="wall" style="--ratio:${coverRatio(p, r)}">
    ${own ? `<button data-action="album" aria-label="${t("全屏查看照片", "View full photograph")}">` : ""}
    <img src="${cover(p, r)}" alt="${title(p)}">
    ${own ? "</button>" : ""}
  </div>
 <div class="filmbar"><span>${globe}Travel Atlas</span>${btn("close", "x", t("关闭", "Close"))}</div>
 <div class="caption">
 <div class="over"><i></i>${loc(p).toUpperCase()} &nbsp; / &nbsp; ${placeDate(r)}</div>
 <h2 class="${placeName(p).length > 18 ? "long" : ""}">${title(p)}</h2>
 <p>${summary(p, r)}</p>
 ${personal.length ? `<button class="albumAccess" data-action="album">${icon("camera", 16)} ${t("摄影集", "Photographs")} · ${personal.length}</button>` : ""}
 <button class="read" data-action="read">${t("查看旅行手记", "Open travel journal")}　↘</button></div>
 <div class="reel">
 <div class="counter">${pad(i + 1)}<i></i>${pad(ordered.length)}</div>
 <div class="strip">${strip.map((x) => `<button data-place="${x.id}" title="${title(x)}" aria-label="${title(x)}" aria-current="${x.id === p.id}">${thumb(x)}</button>`).join("")}</div>
 ${ordered.length > 1 ? arrows("film") : ""}
 </div>
 <div class="byline">${own ? t("个人摄影", "Personal photograph") : CREDITS[p.id] ? t("网络配图", "Wikimedia Commons") + " · " + source(p) : t("地形示意图", "Relief map") + " · Natural Earth · Mapzen"}</div>`;
}
function stepPlace(step, film) {
  const p = byId(film ? modal.dataset.id : selected);
  const list = film ? galleryPlaces(p) : filtered;
  if (!list.length) return;
  const i = list.findIndex((x) => x.id === p?.id);
  const target = list[(i + step + list.length) % list.length];
  if (film) detail(target);
  else {
    selected = target.id;
    feature();
    const xy = map.latLngToContainerPoint(target.point);
    if (
      xy.x < padding() + 32 ||
      xy.y < 40 ||
      xy.x > map.getSize().x - 40 ||
      xy.y > map.getSize().y - 40
    )
      focusPlace(target);
    markers();
  }
}
function detail(p, read = false) {
  if (!visits(p.id).length) {
    editWish(p);
    return;
  }
  modal.dataset.id = p.id;
  if (view === "map" && filtered.some((x) => x.id === p.id)) {
    selected = p.id;
    feature();
    const point = map.latLngToContainerPoint(p.point);
    if (point.x < padding() + 32 || !map.getBounds().contains(p.point))
      focusPlace(p);
    markers();
    all("#rows .row").forEach((r) =>
      r.classList.toggle("chosen", r.dataset.place == p.id),
    );
  }
  document.body.append($("#toast"));
  modal.classList.add("cinema");
  modal.innerHTML = `<section class="film">${gallery(p)}</section>
 <section id="entry" class="body" tabindex="-1">
 <div class="entryhead"><h2>${title(p)}</h2>${btn("top", "chevron-left", t("返回封面", "Back to photo"))}</div>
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
 ${view !== "map" ? `<button class="primary" data-locate="${p.id}">${icon("map-pin")}${t("在地图中查看", "Show on map")}</button>` : ""}
 </section>`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = read ? $(".film").offsetHeight : 0;
  if (read) $("#entry").focus({ preventScroll: true });
  else $(".filmbar .icon").focus({ preventScroll: true });
}
function revisit() {
  const p = byId(modal.dataset.id);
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
    detail(p, true);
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
    detail(p, true);
  };
}
const tripLinks = (r) =>
  r.places
    .map(
      (i) =>
        `<button class="link" data-place="${i}">${title(byId(i))}</button>`,
    )
    .join(" <em>·</em> ");
let statRegion = "",
  statType = "0";
let journal;
function pages() {
  if (view === "journal") {
    journal ??= createJournal($("#journalPage"));
    journal.refresh();
    return;
  }
  const titles = {
    stats: ["数据洞察", "Travel insights"],
    wish: ["愿望清单", "Wishlist"],
  };
  $("#page").innerHTML =
    `<div class="wrap"><div class="eyebrow">UNITED KINGDOM</div><div class="pagehead"><h1>${tr(titles[view])}</h1>
 ${view === "wish" ? `<button data-action="add" class="primary">${icon("plus")}${t("添加地点", "Add a place")}</button>` : ""}</div><div id="content"></div></div>`;
  if (view === "stats") stats();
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
  const counts = years().map((y) => {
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
    if (item.date) {
      toggleBrowse(false);
      detail(item);
    }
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
        journal?.reset();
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
 <p>${t("个人摄影来自我的英国旅行。公开照片已移除拍摄设备和 GPS 元数据，日期与地名保留在旅行记录中。", "I took the personal photographs on my UK travels. Camera and GPS metadata have been removed. The journal retains dates and place names.")}</p>
 <p>${t("以下均为维基共享资源的地点配图，经缩放、转码和裁切，沿用原许可。并非个人实拍。", "Illustrative Wikimedia Commons images, resized, converted and cropped under their original licenses. These are not personal photos.")}</p>
 ${PLACES.filter((p) => CREDITS[p.id])
   .map((p) => `<p>${title(p)} · ${source(p)}</p>`)
   .join("")}`,
  );
}
const actions = {
  album: () => {
    const p = byId(modal.dataset.id);
    personalAlbum.open(
      personalAlbum.match(p),
      personalAlbum.best(p, currentVisit(p)),
    );
  },
  revisit,
  home: () => {
    reset();
    view = "map";
    toggleBrowse(false);
    render();
    home();
  },
  browse: () => toggleBrowse($("#browse").hidden),
  dismiss: () => toggleBrowse(false),
  read: () => {
    $("#entry").focus({ preventScroll: true });
    modal.scrollTo({
      top: $(".film").offsetHeight,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  },
  top: () =>
    modal.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    }),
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
    fitPlaces(filtered);
    markers();
  },
  expand: () => {
    document.body.classList.toggle("wide");
    mapUI();
    map.invalidateSize();
    fitPlaces(filtered);
    markers();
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
  } else if (d.step) stepPlace(+d.step, false);
  else if (d.film) stepPlace(+d.film, true);
  else if (d.place) detail(byId(d.place));
  else if (d.action) actions[d.action]?.();
  else if (d.edit) editWish(byId(d.edit));
  else if (d.score) scoreForm(d.score);
  else if (d.locate) {
    modal.close();
    reset();
    view = "map";
    selected = +d.locate;
    render();
    toggleBrowse(false);
    focusPlace(byId(selected), 8.4);
    markers();
  }
});
document.addEventListener("keydown", (e) => {
  if (modal.open) {
    if (
      modal.classList.contains("cinema") &&
      modal.scrollTop < 20 &&
      ["ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      e.preventDefault();
      stepPlace(e.key === "ArrowLeft" ? -1 : 1, true);
    }
    return;
  }
  if (e.key === "Escape" && view === "map") toggleBrowse(false);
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
