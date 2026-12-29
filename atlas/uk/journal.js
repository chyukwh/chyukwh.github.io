// Styles and Leaflet controls are isolated from the main atlas and its place reader.
function createJournal(host) {
  "use strict";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<link rel="stylesheet" href="assets/leaflet.css">
  <link rel="stylesheet" href="journal.css">
  <div class="journal a">
    <section class="headline"></section>
    <section id="bar"></section>
    <main><aside id="rail" hidden></aside><div id="chapters"></div></main>
    <footer></footer>
    <dialog aria-labelledby="modalTitle"></dialog>
  </div>`;
  const $ = (selector) => root.querySelector(selector),
    $$ = (selector) => [...root.querySelectorAll(selector)];
  const shell = $(".journal");
  const asset = "assets/";
  const arrow =
    '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12"/></svg>';
  const gridIcon =
    '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 1h5.5v5.5H1zM9.5 1H15v5.5H9.5zM1 9.5h5.5V15H1zM9.5 9.5H15V15H9.5z"/></svg>';
  let compact = false,
    reverse = false,
    region = "",
    isMap = false;
  const nations = Object.fromEntries(regOpts());
  const pad = (n) => String(n).padStart(2, "0");
  const uniq = (list) => [...new Set(list)];
  const yearOf = (r) => r.start.slice(0, 4);
  const format = (d) => d.replaceAll("-", ".");
  const range = (r) =>
    format(r.start) + (r.start === r.end ? "" : " — " + format(r.end));
  const days = (r) =>
    r.start.length === 10 && r.end.length === 10
      ? Math.round((Date.parse(r.end) - Date.parse(r.start)) / 86400000) + 1
      : 0;
  const duration = (r) =>
    days(r)
      ? t(days(r) + " 天", days(r) === 1 ? "1 day" : days(r) + " days")
      : t("按月记录", "Month only");
  let placeById, records, byId, firstVisit, volumes;
  function refreshData() {
    placeById = new Map(places.map((p) => [p.id, p]));
    records = trips.map((r) => ({
      ...r,
      points: r.places.map((id) => placeById.get(id)),
    }));
    volumes = uniq(records.map(yearOf));
    byId = new Map(records.map((r) => [r.id, r]));
    firstVisit = new Map();
    for (const r of records)
      for (const p of r.points)
        if (!firstVisit.has(p.id)) firstVisit.set(p.id, r.id);
  }
  // Only the local edition supplies day groups. Never infer an order from array position.
  const observed = typeof JOURNAL_DAYS === "undefined" ? {} : JOURNAL_DAYS;
  const ordered = (r) => JOURNAL_ORDER[r.id] || null;
  const dated = (r) => r.start.length === 10 && observed[r.id];
  const journeyLabel = (r) =>
    ordered(r)
      ? t("到访顺序", "Visit order")
      : dated(r)
        ? t("按记录日期", "By recorded date")
        : t("同行程地点", "Places in this trip");
  const nation = (r) =>
    uniq(r.points.map((p) => nations[p.region])).join(" / ");
  const countPlaces = (list) => new Set(list.flatMap((r) => r.places)).size;
  const counts = (list) =>
    t(
      list.length + " 趟旅行",
      "" + list.length + (list.length === 1 ? " trip" : " trips"),
    ) +
    "　/　" +
    t(
      countPlaces(list) + " 个目的地",
      countPlaces(list) + (countPlaces(list) === 1 ? " place" : " places"),
    );
  function note(p, r) {
    const entry = db.notes[p.id + "-" + r.id];
    if (entry) return hiddenText(entry) ? "Available in ZH" : entry;
    return p.note && firstVisit.get(p.id) === r.id ? tr(p.note) : "";
  }
  const name = title;
  const kind = (p) => t(...types[p.type]);
  const fullName = (r) => r.points.map(placeName).join(" · ");
  const btn = (action, ic, label) =>
    `<button data-do="${action}" class="sq" title="${label}" aria-label="${label}">${icon(ic, 18)}</button>`;
  const photo = (p, large = true, eager = false, r = null) => {
    const own = personalAlbum.best(p, r);
    if (!own && !CREDITS[p.id])
      return `<span class="unpictured">${icon(glyph(p), 32)}<small>${t("暂无配图", "No image")}</small></span>`;
    const src = own
      ? personalAlbum.src(own, !large)
      : asset + (large ? "full-" : "") + p.id + ".webp";
    return `<img src="${src}" alt="${name(p)}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
  };
  let shown = [],
    groups = [],
    activeYear = "",
    focusId = null;
  function groupBy(list, key) {
    const sorted = new Map();
    for (const entry of list) {
      const k = key(entry);
      if (!sorted.has(k)) sorted.set(k, []);
      sorted.get(k).push(entry);
    }
    return sorted;
  }
  function buildGroups() {
    const selected = records.filter(
      (r) => !region || r.points.some((p) => p.region === region),
    );
    shown = reverse ? selected.reverse() : selected;
    groups = Array.from(groupBy(shown, yearOf), ([y, list]) => ({ y, list }));
  }
  function top() {
    const lo = records[0].start,
      hi = records.reduce((latest, r) => (r.end > latest ? r.end : latest), "");
    $(".headline").innerHTML =
      `<div><div class="kicker">UNITED KINGDOM　 /　 ${t("旅行时间轴", "TRAVEL TIMELINE")}</div>
 <h1>Travel <i>Chronicle</i></h1></div>
 <div class="totals"><div class="mono">${format(lo)} — ${format(hi)}</div><div><b>${records.length}</b> ${t("趟旅行", "trips")} <em></em> <b>${countPlaces(records)}</b> ${t("个目的地", "places")}</div><button data-do="library">${icon("camera", 15)} ${t("摄影集", "Photographs")} · ${ATLAS_SHOTS.length}</button></div>`;
    $("#bar").innerHTML =
      `<div id="years">${groups.map((g) => `<button data-year="${g.y}">${g.y}</button>`).join("")}</div>
 <div class="filters">
 <label>${icon("map-pin")}<select id="region" aria-label="${t("地区", "Region")}"><option value="">${t("全部地区", "All regions")}</option>${Object.entries(
   nations,
 )
   .map(
     ([k, v]) =>
       `<option ${region === k ? "selected" : ""} value="${k}">${v}</option>`,
   )
   .join("")}</select>${icon("chevron-down", 13)}</label>
 <button data-do="sort">${icon("arrow-up-down")}${reverse ? t("最新在前", "Newest first") : t("最早在前", "Oldest first")}</button></div>
 <div id="modes"><button aria-pressed="${!compact}" title="${t("沉浸", "Editorial")}" data-mode="large">${gridIcon}<span>${t("沉浸", "Editorial")}</span></button><button aria-pressed="${compact}" title="${t("紧凑", "Compact")}" data-mode="small">${icon("list")}<span>${t("紧凑", "Compact")}</span></button><button data-do="geo" class="geo" aria-pressed="${isMap}" title="${t("行程地图", "Journey map")}">${icon("map", 16)}<span>${t("行程地图", "Journey map")}</span></button></div>`;
    $("#region").onchange = (e) => {
      region = e.target.value;
      focusId = null;
      activeYear = "";
      render();
      host.scrollTo(0, 0);
      watch();
    };
    $("footer").innerHTML =
      `<div>${region ? t("包含所选地区的完整行程", "Whole trips including the selected region") + " · " : ""}${counts(shown)}</div><button data-do="sources">${t("地图与配图来源", "Map & image credits")}</button><button data-do="up">${t("回到顶部", "Back to top")} ↑</button>`;
  }
  function chapter({ y, list }) {
    return `<div class="chapter"><div class="chapno mono">${t("卷", "VOL.")} ${pad(volumes.indexOf(y) + 1)}</div><h2>${y}</h2><div class="rule"></div><small>${counts(list)}</small></div>`;
  }
  const field = (r) =>
    `<div class="meta"><span>${icon("map-pin", 14)}${nation(r)}</span><span>${icon("clock-3", 14)}${duration(r)}</span><span>${icon(glyph(r.points[0]), 14)}${uniq(r.points.map(kind)).join(" / ")}</span></div>`;
  function mosaic(r, large = true, limit = 3) {
    const pics = r.points.slice(0, limit);
    const ratios = pics.map((p) => coverRatio(p, r));
    // In a three-photo spread, the right column contains two full frames stacked vertically.
    const [a, b, c] = ratios;
    const right = c ? (b * c) / (b + c) : b;
    const columns = right ? a + "fr " + right + "fr" : "1fr";
    const layout =
      "n" +
      pics.length +
      (pics.length === 2 && a + b > 2.55 ? " widePair" : "");
    return `<div class="mosaic ${layout}" style="--columns:${columns};--rows:${c ? c + "fr " + b + "fr" : "auto"};--ratio:${a + (right || 0)}">
    ${pics.map((p, k) => `<div style="--frame:${ratios[k]}">${photo(p, large, r === shown[0] && k === 0, r)}${k === pics.length - 1 && r.points.length > limit ? `<b>+${r.points.length - limit}</b>` : ""}</div>`).join("")}</div>`;
  }
  function placeList(r) {
    const order = ordered(r);
    if (dated(r) && !compact) {
      const first = new Map();
      for (const [day, ids] of dated(r))
        for (const id of ids) if (!first.has(id)) first.set(id, day);
      return (
        '<div class="dateset">' +
        Array.from(
          groupBy([...first], (item) => item[1]),
          ([day, entries]) =>
            "<div><time>" +
            day +
            "</time><div>" +
            entries
              .map(([id]) => "<span>" + name(placeById.get(id)) + "</span>")
              .join("") +
            "</div></div>",
        ).join("") +
        "</div>"
      );
    }
    return `<div class="nodes ${order ? "ordered" : ""}">${(order || r.places).map((id, i) => `<span>${order && i ? icon("arrow-right", 15) : ""}${name(placeById.get(id))}</span>`).join("")}</div>`;
  }
  function excerpt(r) {
    const src = r.points.find((p) => note(p, r));
    const line = src
      ? (r.points.length > 1 ? placeName(src) + " · " : "") + note(src, r)
      : "";
    return line ? `<p class="excerpt">${esc(line)}</p>` : "";
  }
  function firstLabel(r) {
    return dated(r) && !compact
      ? t("本次首次记录", "First recorded on this trip")
      : journeyLabel(r);
  }
  function article(r, style) {
    const many = r.points.length > 1,
      p = r.points[0];
    const portrait = coverRatio(p, r) < 1;
    return `<article class="story ${many ? "spread" : style} ${portrait ? "vertical" : ""}" data-trip="${r.id}">
 ${mosaic(r)}
 <div class="copy"><div class="stamp">${range(r)}</div>
 ${many ? `<h3>${nation(r)}</h3><div class="setlabel">${firstLabel(r)} · ${r.points.length}</div>${placeList(r)}` : `<h3>${name(p)}</h3>`}
 ${field(r)}${excerpt(r)}</div>
 <button class="stretch" data-open="${r.id}" aria-label="${esc(fullName(r))}"><span>${arrow}</span></button></article>`;
  }
  function editorial(list) {
    let pieces = [],
      i = 0,
      pattern = 0;
    while (i < list.length) {
      const r = list[i++];
      if (r.points.length > 1) {
        pieces.push(article(r, ""));
        continue;
      }
      const pair = list[i]?.points.length === 1;
      if (!pair) {
        pieces.push(article(r, "solo"));
        continue;
      }
      const next = list[i++];
      const leftRatio = coverRatio(r.points[0], r),
        rightRatio = coverRatio(next.points[0], next);
      const similar = Math.abs(leftRatio - rightRatio) < 0.12;
      const alt = similar ? pattern++ % 2 : leftRatio < rightRatio;
      // Give portraits narrower columns so both photographs have the same height.
      const columns = similar
        ? alt
          ? "1fr 1.18fr"
          : "1.18fr 1fr"
        : leftRatio + "fr " + rightRatio + "fr";
      pieces.push(
        `<div class="pair ${similar ? "stagger" : ""}" style="--pair:${columns}">${article(r, alt ? "side" : "lead")}${article(next, alt ? "lead" : "side")}</div>`,
      );
    }
    return pieces.join("");
  }
  function compactRow(r) {
    return `<article class="line" data-trip="${r.id}"><div class="stamp">${range(r)}</div>${mosaic(r, false, 2)}<div class="linecopy">
 ${r.points.length === 1 ? `<h3>${name(r.points[0])}</h3>` : `<div class="setlabel">${firstLabel(r)} · ${r.points.length}</div>${placeList(r)}`}
 ${field(r)}</div><button class="stretch" data-open="${r.id}" aria-label="${esc(fullName(r))}"><span>${arrow}</span></button></article>`;
  }

  function exploreRow(r) {
    const p = r.points[0],
      many = r.points.length > 1;
    return `<article class="explore" data-trip="${r.id}">
 <button data-map="${r.id}" title="${t("在地图定位", "Locate on the map")}">${mosaic(r, !compact)}
 <div class="explorecopy"><div class="stamp">${range(r)}　/　${duration(r)}</div>
 <h3>${many ? nation(r) : name(p)}</h3>
 ${many ? `<div class="setlabel">${firstLabel(r)} · ${r.points.length}</div>${placeList(r)}` : `<div class="kind">${nation(r)}　·　${kind(p)}</div>`}
 ${!compact ? excerpt(r) : ""}</div></button>
 <button data-open="${r.id}" class="openlink" aria-label="${t("打开手记", "Read journal")}">${arrow}</button></article>`;
  }
  function makeRail() {
    const rail = $("#rail");
    rail.hidden = !isMap;
    if (isMap) {
      if (!$("#map")) {
        rail.innerHTML =
          '<div id="map"></div><div id="mapTools"></div><div id="key"></div><div id="mapFoot"></div>';
        initMap();
      }
      $("#mapTools").innerHTML =
        btn("plus", "plus", t("放大", "Zoom in")) +
        btn("minus", "minus", t("缩小", "Zoom out")) +
        btn("fit", "locate", t("年度全图", "Show year"));
      $("#mapFoot").innerHTML =
        `<button data-do="sources">Natural Earth · Mapzen · Leaflet</button>`;
    }
  }
  let map, markers, currentPin;
  function initMap() {
    map = L.map($("#map"), {
      attributionControl: false,
      zoomControl: false,
      scrollWheelZoom: false,
      zoomSnap: 0,
      zoomAnimation: false,
      minZoom: 4,
      maxZoom: 10,
      maxBounds: [
        [44.09, -23.9],
        [63.54, 15.46],
      ],
    });
    L.imageOverlay(asset + "relief.webp", [
      [44.087585, -23.90625],
      [63.54855, 15.46875],
    ]).addTo(map);
    markers = L.layerGroup().addTo(map);
    map.setView([53.7, -3.8], 6);
    map.on("moveend", drawPins);
  }
  function mapTrips() {
    return focusId
      ? [byId.get(focusId)]
      : (groups.find((g) => g.y === activeYear) || groups[0]).list;
  }
  function updateMap() {
    if (!isMap || !map) return;
    const list = mapTrips(),
      pts = uniq(list.flatMap((r) => r.points));
    const r = focusId ? byId.get(focusId) : null;
    const mapH = map.getSize().y;
    const mobile = mapH < 370;
    $("#key").innerHTML =
      `<div><b>${r ? range(r) : activeYear + "　/　" + t("年度足迹", "Year overview")}</b>
 <span>${r ? (r.points.length === 1 ? name(r.points[0]) : journeyLabel(r) + " · " + r.points.length) : counts(list)}</span></div>${r ? `<button data-do="fit">${t("全图", "Overview")}</button>` : ""}`;
    map.fitBounds(
      pts.map((p) => p.point),
      {
        maxZoom: pts.length === 1 ? 7.1 : 8.1,
        paddingTopLeft: [26, mobile ? 20 : 38],
        paddingBottomRight: [56, mobile ? 58 : 108],
        animate: false,
      },
    );
    drawPins();
  }
  function drawPins() {
    if (!isMap || !map || !activeYear) return;
    markers.clearLayers();
    const list = mapTrips(),
      r = focusId ? byId.get(focusId) : null,
      ids = uniq(list.flatMap((x) => x.places));
    const orderedIds = r && ordered(r);
    const size = map.getSize(),
      project = (p) => map.latLngToContainerPoint(p.point);
    const buckets = [];
    for (const id of ids) {
      const p = placeById.get(id),
        pt = project(p),
        b = buckets.find((b) => b.pt.distanceTo(pt) < 23);
      if (b) b.members.push(p);
      else buckets.push({ pt, members: [p] });
    }
    const rects = buckets.map((b) => [
      b.pt.x - 11,
      b.pt.y - 11,
      b.pt.x + 11,
      b.pt.y + 11,
    ]);
    rects.push([size.x - 62, 0, size.x, 155]);
    for (const { pt, members } of buckets) {
      const p = members[0],
        multi = members.length > 1,
        suffix = orderedIds ? orderedIds.indexOf(p.id) + 1 : "";
      const small = size.y < 370;
      const textWidth =
        (placeName(p).length + (multi ? 3 : 0)) * (small ? 5.5 : 6.6) + 14;
      let pos = "",
        image = false;
      const pinTrip =
        r ||
        list.find((x) => x.places.includes(p.id) && personalAlbum.best(p, x)) ||
        list.find((x) => x.places.includes(p.id));
      for (const withPhoto of (CREDITS[p.id] ||
        personalAlbum.best(p, pinTrip)) &&
      !small
        ? [true, false]
        : [false]) {
        const width = textWidth + (withPhoto ? 52 : 0),
          h = withPhoto ? 25 : 11;
        for (const side of [1, -1]) {
          const left = pt.x + (side > 0 ? 16 : -width - 16),
            y = pt.y;
          if (
            left < 4 ||
            left + width > size.x ||
            y < h ||
            y > size.y - (small ? 44 : 88) ||
            rects.some(
              ([a, b, c, d]) =>
                left < c && left + width > a && y - h < d && y + h > b,
            )
          )
            continue;
          rects.push([left, y - h, left + width, y + h]);
          pos = side > 0 ? "east" : "west";
          image = withPhoto;
          break;
        }
        if (pos) break;
      }
      const text = multi ? members.map(name).join(" · ") : name(p);
      const html = `<i class="${multi || suffix ? "num" : ""}">${multi ? members.length : suffix}</i>${pos ? `<span class="${pos}${image ? " withImage" : ""}">${image ? photo(p, false, false, pinTrip) : ""}${name(p)}${multi ? " +" + (members.length - 1) : ""}</span>` : ""}`;
      const marker = L.marker(p.point, {
        title: text,
        icon: L.divIcon({
          className: "pin " + (r ? "selected" : ""),
          html,
          iconSize: [24, 24],
        }),
      }).addTo(markers);
      marker.getElement().setAttribute("aria-label", text);
      marker.bindTooltip(text, { direction: "top", offset: [0, -10] });
      marker.on("click", () => {
        const hits = list.filter((trip) =>
          trip.places.some((k) => members.some((m) => m.id === k)),
        );
        if (r && !multi) {
          openTrip(r.id, p.id);
          return;
        }
        if (hits.length === 1 && !r) {
          locate(hits[0].id, true);
          return;
        }
        const buttons = hits.flatMap((x) =>
          members
            .filter((m) => x.places.includes(m.id))
            .map(
              (m) =>
                `<button class="mapHit" data-open="${x.id}" data-point="${m.id}">${name(m)} <small>${range(x)}</small> ${arrow}</button>`,
            ),
        );
        present(
          `<div class="sources"><h2 id="modalTitle">${t("地点与行程", "Places & trips")}</h2>${buttons.join("")}</div>`,
        );
      });
    }
  }
  function locate(id, jump = false) {
    const r = byId.get(id);
    if (jump) scrollToNode($('[data-trip="' + id + '"]'));
    focusId = id;
    activeYear = yearOf(r);
    if (currentPin) currentPin.classList.remove("focused");
    currentPin = $('[data-trip="' + id + '"]');
    currentPin.classList.add("focused");
    updateMap();
    highlight();
  }
  function overview() {
    focusId = null;
    currentPin?.classList.remove("focused");
    currentPin = null;
    updateMap();
  }
  let barHeight = 0,
    sections = [];
  function highlight() {
    for (const b of $$("[data-year]"))
      b.setAttribute("aria-current", b.dataset.year === activeYear);
    const btn = $("#years [aria-current=true]"),
      years = $("#years");
    if (btn)
      years.scrollLeft =
        btn.offsetLeft -
        years.offsetLeft -
        (years.clientWidth - btn.offsetWidth) / 2;
  }
  function measure() {
    barHeight = $("#bar").offsetHeight;
    shell.style.setProperty("--bar", barHeight + "px");
    if (isMap) {
      map.invalidateSize({ pan: false });
      updateMap();
    }
  }
  function offset() {
    return (
      barHeight +
      (isMap &&
      getComputedStyle($("#rail")).position === "sticky" &&
      innerWidth <= 800
        ? $("#rail").offsetHeight
        : 0) +
      8
    );
  }
  function scrollToNode(el) {
    if (!el) return;
    host.scrollTo({
      top:
        host.scrollTop +
        el.getBoundingClientRect().top -
        host.getBoundingClientRect().top -
        offset(),
      behavior: "instant",
    });
  }
  function jumpYear(y) {
    activeYear = y;
    if (isMap) overview();
    scrollToNode($("#y" + y));
    highlight();
  }
  function watch() {
    const limit = host.getBoundingClientRect().top + offset() + 35;
    const end =
      host.scrollTop > 0 &&
      host.scrollTop + host.clientHeight >= host.scrollHeight - 2;
    let index = 0;
    if (end) index = sections.length - 1;
    else {
      let low = 0,
        high = sections.length - 1;
      while (low <= high) {
        const mid = (low + high) >> 1;
        if (sections[mid].getBoundingClientRect().top <= limit) {
          index = mid;
          low = mid + 1;
        } else high = mid - 1;
      }
    }
    const section = sections[index];
    if (!section) return;
    const y = section.dataset.chapter;
    if (y === activeYear) return;
    activeYear = y;
    highlight();
    if (isMap) overview();
  }
  let tick;
  host.addEventListener(
    "scroll",
    () => {
      if (!tick)
        tick = requestAnimationFrame(() => {
          tick = null;
          watch();
        });
    },
    { passive: true },
  );
  new ResizeObserver(() => {
    if (!host.hidden) {
      measure();
      watch();
    }
  }).observe(host);
  for (const link of $$("link"))
    link.onload = () => {
      if (!host.hidden) measure();
    };
  function render() {
    buildGroups();
    shell.className =
      "journal " + (isMap ? "b" : "a") + (compact ? " compact" : "");
    activeYear = groups.some((g) => g.y === activeYear)
      ? activeYear
      : groups[0].y;
    if (focusId && !shown.includes(byId.get(focusId))) focusId = null;
    top();
    $("#chapters").innerHTML = groups
      .map(
        (
          g,
        ) => `<section class="chapterBlock" id="y${g.y}" data-chapter="${g.y}">${chapter(g)}
 ${isMap ? g.list.map(exploreRow).join("") : compact ? g.list.map(compactRow).join("") : editorial(g.list)}</section>`,
      )
      .join("");
    sections = $$(".chapterBlock");
    makeRail();
    measure();
    highlight();
    if (focusId && isMap) {
      currentPin = $('[data-trip="' + focusId + '"]');
      currentPin.classList.add("focused");
    }
  }

  const modal = $("dialog");
  let opened = null,
    picture = null;
  function present(contents) {
    modal.innerHTML = btn("close", "x", t("关闭", "Close")) + contents;
    if (!modal.open) modal.showModal();
    host.classList.add("locked");
    modal.scrollTop = 0;
  }
  modal.onclose = () => {
    host.classList.remove("locked");
    opened = picture = null;
  };
  modal.onclick = (e) => {
    if (e.target === modal) modal.close();
  };
  function itinerary(r) {
    const line = (id) => {
      const p = placeById.get(id);
      return `<button class="dest" aria-pressed="${picture === id}" data-pick="${id}">
    ${photo(p, false, false, r)}<span><strong>${name(p)}</strong><small>${nations[p.region]} · ${kind(p)}</small></span>${icon("chevron-right")}</button>`;
    };
    if (dated(r))
      return observed[r.id]
        .map(
          ([day, ids]) =>
            `<section class="day"><time>${day}</time><div>${ids.map(line).join("")}</div></section>`,
        )
        .join("");
    return (ordered(r) || r.places)
      .map(
        (id, i) =>
          `<div class="day">${ordered(r) ? "<time>" + pad(i + 1) + "</time>" : ""}<div>${line(id)}</div></div>`,
      )
      .join("");
  }
  function openTrip(id, point) {
    const r = byId.get(id);
    if (!r) return;
    opened = id;
    picture = r.places.includes(point) ? point : r.places[0];
    const p = placeById.get(picture);
    const otherNotes = r.points.filter((x) => x.id !== p.id && note(x, r));
    const ordinal = shown.indexOf(r) + 1;
    const slides = `<div class="paging">${btn("prev", "arrow-left", t("上一趟", "Previous trip"))}<span class="mono">${pad(ordinal)} / ${pad(shown.length)}</span>${btn("next", "arrow-right", t("下一趟", "Next trip"))}</div>`;
    const album = personalAlbum.match(null, r);
    const own = personalAlbum.best(p, r);
    const companion =
      r.points.length === 1 ? album.filter((item) => item !== own) : [];
    const caption = own
      ? t("个人摄影", "Personal photograph") +
        " · " +
        own.date.replaceAll("-", ".")
      : CREDITS[p.id]
        ? t("网络配图", "Wikimedia Commons") + " · " + source(p)
        : t("档案暂无此地配图", "No illustration on file");
    modal.style.setProperty("--frame", coverRatio(p, r));
    const content = `<section class="reader">
 <figure>${own ? `<button class="viewShot" data-do="tripPhotos" aria-label="${t("全屏查看", "View full size")}">${photo(p, true, true, r)}<span>${icon("maximize", 16)}</span></button>` : photo(p, true, true, r)}<figcaption>${caption}</figcaption></figure>
 <div class="writing">${slides}<div class="stamp">${range(r)}　 /　 ${duration(r)}</div><h2 id="modalTitle">${name(p)}</h2>
 <div class="kind">${nations[p.region]}　·　${kind(p)}</div>
 <div class="readerActions">${album.length ? `<button data-do="tripPhotos">${icon("camera", 16)}${t("本次旅行照片", "Trip photos")} · ${album.length}</button>` : ""}<button data-do="diary">${icon("book-open", 16)}${t("手记与评分", "Diary & ratings")}</button>
 <button data-do="locate">${icon("map-pin", 16)}${t("查看行程地图", "View journey map")}</button></div>
 ${note(p, r) ? "<blockquote>" + esc(note(p, r)) + "</blockquote>" : ""}
 ${
   r.points.length > 1
     ? `<div class="setlabel">${journeyLabel(r)}　/　${r.points.length} ${t("处", "places")}</div>
 <div class="stops">${itinerary(r)}</div>${!ordered(r) ? `<p class="fine">${dated(r) ? t("按有记录的日期分组，同日地点不分先后。", "Grouped by recorded date. Same-day places are unordered.") : t("这组地点属于同一趟旅行，先后顺序未确认。", "This trip’s stop order is unconfirmed.")}</p>` : ""}`
     : ""
 }
 ${companion.length ? `<div class="companion">${companion.map((item, i) => `<button data-companion="${item.id}" aria-label="${t("查看照片", "Open photo")} ${i + 1}"><img loading="lazy" src="${personalAlbum.src(item, true)}" alt=""></button>`).join("")}</div>` : ""}
 ${otherNotes.map((x) => `<p class="extra"><strong>${name(x)}</strong>　${esc(note(x, r))}</p>`).join("")}
 </div></section>`;
    present(content);
    const closeButton = modal.querySelector("[data-do=close]");
    closeButton.focus({ preventScroll: true });
  }
  function turn(step) {
    const i = shown.indexOf(byId.get(opened));
    openTrip(shown[(i + step + shown.length) % shown.length].id);
  }
  function redraw(action) {
    const topEdge = host.getBoundingClientRect().top + offset();
    const anchor = $$("article[data-trip]").find(
      (el) => el.getBoundingClientRect().bottom > topEdge + 40,
    );
    const focused = currentPin?.getBoundingClientRect();
    const selected =
      focusId &&
      focused &&
      focused.bottom > topEdge &&
      focused.top < host.getBoundingClientRect().bottom;
    const id = selected ? focusId : anchor?.dataset.trip,
      nearTop = !selected && host.scrollTop < 80;
    action();
    render();
    if (!nearTop) scrollToNode($('[data-trip="' + id + '"]'));
  }
  const actions = {
    library: () => personalAlbum.open(ATLAS_SHOTS),
    tripPhotos: () => {
      const r = byId.get(opened);
      personalAlbum.open(
        personalAlbum.match(null, r),
        personalAlbum.best(placeById.get(picture), r),
      );
    },
    geo: () =>
      redraw(() => {
        isMap = !isMap;
        focusId = null;
      }),
    diary: () => {
      const p = placeById.get(picture);
      modal.close();
      detail(p, true);
    },
    locate: () => {
      const id = opened;
      modal.close();
      isMap = true;
      focusId = id;
      activeYear = yearOf(byId.get(id));
      render();
      scrollToNode(currentPin);
    },
    sort: () => {
      reverse = !reverse;
      focusId = null;
      activeYear = "";
      render();
      host.scrollTo(0, 0);
      watch();
    },
    close: () => modal.close(),
    sources,
    prev: () => turn(-1),
    next: () => turn(1),
    fit: overview,
    plus: () => map.zoomIn(0.7),
    minus: () => map.zoomOut(0.7),
    up: () => host.scrollTo(0, 0),
  };
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.companion) {
      const photos = personalAlbum.match(null, byId.get(opened));
      personalAlbum.open(
        photos,
        photos.find((item) => item.id === Number(d.companion)),
      );
    } else if (d.year) jumpYear(d.year);
    else if (d.mode) redraw(() => (compact = d.mode === "small"));
    else if (d.open) openTrip(+d.open, +d.point);
    else if (d.pick) openTrip(opened, +d.pick);
    else if (d.map) {
      if (focusId === +d.map) openTrip(focusId);
      else locate(+d.map);
    } else if (d.do) actions[d.do]?.();
  });
  root.addEventListener("keydown", (e) => {
    if (!modal.open || !opened) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      turn(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  return {
    refresh() {
      refreshData();
      if (
        region &&
        !records.some((r) => r.points.some((p) => p.region === region))
      )
        region = "";
      if (sections.length) redraw(() => {});
      else render();
    },
    reset() {
      region = "";
      focusId = null;
      activeYear = "";
      host.scrollTop = 0;
    },
  };
}
