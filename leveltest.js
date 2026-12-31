// 레벨테스트 신청서: 날짜·시간을 골라 Firebase(leveltests)에 저장해요. 관리자 페이지에서만 볼 수 있어요. (고칠 필요 없어요)
// 고른 시간은 ltslots 에 "찼어요" 표시만 남겨서(이름·연락처 없이) 다른 분이 같은 시간을 고르지 못하게 해요.
import { ready, db, dbApi } from "./fb.js";
import { SLOT_HOURS, MONTHS, kstToday, addDays, weekday, slotId, slotLabel, isPast } from "./leveltest-slots.js?v=54";

const $ = (id) => document.getElementById(id);
const form = $("lt-form");
const msg = $("lt-msg");

function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// 학원 전화번호는 info.js 에서 가져와요
const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
if (A.phone) {
  const t = $("lt-tel"); t.textContent = A.phone; t.href = "tel:" + A.phone.replace(/[^0-9+]/g, "");
  document.querySelectorAll(".lt-call").forEach((a) => { a.textContent = "☎ " + A.phone; a.href = t.href; });
}

// 010-1234-5678 처럼 보기 좋게
function prettyPhone(n) {
  if (/^02\d{7,8}$/.test(n)) return n.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  return n.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
}

// ---------------- 날짜·시간 고르기 ----------------
const WD = ["일", "월", "화", "수", "목", "금", "토"];
let taken = new Set(); // 이미 신청된 시간 + 학원이 막아 둔 시간(전화 예약 등)
let closed = new Map(); // 학원 쉬는 날 → 사유 (관리자 페이지에서 지정)
let pickedDay = "";
let picked = "";

// 이번 달과 다음 달 달력 (오늘부터 고를 수 있고, 오늘은 지나지 않은 시간만 열려요)
let monthIdx = 0;
function monthStart(i) {
  const t = kstToday();
  let y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)) + i;
  if (m > 12) { m -= 12; y += 1; }
  return y + "-" + String(m).padStart(2, "0") + "-01";
}
function monthDays(i) {
  const out = [];
  const first = monthStart(i);
  for (let d = first; d.slice(0, 7) === first.slice(0, 7); d = addDays(d, 1)) out.push(d);
  return out;
}
function openDay(d) {
  return d >= kstToday() && SLOT_HOURS[weekday(d)].length > 0 && !closed.has(d);
}
async function loadTaken() {
  if (!ready) return;
  const q = dbApi.query(dbApi.collection(db, "ltslots"), dbApi.where("date", ">=", kstToday()));
  const cq = dbApi.query(dbApi.collection(db, "ltclosed"), dbApi.where("date", ">=", kstToday()));
  const [slots, offs] = await Promise.all([dbApi.getDocs(q), dbApi.getDocs(cq)]);
  // ltclosed 에는 하루 전체(2026-12-24)와 한 시간(2026-12-24_15)이 같이 있어요
  const hours = offs.docs.filter((d) => d.id.includes("_"));
  taken = new Set(slots.docs.concat(hours).map((d) => d.id));
  closed = new Map(offs.docs.filter((d) => !d.id.includes("_")).map((d) => [d.id, String(d.data().reason || "").trim()]));
}

function isFull(d, h) { return isPast(d, h) || taken.has(slotId(d, h)); }
function freeCount(d) {
  return SLOT_HOURS[weekday(d)].filter((h) => !isFull(d, h)).length;
}
function hasFree(i) { return monthDays(i).some((d) => openDay(d) && freeCount(d) > 0); }

function drawDays() {
  const box = $("lt-days");
  box.innerHTML = "";
  const tabs = el("div", "lt-months");
  for (let i = 0; i < MONTHS; i++) {
    const t = el("button", "lt-month" + (i === monthIdx ? " active" : ""), Number(monthStart(i).slice(5, 7)) + "월");
    t.type = "button";
    t.addEventListener("click", () => { monthIdx = i; drawDays(); });
    tabs.appendChild(t);
  }
  box.appendChild(tabs);
  const cal = el("div", "lt-cal");
  WD.forEach((w, i) => cal.appendChild(el("span", "lt-cal-wd" + (i === 0 ? " sun" : i === 6 ? " sat" : ""), w)));
  const days = monthDays(monthIdx);
  for (let i = 0; i < weekday(days[0]); i++) cal.appendChild(el("span", "lt-cal-blank"));
  days.forEach((d) => {
    const wd = weekday(d);
    const open = openDay(d);
    const free = open ? freeCount(d) : 0;
    const b = el("button", "lt-day" + (d === pickedDay ? " active" : "") + (wd === 6 ? " sat" : wd === 0 ? " sun" : ""));
    b.type = "button";
    b.appendChild(el("span", "lt-day-date", String(Number(d.slice(8)))));
    if (open && !free) b.appendChild(el("span", "lt-day-free", "마감"));
    else if (closed.has(d) && d >= kstToday()) {
      // 쉬는 날: 관리자가 적은 사유(예: 겨울방학)를 보여주고, 비어 있으면 "휴무"
      const why = closed.get(d) || "휴무";
      b.appendChild(el("span", "lt-day-free off", why));
      b.title = why;
    }
    b.disabled = !free;
    b.addEventListener("click", () => { pickedDay = d; drawDays(); drawTimes(); });
    cal.appendChild(b);
  });
  box.appendChild(cal);
}

