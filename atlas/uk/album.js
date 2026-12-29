// The viewer uses reviewed web copies only.
const personalAlbum = (() => {
  const box = document.createElement("dialog");
  box.id = "photoViewer";
  box.setAttribute("aria-labelledby", "shotLabel");
  document.body.append(box);
  const src = (item, small = false) =>
    "assets/personal/" + (small ? "t" : "") + item.id + ".webp";
  function label(item) {
    if (item.enRoute) return item.locality + t(" · 沿途", " · En route");
    if (item.segment === "departure")
      return placeName(byId(item.place)) + t(" · 出发段", " · Trail start");
    if (item.segment === "coast")
      return placeName(byId(item.place)) + t(" · 沿岸", " · Coast");
    if (item.locality) return item.locality;
    return item.place
      ? placeName(byId(item.place))
      : t("地点待确认", "Location unconfirmed");
  }
  const match = (p, r) =>
    ATLAS_SHOTS.filter(
      (item) => (!p || item.place === p.id) && (!r || item.trip === r.id),
    );
  const best = (p, r) => {
    const list = match(p, r);
    return list.find((item) => item.cover) || list[0];
  };
  let list = [],
    idx = 0;
  function select(pos) {
    idx = (pos + list.length) % list.length;
    const item = list[idx];
    const target = box.querySelector(".shotFrame img");
    const jump = box.querySelector(".shotYear");
    if (jump) jump.value = item.date.slice(0, 4);
    target.src = src(item);
    target.alt = label(item);
    box.querySelector("#shotLabel").textContent = target.alt;
    box.querySelector(".shotDate").textContent = item.date.replaceAll("-", ".");
    box.querySelector(".shotNum").textContent =
      String(idx + 1).padStart(2, "0") + " / " + list.length;
    const thumbs = box.querySelector(".shotStrip");
    const current = thumbs.children[idx];
    thumbs
      .querySelector('[aria-current="true"]')
      ?.removeAttribute("aria-current");
    current.setAttribute("aria-current", "true");
    thumbs.scrollLeft =
      current.offsetLeft - (thumbs.clientWidth - current.offsetWidth) / 2;
  }
  function open(items, start) {
    if (!items.length) return;
    list = items;
    const control = (key, glyph, label) =>
      `<button data-photo-nav="${key}" aria-label="${label}">${icon(glyph, 21)}</button>`;
    const years = [...new Set(items.map((s) => s.date.slice(0, 4)))];
    const jump =
      years.length > 1
        ? `<select class="shotYear" aria-label="${t("跳到年份", "Jump to year")}">${years.map((y) => `<option>${y}</option>`).join("")}</select>`
        : "";
    box.innerHTML = `<div class="shotHead"><div><strong id="shotLabel"></strong><span class="shotDate"></span></div>${jump}<span class="shotNum" aria-live="polite"></span>${control("close", "x", t("关闭", "Close"))}</div>
      <div class="shotFrame"><button class="shotToggle" aria-label="${t("隐藏或显示控件", "Toggle controls")}" aria-pressed="false"><img alt=""></button>${items.length > 1 ? control("prev", "chevron-left", t("上一张", "Previous photo")) + control("next", "chevron-right", t("下一张", "Next photo")) : ""}</div>
      <div class="shotStrip">${items.map((item, i) => `<button data-shot="${i}" aria-label="${esc(label(item))} · ${i + 1}"><img loading="lazy" src="${src(item, true)}" alt=""></button>`).join("")}</div>`;
    const year = box.querySelector(".shotYear");
    if (year)
      year.onchange = () =>
        select(list.findIndex((item) => item.date.startsWith(year.value)));
    box.showModal();
    box
      .querySelector('[data-photo-nav="close"]')
      .focus({ preventScroll: true });
    select(Math.max(0, list.indexOf(start)));
  }
  function toggleControls() {
    const clean = box.classList.toggle("uncluttered");
    const trigger = box.querySelector(".shotToggle");
    trigger.setAttribute("aria-pressed", String(clean));
    trigger.focus({ preventScroll: true });
    if (!clean) select(idx);
  }
  box.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.matches(".shotToggle")) {
      toggleControls();
      return;
    }
    if (b.dataset.shot != null) select(Number(b.dataset.shot));
    else if (b.dataset.photoNav === "close") box.close();
    else select(idx + (b.dataset.photoNav === "prev" ? -1 : 1));
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.target.matches("select")) return;
    if (e.key === "Escape" && box.classList.contains("uncluttered")) {
      e.preventDefault();
      toggleControls();
      return;
    }
    if (["Home", "End"].includes(e.key)) {
      e.preventDefault();
      select(e.key === "Home" ? 0 : list.length - 1);
      return;
    }
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      select(idx + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };
  let x = 0,
    y = 0;
  box.addEventListener(
    "touchstart",
    (e) => {
      x =
        e.touches.length === 1 && e.target.closest(".shotFrame")
          ? e.touches[0].clientX
          : null;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  box.addEventListener(
    "touchend",
    (e) => {
      if (x === null || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - x;
      if (
        Math.abs(dx) > 45 &&
        Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y)
      )
        select(idx + (dx < 0 ? 1 : -1));
      x = null;
    },
    { passive: true },
  );
  box.onclose = () => {
    box.classList.remove("uncluttered");
    list = [];
    box.replaceChildren();
  };
  return { src, best, match, open };
})();
