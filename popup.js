// 첫 화면 팝업 띄우기 (고칠 필요 없어요). 팝업 내용은 관리자 페이지에서 올려요.
import { ready, db, dbApi } from "./fb.js";
import { popupCard, pickDesigns } from "./popup-ui.js?v=42";

function kstDay() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}
const today = kstDay();
const hideKey = (id) => "et-pop-hide-" + id;
// 지난 날의 '오늘 하루 보지 않기' 기록은 지워요
try {
  Object.keys(localStorage).forEach((k) => { if (k.startsWith("et-pop-hide-") && localStorage.getItem(k) !== today) localStorage.removeItem(k); });
} catch (e) {}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

async function loadImage(id) {
  const x = await dbApi.getDoc(dbApi.doc(db, "popups", id, "images", "0"));
  if (!x.exists() || !x.data().data) return "";
  return URL.createObjectURL(new Blob([x.data().data.toUint8Array()], { type: x.data().type || "image/jpeg" }));
}

function show(list, images) {
  const designs = pickDesigns(list, localStorage.getItem("et-pop-last"));
  localStorage.setItem("et-pop-last", designs[0]);

  const layer = el("div", "pop-layer");
  layer.setAttribute("role", "dialog");
  layer.setAttribute("aria-modal", "true");
  layer.setAttribute("aria-label", "학원 공지");
  const stage = el("div", "pop-stage");
  const track = el("div", "pop-track");
  const nav = el("div", "pop-nav");
  const prev = el("button", "pop-arrow", "‹");
  const next = el("button", "pop-arrow", "›");
  const count = el("span", "pop-count");
  prev.type = next.type = "button";
  prev.setAttribute("aria-label", "이전 팝업");
  next.setAttribute("aria-label", "다음 팝업");
  nav.append(prev, count, next);
  const closeAll = el("button", "pop-close-all", "모두 닫기 ✕");
  closeAll.type = "button";

  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";
  function finish() {
    layer.remove();
    document.documentElement.style.overflow = prevOverflow;
    document.removeEventListener("keydown", onKey);
  }
  function onKey(e) { if (e.key === "Escape") finish(); }
  document.addEventListener("keydown", onKey);

  function slots() { return Array.from(track.children); }
  function current() {
    const s = slots();
    if (!s.length) return 0;
    const w = s[0].getBoundingClientRect().width + 20;
    return Math.min(s.length - 1, Math.round(track.scrollLeft / w));
  }
  function update() {
    const s = slots();
    const fits = track.scrollWidth <= track.clientWidth + 2;
    nav.hidden = s.length < 2 || fits;
    count.textContent = (current() + 1) + " / " + s.length;
    prev.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
    track.classList.toggle("is-center", fits);
  }
  function go(dir) {
    const s = slots();
    const target = s[Math.max(0, Math.min(s.length - 1, current() + dir))];
    if (target) track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: "smooth" });
  }
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  window.addEventListener("resize", update);
  closeAll.addEventListener("click", finish);

  list.forEach((p, i) => {
    const slot = el("div", "pop-slot");
    slot.appendChild(popupCard(p, designs[i], images[i]));
    const foot = el("div", "pop-foot");
    const todayBtn = el("button", "", "오늘 하루 보지 않기");
    const closeBtn = el("button", "", "닫기");
    todayBtn.type = closeBtn.type = "button";
    const close = () => {
      slot.remove();
      if (!slots().length) finish(); else update();
    };
    todayBtn.addEventListener("click", () => { localStorage.setItem(hideKey(p.id), today); close(); });
    closeBtn.addEventListener("click", close);
    foot.append(todayBtn, closeBtn);
    slot.appendChild(foot);
    track.appendChild(slot);
  });

  stage.append(closeAll, track, nav);
  layer.appendChild(stage);
  document.body.appendChild(layer);
  update();
}

if (ready) {
  (async () => {
    try {
      const snap = await dbApi.getDocs(dbApi.collection(db, "popups"));
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((p) => p.active !== false)
        .filter((p) => (!p.start || p.start <= today) && (!p.end || p.end >= today))
        .filter((p) => !localStorage.getItem(hideKey(p.id)))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
      if (!list.length) return;
      const images = await Promise.all(list.map((p) => (p.hasImage ? loadImage(p.id).catch(() => "") : "")));
      show(list, images);
    } catch (err) {
      // 불러오지 못하면 팝업 없이 그대로 보여요.
    }
  })();
}