function drawTimes() {
  const box = $("lt-times");
  box.innerHTML = "";
  if (!pickedDay) { box.appendChild(el("p", "muted", "날짜를 먼저 골라 주세요.")); return; }
  SLOT_HOURS[weekday(pickedDay)].forEach((h) => {
    const id = slotId(pickedDay, h);
    const full = isFull(pickedDay, h);
    const b = el("button", "lt-time" + (id === picked ? " active" : ""));
    b.type = "button";
    b.appendChild(el("span", "", (h < 12 ? "오전 " : "오후 ") + (h > 12 ? h - 12 : h) + ":00"));
    if (full) b.appendChild(el("small", "", "마감"));
    b.disabled = full;
    b.addEventListener("click", () => { picked = id; drawTimes(); showPicked(); });
    box.appendChild(b);
  });
}

function showPicked() {
  const p = $("lt-picked");
  p.hidden = !picked;
  p.textContent = picked ? "선택한 시간: " + slotLabel(picked) : "";
}

function canUse(id) {
  const d = id.slice(0, 10);
  return !closed.has(d) && !isFull(d, Number(id.slice(11)));
}
async function refreshSlots() {
  try { await loadTaken(); } catch (err) { console.warn(err); }
  if (picked && !canUse(picked)) picked = "";
  if (pickedDay && closed.has(pickedDay)) pickedDay = "";
  drawDays(); drawTimes(); showPicked();
}
// 이번 달에 고를 수 있는 날이 없으면(월말) 다음 달부터 보여줘요
if (!hasFree(0)) monthIdx = 1;
refreshSlots().then(() => { if (monthIdx === 0 && !pickedDay && !hasFree(0)) { monthIdx = 1; drawDays(); } });

// ---------------- 보내기 ----------------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => String(form[k].value || "").trim();
  const digits = v("phone").replace(/[^0-9]/g, "");
  if (!v("name")) { say("학생 이름을 적어 주세요.", "error"); form.name.focus(); return; }
  if (!v("grade")) { say("지금 현재 학년을 선택해 주세요.", "error"); form.grade.focus(); return; }
  if (!/^0\d{8,10}$/.test(digits)) { say("학부모 연락처를 확인해 주세요. (예: 010-1234-5678)", "error"); form.phone.focus(); return; }
  if (!picked) { say("레벨테스트 날짜와 시간을 골라 주세요.", "error"); $("lt-days").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  if (!form.agree.checked) { say("개인정보 수집·이용에 동의해 주셔야 신청할 수 있어요.", "error"); form.agree.focus(); return; }
  if (!ready) { say("지금은 신청서를 보낼 수 없어요. 전화로 신청해 주세요.", "error"); return; }
  if (v("website")) { done(picked); return; } // 자동 스팸 프로그램은 조용히 무시해요

  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  say("보내는 중...");
  const slot = picked;
  // 신청서를 쓰는 동안 시간이 지났거나 학원이 그 시간을 막았을 수 있어서 보내기 직전에 한 번 더 확인해요
  await refreshSlots();
  if (picked !== slot) {
    btn.disabled = false;
    say("앗, 고르신 시간은 방금 마감되었어요. 다른 시간을 골라 주세요.", "error");
    $("lt-days").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  try {
    // 신청서와 "이 시간 찼어요" 표시를 한 번에 저장해요. 그 사이 다른 분이 먼저 신청했으면 둘 다 저장되지 않아요.
    const appRef = dbApi.doc(dbApi.collection(db, "leveltests"));
    const batch = dbApi.writeBatch(db);
    batch.set(appRef, {
      name: v("name"),
      grade: v("grade"),
      school: v("school"),
      phone: prettyPhone(digits),
      slot,
      memo: v("memo"),
      agree: true,
      status: "new",
      createdAt: dbApi.serverTimestamp()
    });
    batch.set(dbApi.doc(db, "ltslots", slot), { app: appRef.id, date: slot.slice(0, 10) });
    await batch.commit();
    done(slot);
  } catch (err) {
    console.warn(err);
    btn.disabled = false;
    await refreshSlots();
    if (taken.has(slot)) say("앗, 방금 다른 분이 그 시간에 신청했어요. 다른 시간을 골라 주세요.", "error");
    else say("신청서를 보내지 못했어요. 잠시 후 다시 시도하시거나 전화로 신청해 주세요.", "error");
  }
});

function done(slot) {
  form.hidden = true;
  say("신청이 접수되었어요. (" + slotLabel(slot) + ") 확인 후 학부모님께 전화로 안내해 드릴게요. 감사합니다!", "ok");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
