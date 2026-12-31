// 관리자 페이지: 레벨테스트 신청, Q&A, 합격 후기, 첫 화면 팝업, 학원소식, 시험 결과, 선생님별 수업 영상(네이버 카페 링크) 추가/삭제 (고칠 필요 없어요)
import { ready, auth, db, authApi, dbApi, errorText } from "./fb.js";
import { DESIGNS, popupCard, pickDesigns, safeLink } from "./popup-ui.js?v=44";
import { SLOT_HOURS, slotId, slotLabel, addDays, weekday, isPast, kstToday } from "./leveltest-slots.js?v=54";

const $ = (id) => document.getElementById(id);
const msg = $("admin-msg");
const loginForm = $("admin-login");
const panel = $("admin-panel");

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
function btn(text, cls, onClick) {
  const b = el("button", "btn-sm " + (cls || ""), text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

if (!ready) {
  say("아직 Firebase 연결 정보가 없어요. firebase-config.js 에 설정값을 넣어 주세요.", "error");
} else {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(loginForm);
    say("로그인 중...");
    try {
      await authApi.signInWithEmailAndPassword(auth, f.get("email").trim(), f.get("password"));
    } catch (err) { say(errorText(err), "error"); }
  });
  $("admin-reset").addEventListener("click", async () => {
    const email = loginForm.email.value.trim();
    if (!email) { say("이메일을 먼저 적고 '비밀번호 찾기'를 눌러 주세요.", "error"); return; }
    try {
      await authApi.sendPasswordResetEmail(auth, email);
      say("비밀번호 재설정 메일을 보냈어요. 메일함을 확인해 주세요.", "ok");
    } catch (err) { say(errorText(err), "error"); }
  });
  $("admin-logout").addEventListener("click", () => authApi.signOut(auth));
  $("verify-btn").addEventListener("click", async () => {
    try {
      await authApi.sendEmailVerification(auth.currentUser);
      say("인증 메일을 보냈어요. 메일의 링크를 누른 뒤, 이 페이지에서 로그아웃 후 다시 로그인해 주세요.", "ok");
    } catch (err) { say(errorText(err), "error"); }
  });

  authApi.onAuthStateChanged(auth, async (user) => {
    $("verify-btn").hidden = true;
    if (!user) {
      $("admin-bar").hidden = true;
      panel.hidden = true;
      loginForm.hidden = false;
      say("");
      return;
    }
    loginForm.hidden = true;
    $("admin-bar").hidden = false;
    $("admin-name").textContent = user.email + " (관리자)";
    try {
      await loadVideos();
      await loadResults();
      await loadNews();
      await loadPopups();
      say("");
      panel.hidden = false;
      loadClosed().catch((err) => { console.warn(err); $("lt-closed-list").innerHTML = '<p class="muted">쉬는 날을 불러오지 못했어요. Firebase 규칙을 새로 게시했는지 확인해 주세요.</p>'; });
      loadBlocks().catch((err) => { console.warn(err); $("lt-block-times").innerHTML = '<p class="muted">시간표를 불러오지 못했어요. 새로고침해 주세요.</p>'; });
      loadLevelTests().catch((err) => { console.warn(err); $("admin-leveltests").innerHTML = '<p class="muted">레벨테스트 신청을 불러오지 못했어요. Firebase 규칙을 새로 게시했는지 확인해 주세요.</p>'; });
      const rulesHint = (id, what) => (err) => { console.warn(err); $(id).innerHTML = '<p class="muted">' + what + ' 불러오지 못했어요. Firebase 규칙을 새로 게시했는지 확인해 주세요.</p>'; };
      loadQuestions().catch(rulesHint("admin-questions", "질문을"));
      loadStories().catch(rulesHint("admin-stories", "합격 후기를"));
      loadFaq().catch(rulesHint("admin-faq", "자주 묻는 질문을"));
      localStorage.setItem("et-no-count", "1"); // 관리자 기기는 방문자 수에서 빼요
      loadStats().catch((err) => { console.warn(err); $("stats-rows").innerHTML = '<tr><td colspan="3">방문자 수를 불러오지 못했어요. Firebase 규칙을 새로 게시했는지 확인해 주세요.</td></tr>'; });
    } catch (err) {
      panel.hidden = true;
      if (!user.emailVerified) {
        say("관리자 이메일 인증이 필요해요. 아래 버튼을 눌러 인증 메일을 받아 주세요.", "info");
        $("verify-btn").hidden = false;
      } else {
        say("이 계정은 관리자 권한이 없어요.", "error");
      }
    }
  });
}

async function loadVideos() {
  const q = dbApi.query(dbApi.collection(db, "videos"), dbApi.orderBy("createdAt", "desc"));
  const snap = await dbApi.getDocs(q);
  const vids = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const groups = {};
  vids.forEach((v) => { (groups[v.teacher || "기타"] = groups[v.teacher || "기타"] || []).push(v); });

  const dl = $("teacher-names");
  dl.innerHTML = "";
  Object.keys(groups).forEach((t) => { const o = el("option"); o.value = t; dl.appendChild(o); });

  const box = $("admin-videos");
  box.innerHTML = "";
  if (!vids.length) box.appendChild(el("p", "muted", "아직 올린 링크가 없어요."));
  Object.keys(groups).sort((a, b) => a.localeCompare(b, "ko")).forEach((t) => {
    box.appendChild(el("h4", "admin-group", t + " (" + groups[t].length + ")"));
    const ul = el("ul", "admin-list");
    groups[t].forEach((v) => {
      const li = el("li");
      const info = el("div", "admin-info");
      info.appendChild(el("strong", "", v.title));
      const a = el("a", "muted", v.link);
      a.href = v.link; a.target = "_blank"; a.rel = "noopener";
      info.appendChild(a);
      li.appendChild(info);
      const act = el("div", "admin-actions");
      act.appendChild(btn("삭제", "danger", async () => {
        if (!confirm("'" + v.title + "' 링크를 목록에서 뺄까요?")) return;
        try { await dbApi.deleteDoc(dbApi.doc(db, "videos", v.id)); await loadVideos(); }
        catch (err) { say(errorText(err), "error"); }
      }));
      li.appendChild(act);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  });
}

$("video-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const link = String(f.get("link") || "").trim();
  if (!/^https?:\/\//i.test(link)) { say("링크는 https:// 로 시작해야 해요.", "error"); return; }
  if (!/^https?:\/\/([a-z]+\.)?cafe\.naver\.com\//i.test(link) && !window.youtubeId(link) && !confirm("네이버 카페 주소가 아닌 것 같아요. 그래도 추가할까요?")) return;
  try {
    await dbApi.addDoc(dbApi.collection(db, "videos"), {
      teacher: String(f.get("teacher")).trim(),
      title: String(f.get("title")).trim(),
      link: link,
      note: String(f.get("note") || "").trim(),
      createdAt: dbApi.serverTimestamp()
    });
    const teacher = form.teacher.value;
    form.reset();
    form.teacher.value = teacher;
    say("링크를 추가했어요.", "ok");
    await loadVideos();
  } catch (err) { say(errorText(err), "error"); }
});

async function loadResults() {
  const q = dbApi.query(dbApi.collection(db, "results"), dbApi.orderBy("createdAt", "desc"));
  const snap = await dbApi.getDocs(q);
  const box = $("admin-results");
  box.innerHTML = "";
  if (snap.empty) { box.appendChild(el("p", "muted", "아직 올린 시험 결과가 없어요.")); return; }
  const ul = el("ul", "admin-list");
  snap.docs.forEach((d) => {
    const r = d.data();
    const li = el("li");
    const info = el("div", "admin-info");
    info.appendChild(el("strong", "", (r.date ? r.date + " · " : "") + r.title));
    const a = el("a", "muted", "성적표 " + (r.imageCount || 0) + "장 보기");
    a.href = "results.html?id=" + d.id; a.target = "_blank"; a.rel = "noopener";
    info.appendChild(a);
    li.appendChild(info);
    const act = el("div", "admin-actions");
    act.appendChild(btn("삭제", "danger", async () => {
      if (!confirm("'" + r.title + "' 시험 결과와 이미지를 모두 지울까요?")) return;
      try {
        const imgs = await dbApi.getDocs(dbApi.collection(db, "results", d.id, "images"));
        for (const x of imgs.docs) await dbApi.deleteDoc(x.ref);
        await dbApi.deleteDoc(dbApi.doc(db, "results", d.id));
        await loadResults();
      } catch (err) { say(errorText(err), "error"); }
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

// 이미지를 홈페이지용으로 줄여요 (가로 최대 1600px, 한 장 900KB 이하 JPG)
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  let w = bmp.width, h = bmp.height;
  let scale = Math.min(1, 1600 / w);
  for (let tryNo = 0; tryNo < 8; tryNo++) {
    const cw = Math.round(w * scale), ch = Math.round(h * scale);
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch);
    g.drawImage(bmp, 0, 0, cw, ch);
    const q = tryNo < 3 ? 0.88 - tryNo * 0.08 : 0.72;
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", q));
    if (blob.size <= 900 * 1024) return { bytes: new Uint8Array(await blob.arrayBuffer()), w: cw, h: ch };
    if (tryNo >= 2) scale *= 0.85;
  }
  throw new Error("이미지가 너무 커요. 조금 작은 이미지로 다시 올려 주세요.");
}

$("result-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const f = new FormData(form);
  const files = Array.from(form.files.files || []).sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));
  if (!files.length) { say("성적표 이미지를 골라 주세요.", "error"); return; }
  const submit = form.querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    const ref = await dbApi.addDoc(dbApi.collection(db, "results"), {
      title: String(f.get("title")).trim(),
      date: String(f.get("date") || "").trim(),
      note: String(f.get("note") || "").trim(),
      imageCount: files.length,
      createdAt: dbApi.serverTimestamp()
    });
    for (let i = 0; i < files.length; i++) {
      say("이미지 올리는 중... (" + (i + 1) + " / " + files.length + ")");
      const s = await shrink(files[i]);
      await dbApi.setDoc(dbApi.doc(db, "results", ref.id, "images", String(i).padStart(3, "0")), {
        order: i, w: s.w, h: s.h, type: "image/jpeg", data: dbApi.Bytes.fromUint8Array(s.bytes)
      });
    }
    form.reset();
    say("시험 결과를 올렸어요. 첫 화면에서 확인해 보세요.", "ok");
    await loadResults();
  } catch (err) { say(err.code ? errorText(err) : String(err.message || err), "error"); }
  submit.disabled = false;
});

// 방문자 수 (최근 30일)
const STATS_DAYS = 14;  // 표에 나오는 날짜 수
const STATS_SHOWN = 5;  // 접었을 때 보이는 날짜 수
function kstDay(offset) {
  const d = new Date(Date.now() + offset * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}
async function loadStats() {
  const days = [];
  for (let i = 0; i < 30; i++) days.push(kstDay(-i));
  const snaps = await Promise.all(days.map((k) => dbApi.getDoc(dbApi.doc(db, "stats", k))));
  const map = {};
  snaps.forEach((d) => { if (d.exists()) map[d.id] = d.data(); });
  const v = (k) => (map[k] && map[k].visitors) || 0;
  const pv = (k) => (map[k] && map[k].views) || 0;
  let week = 0, month = 0;
  for (let i = 0; i < 30; i++) { const k = kstDay(-i); if (i < 7) week += v(k); month += v(k); }
  const tiles = $("stats-tiles");
  tiles.innerHTML = "";
  [["오늘", v(kstDay(0)), pv(kstDay(0))], ["어제", v(kstDay(-1)), pv(kstDay(-1))], ["최근 7일", week], ["최근 30일", month]].forEach((t) => {
    const c = el("div", "stats-tile");
    c.appendChild(el("span", "stats-label", t[0]));
    c.appendChild(el("strong", "", t[1].toLocaleString("ko-KR") + "명"));
    if (t[2] !== undefined) c.appendChild(el("span", "stats-sub", "페이지뷰 " + t[2].toLocaleString("ko-KR")));
    tiles.appendChild(c);
  });
  const rows = $("stats-rows");
  rows.innerHTML = "";
  for (let i = 0; i < STATS_DAYS; i++) {
    const k = kstDay(-i);
    const tr = el("tr");
    const wd = "일월화수목금토"[new Date(k + "T12:00:00+09:00").getUTCDay()];
    tr.appendChild(el("td", "", k.slice(5).replace("-", "/") + " (" + wd + ")" + (i === 0 ? " 오늘" : "")));
    tr.appendChild(el("td", "", String(v(k))));
    tr.appendChild(el("td", "", String(pv(k))));
    if (i >= STATS_SHOWN) tr.className = "stats-more";
    rows.appendChild(tr);
  }
  const toggle = $("stats-toggle");
  const setOpen = (open) => {
    rows.classList.toggle("open", open);
    toggle.textContent = open ? "접기 ▲" : "지난 " + (STATS_DAYS - STATS_SHOWN) + "일 더 보기 ▼";
  };
  setOpen(false);
  toggle.hidden = false;
  toggle.onclick = () => setOpen(!rows.classList.contains("open"));
}

// ---------------- 학원소식 (초·중·고등부) ----------------
const DIV_NAMES = { elementary: "초등부", middle: "중등부", high: "고등부" };
const newsForm = $("news-form");
let editing = null; // 수정 중인 소식

function resetNewsForm() {
  editing = null;
  newsForm.reset();
  newsForm.date.value = kstDay(0);
  $("news-form-title").textContent = "학원소식 올리기";
  $("news-edit-note").hidden = true;
  $("news-remove-wrap").hidden = true;
  $("news-cancel").hidden = true;
  newsForm.querySelector("button[type=submit]").textContent = "소식 올리기";
}
resetNewsForm();
$("news-cancel").addEventListener("click", () => { resetNewsForm(); say(""); });

function startEdit(n) {
  editing = n;
  newsForm.reset();
  newsForm.querySelectorAll("input[name=div]").forEach((c) => { c.checked = (n.divisions || []).includes(c.value); });
  newsForm.date.value = n.date || kstDay(0);
  newsForm.title.value = n.title || "";
  newsForm.body.value = n.body || "";
  $("news-form-title").textContent = "학원소식 고치기";
  const note = $("news-edit-note");
  note.textContent = "'" + n.title + "' 소식을 고치는 중이에요. 다 고친 뒤 '수정 저장'을 눌러 주세요." + (n.hasImage ? " 새 사진을 고르면 사진이 바뀌어요." : "");
  note.hidden = false;
  $("news-remove-wrap").hidden = !n.hasImage;
  $("news-cancel").hidden = false;
  newsForm.querySelector("button[type=submit]").textContent = "수정 저장";
  $("panel-news").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deleteNewsImage(id) {
  const imgs = await dbApi.getDocs(dbApi.collection(db, "news", id, "images"));
  for (const x of imgs.docs) await dbApi.deleteDoc(x.ref);
}

async function loadNews() {
  const q = dbApi.query(dbApi.collection(db, "news"), dbApi.orderBy("createdAt", "desc"));
  const snap = await dbApi.getDocs(q);
  const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  list.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  const box = $("admin-news");
  box.innerHTML = "";
  if (!list.length) { box.appendChild(el("p", "muted", "아직 올린 학원소식이 없어요. (지금은 info.js 에 적어 둔 소식만 보여요)")); return; }
  const ul = el("ul", "admin-list");
  list.forEach((n) => {
    const li = el("li");
    const info = el("div", "admin-info");
    const top = el("strong");
    const tags = el("span", "news-tags");
    (n.divisions || []).forEach((k) => tags.appendChild(el("span", "tag", DIV_NAMES[k] || k)));
    top.appendChild(tags);
    top.appendChild(document.createTextNode(n.title));
    info.appendChild(top);
    info.appendChild(el("span", "muted", String(n.date || "").replace(/-/g, ".") + (n.hasImage ? " · 사진 있음" : "") + (n.body ? " · " + n.body.replace(/\s+/g, " ").slice(0, 40) : "")));
    li.appendChild(info);
    const act = el("div", "admin-actions");
    act.appendChild(btn("수정", "", () => startEdit(n)));
    act.appendChild(btn("삭제", "danger", async () => {
      if (!confirm("'" + n.title + "' 소식을 지울까요?")) return;
      try {
        await deleteNewsImage(n.id);
        await dbApi.deleteDoc(dbApi.doc(db, "news", n.id));
        if (editing && editing.id === n.id) resetNewsForm();
        say("소식을 지웠어요.", "ok");
        await loadNews();
      } catch (err) { say(errorText(err), "error"); }
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

newsForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const divisions = Array.from(newsForm.querySelectorAll("input[name=div]:checked")).map((c) => c.value);
  if (!divisions.length) { say("초등부·중등부·고등부 중 올릴 곳을 하나 이상 골라 주세요.", "error"); return; }
  const file = newsForm.file.files && newsForm.file.files[0];
  const removeImage = newsForm.removeImage.checked && !file;
  const submit = newsForm.querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    say(file ? "사진 줄이는 중..." : "저장하는 중...");
    const s = file ? await shrink(file) : null;
    const data = {
      divisions,
      date: newsForm.date.value,
      title: newsForm.title.value.trim(),
      body: newsForm.body.value.trim(),
      hasImage: s ? true : (editing && !removeImage ? !!editing.hasImage : false),
      updatedAt: dbApi.serverTimestamp()
    };
    let id;
    if (editing) {
      id = editing.id;
      await dbApi.updateDoc(dbApi.doc(db, "news", id), data);
      if (removeImage) await deleteNewsImage(id);
    } else {
      data.createdAt = dbApi.serverTimestamp();
      id = (await dbApi.addDoc(dbApi.collection(db, "news"), data)).id;
    }
    if (s) {
      say("사진 올리는 중...");
      await dbApi.setDoc(dbApi.doc(db, "news", id, "images", "0"), {
        w: s.w, h: s.h, type: "image/jpeg", data: dbApi.Bytes.fromUint8Array(s.bytes)
      });
    }
    const wasEdit = !!editing;
    resetNewsForm();
    say(wasEdit ? "소식을 고쳤어요." : "소식을 올렸어요. " + divisions.map((k) => DIV_NAMES[k]).join("·") + " 페이지에서 확인해 보세요.", "ok");
    await loadNews();
  } catch (err) { say(err.code ? errorText(err) : String(err.message || err), "error"); }
  submit.disabled = false;
});

// ---------------- 첫 화면 팝업 ----------------
const popForm = $("pop-form");
let popEditing = null;
let popList = [];
let previewDesign = "";

const designSel = $("pop-design");
designSel.appendChild(new Option("매번 다르게 (추천)", "random"));
DESIGNS.forEach((d) => designSel.appendChild(new Option(d.name, d.key)));

function drawPreview(newDesign) {
  const box = $("pop-preview");
  const chosen = designSel.value;
  if (chosen !== "random") previewDesign = chosen;
  else if (newDesign || !previewDesign) previewDesign = pickDesigns([{}], previewDesign)[0];
  box.innerHTML = "";
  const slot = el("div", "pop-slot");
  slot.appendChild(popupCard({
    title: popForm.title.value.trim() || "제목이 여기에 보여요",
    body: popForm.body.value,
    linkText: popForm.linkText.value.trim(),
    linkUrl: popForm.linkUrl.value.trim()
  }, previewDesign, popPreviewImage));
  const foot = el("div", "pop-foot");
  foot.append(el("button", "", "오늘 하루 보지 않기"), el("button", "", "닫기"));
  slot.appendChild(foot);
  box.appendChild(slot);
  const actions = el("div", "pop-preview-actions");
  if (chosen === "random") actions.appendChild(btn("다른 배경 보기 ↻", "", () => drawPreview(true)));
  const name = (DESIGNS.find((d) => d.key === previewDesign) || {}).name;
  actions.appendChild(el("span", "muted", chosen === "random" ? "지금 배경: " + name + " · 홈페이지에서는 열 때마다 바뀌어요" : "이 배경으로 고정돼요"));
  box.appendChild(actions);
}
let popPreviewImage = "";
popForm.addEventListener("input", (e) => { if (e.target.name !== "file") drawPreview(false); });
popForm.file.addEventListener("change", () => {
  const f = popForm.file.files && popForm.file.files[0];
  if (popPreviewImage && popPreviewImage.startsWith("blob:")) URL.revokeObjectURL(popPreviewImage);
  popPreviewImage = f ? URL.createObjectURL(f) : (popEditing && popEditing.imageSrc) || "";
  drawPreview(false);
});
popForm.removeImage.addEventListener("change", () => {
  if (!(popForm.file.files && popForm.file.files[0])) popPreviewImage = popForm.removeImage.checked ? "" : (popEditing && popEditing.imageSrc) || "";
  drawPreview(false);
});

function resetPopForm() {
  popEditing = null;
  popForm.reset();
  popPreviewImage = "";
  $("pop-form-title").textContent = "첫 화면 팝업 올리기";
  $("pop-edit-note").hidden = true;
  $("pop-remove-wrap").hidden = true;
  $("pop-cancel").hidden = true;
  popForm.querySelector("button[type=submit]").textContent = "팝업 올리기";
  drawPreview(true);
}
resetPopForm();
$("pop-cancel").addEventListener("click", () => { resetPopForm(); say(""); });

async function popImage(id) {
  const x = await dbApi.getDoc(dbApi.doc(db, "popups", id, "images", "0"));
  if (!x.exists() || !x.data().data) return "";
  return URL.createObjectURL(new Blob([x.data().data.toUint8Array()], { type: x.data().type || "image/jpeg" }));
}

async function startPopEdit(p) {
  popEditing = p;
  popForm.reset();
  ["title", "body", "linkText", "linkUrl", "start", "end"].forEach((k) => { popForm[k].value = p[k] || ""; });
  designSel.value = DESIGNS.some((d) => d.key === p.design) ? p.design : "random";
  popForm.active.checked = p.active !== false;
  $("pop-form-title").textContent = "팝업 고치기";
  const note = $("pop-edit-note");
  note.textContent = "'" + p.title + "' 팝업을 고치는 중이에요. 다 고친 뒤 '수정 저장'을 눌러 주세요." + (p.hasImage ? " 새 사진을 고르면 사진이 바뀌어요." : "");
  note.hidden = false;
  $("pop-remove-wrap").hidden = !p.hasImage;
  $("pop-cancel").hidden = false;
  popForm.querySelector("button[type=submit]").textContent = "수정 저장";
  popPreviewImage = "";
  if (p.hasImage) { p.imageSrc = p.imageSrc || await popImage(p.id).catch(() => ""); popPreviewImage = p.imageSrc; }
  drawPreview(true);
  $("panel-popups").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function deletePopImage(id) {
  const imgs = await dbApi.getDocs(dbApi.collection(db, "popups", id, "images"));
  for (const x of imgs.docs) await dbApi.deleteDoc(x.ref);
}

function popState(p) {
  const t = kstDay(0);
  if (p.active === false) return ["off", "꺼짐"];
  if (p.start && p.start > t) return ["wait", p.start.slice(5).replace("-", "/") + "부터"];
  if (p.end && p.end < t) return ["off", "기간 끝남"];
  return ["", "보이는 중"];
}

async function loadPopups() {
  const snap = await dbApi.getDocs(dbApi.collection(db, "popups"));
  popList = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.order || 0) - (b.order || 0));
  const box = $("admin-popups");
  box.innerHTML = "";
  if (!popList.length) { box.appendChild(el("p", "muted", "아직 올린 팝업이 없어요.")); return; }
  const ul = el("ul", "admin-list");
  popList.forEach((p, i) => {
    const li = el("li");
    const info = el("div", "admin-info");
    const top = el("strong");
    const st = popState(p);
    top.appendChild(el("span", "pop-state " + st[0], st[1]));
    top.appendChild(document.createTextNode(p.title));
    info.appendChild(top);
    const design = (DESIGNS.find((d) => d.key === p.design) || { name: "배경 매번 다르게" }).name;
    const period = p.start || p.end ? String(p.start || "").replace(/-/g, ".") + " ~ " + String(p.end || "").replace(/-/g, ".") : "기간 제한 없음";
    info.appendChild(el("span", "muted", period + " · " + design + (p.hasImage ? " · 사진 있음" : "")));
    li.appendChild(info);
    const act = el("div", "admin-actions");
    const move = async (dir) => {
      const other = popList[i + dir];
      if (!other) return;
      try {
        const a = p.order || 0, b = other.order || 0;
        await dbApi.updateDoc(dbApi.doc(db, "popups", p.id), { order: a === b ? b + dir : b });
        await dbApi.updateDoc(dbApi.doc(db, "popups", other.id), { order: a });
        await loadPopups();
      } catch (err) { say(errorText(err), "error"); }
    };
    if (i > 0) act.appendChild(btn("▲", "", () => move(-1)));
    if (i < popList.length - 1) act.appendChild(btn("▼", "", () => move(1)));
    act.appendChild(btn(p.active === false ? "켜기" : "끄기", "", async () => {
      try { await dbApi.updateDoc(dbApi.doc(db, "popups", p.id), { active: p.active === false }); await loadPopups(); }
      catch (err) { say(errorText(err), "error"); }
    }));
    act.appendChild(btn("수정", "", () => startPopEdit(p)));
    act.appendChild(btn("삭제", "danger", async () => {
      if (!confirm("'" + p.title + "' 팝업을 지울까요?")) return;
      try {
        await deletePopImage(p.id);
        await dbApi.deleteDoc(dbApi.doc(db, "popups", p.id));
        if (popEditing && popEditing.id === p.id) resetPopForm();
        say("팝업을 지웠어요.", "ok");
        await loadPopups();
      } catch (err) { say(errorText(err), "error"); }
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

popForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const rawLink = popForm.linkUrl.value.trim();
  const linkUrl = safeLink(rawLink);
  if (rawLink && !linkUrl) { say("버튼 링크는 https:// 로 시작하는 주소, 전화번호(예: 02-784-0579), 또는 leveltest.html 처럼 적어 주세요.", "error"); return; }
  if (popForm.start.value && popForm.end.value && popForm.start.value > popForm.end.value) { say("마지막 날이 시작일보다 빨라요.", "error"); return; }
  const file = popForm.file.files && popForm.file.files[0];
  const removeImage = popForm.removeImage.checked && !file;
  const submit = popForm.querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    say(file ? "사진 줄이는 중..." : "저장하는 중...");
    const s = file ? await shrink(file) : null;
    const data = {
      title: popForm.title.value.trim(),
      body: popForm.body.value.trim(),
      linkText: popForm.linkText.value.trim(),
      linkUrl,
      start: popForm.start.value,
      end: popForm.end.value,
      design: designSel.value,
      active: popForm.active.checked,
      hasImage: s ? true : (popEditing && !removeImage ? !!popEditing.hasImage : false),
      updatedAt: dbApi.serverTimestamp()
    };
    let id;
    if (popEditing) {
      id = popEditing.id;
      await dbApi.updateDoc(dbApi.doc(db, "popups", id), data);
      if (removeImage) await deletePopImage(id);
    } else {
      data.order = popList.length ? Math.min(...popList.map((p) => p.order || 0)) - 1 : 0; // 새 팝업은 맨 앞에
      data.createdAt = dbApi.serverTimestamp();
      id = (await dbApi.addDoc(dbApi.collection(db, "popups"), data)).id;
    }
    if (s) {
      say("사진 올리는 중...");
      await dbApi.setDoc(dbApi.doc(db, "popups", id, "images", "0"), {
        w: s.w, h: s.h, type: "image/jpeg", data: dbApi.Bytes.fromUint8Array(s.bytes)
      });
    }
    const wasEdit = !!popEditing;
    resetPopForm();
    say(wasEdit ? "팝업을 고쳤어요." : "팝업을 올렸어요. 첫 화면에서 확인해 보세요.", "ok");
    await loadPopups();
  } catch (err) { say(err.code ? errorText(err) : String(err.message || err), "error"); }
  submit.disabled = false;
});

// ---------------- 레벨테스트 신청 ----------------
let ltList = [];
let ltFilter = "new";

async function loadLevelTests() {
  const q = dbApi.query(dbApi.collection(db, "leveltests"), dbApi.orderBy("createdAt", "desc"));
  const snap = await dbApi.getDocs(q);
  ltList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  drawLevelTests();
}

function ltWhen(ts) {
  if (!ts || !ts.toDate) return "";
  const d = ts.toDate();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}

// 신청 감사·확인 문자 문구
function thanksText(t) {
  return "[이티영어학원] 레벨테스트 신청 확인\n\n"
    + "안녕하세요, " + (t.name || "") + " 학부모님.\n레벨테스트를 신청해 주셔서 감사합니다.\n\n"
    + (t.slot ? "일시: " + slotLabel(t.slot) + "\n" : "")
    + "장소: 서울시 동작구 여의대방로 208 (2~4층)\n\n"
    + "일정 변경이 필요하시면 편하게 연락 주세요.\n문의: 02-784-0579";
}
// 휴대폰이면 문자 앱을 문구가 채워진 채로 열고, 컴퓨터면 문구를 복사해요
async function openThanks(t) {
  const text = thanksText(t);
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) {
    location.href = "sms:" + t.phone.replace(/[^0-9]/g, "") + "?&body=" + encodeURIComponent(text);
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    alert("감사 문자 문구를 복사했어요. 문자 보내는 곳에 붙여 넣어 주세요.\n받는 번호: " + t.phone + "\n\n(휴대폰에서 누르면 문자 앱이 바로 열려요.)");
  } catch (err) { prompt("아래 문구를 복사해 주세요. 받는 번호: " + t.phone, text); }
}

function drawLevelTests() {
  const fresh = ltList.filter((t) => t.status !== "done").length;
  $("lt-badge").textContent = fresh ? String(fresh) : "";
  $("lt-tabs").querySelectorAll("button").forEach((b) => {
    const f = b.dataset.filter;
    const n = ltList.filter((t) => !f || (f === "done") === (t.status === "done")).length;
    b.textContent = (f === "new" ? "새 신청" : f === "done" ? "처리완료" : "전체") + " " + n;
    b.classList.toggle("active", f === ltFilter);
  });
  const box = $("admin-leveltests");
  box.innerHTML = "";
  const items = ltList.filter((t) => !ltFilter || (ltFilter === "done") === (t.status === "done"));
  if (!items.length) {
    box.appendChild(el("p", "muted lt-empty", ltFilter === "new" ? "새로 들어온 신청이 없어요." : "아직 신청이 없어요."));
    return;
  }
  const ul = el("ul", "lt-list");
  items.forEach((t) => {
    const done = t.status === "done";
    const li = el("li", "lt-item" + (done ? " is-done" : ""));
    const head = el("div", "lt-head");
    const who = el("strong", "lt-name", t.name || "(이름 없음)");
    head.appendChild(who);
    head.appendChild(el("span", "tag", t.grade || ""));
    if (t.school) head.appendChild(el("span", "lt-school", t.school));
    if (done) head.appendChild(el("span", "pop-state off", "처리완료"));
    head.appendChild(el("span", "lt-when", ltWhen(t.createdAt)));
    li.appendChild(head);

    const rows = el("dl", "lt-rows");
    const row = (k, node) => { rows.appendChild(el("dt", "", k)); const dd = el("dd"); dd.appendChild(node); rows.appendChild(dd); };
    const tel = el("a", "lt-phone", t.phone || "");
    tel.href = "tel:" + String(t.phone || "").replace(/[^0-9]/g, "");
    if (t.slot) row("테스트 일시", el("strong", "lt-slot", slotLabel(t.slot)));
    row("연락처", tel);
    if (t.wantTime) row("희망 시간", document.createTextNode(t.wantTime));
    if (t.memo) row("남긴 말씀", el("span", "lt-memo", t.memo));
    if (done && t.doneAt) row("처리한 날", document.createTextNode(ltWhen(t.doneAt)));
    li.appendChild(rows);

    const act = el("div", "admin-actions lt-actions");
    if (/^01/.test(t.phone || "")) act.appendChild(btn("감사 문자 쓰기", "", () => openThanks(t)));
    act.appendChild(btn(done ? "새 신청으로 되돌리기" : "처리완료", done ? "" : "ok", async () => {
      try {
        await dbApi.updateDoc(dbApi.doc(db, "leveltests", t.id), done
          ? { status: "new", doneAt: dbApi.deleteField() }
          : { status: "done", doneAt: dbApi.serverTimestamp() });
        await loadLevelTests();
      } catch (err) { say(errorText(err), "error"); }
    }));
    act.appendChild(btn("삭제", "danger", async () => {
      if (!confirm("'" + (t.name || "") + "' 학생의 레벨테스트 신청을 지울까요? 지우면 되돌릴 수 없어요." + (t.slot ? "\n(" + slotLabel(t.slot) + " 시간은 다시 신청할 수 있게 열려요.)" : ""))) return;
      try {
        const batch = dbApi.writeBatch(db);
        batch.delete(dbApi.doc(db, "leveltests", t.id));
        if (t.slot) batch.delete(dbApi.doc(db, "ltslots", t.slot));
        await batch.commit();
        await loadLevelTests();
        await loadBlocks();
      } catch (err) { say(errorText(err), "error"); }
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

$("lt-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  ltFilter = b.dataset.filter;
  drawLevelTests();
});

$("pop-lt-link").addEventListener("click", () => {
  popForm.linkUrl.value = "leveltest.html";
  if (!popForm.linkText.value.trim()) popForm.linkText.value = "레벨테스트 신청하기";
  popForm.linkUrl.dispatchEvent(new Event("input", { bubbles: true }));
});

// ---------------- 레벨테스트 시간 막기 (전화 예약) ----------------
// ltclosed/{YYYY-MM-DD_HH} 로 저장해요. ltslots 에 넣으면 휴대폰 알림이 "새 신청"으로 잘못 울려서 따로 둬요.
// 누구나 읽을 수 있는 곳이라 이름·연락처는 저장하지 않아요.
let ltBooked = new Set(), ltBlocked = new Set(), ltOffDays = new Set();
const blockDay = $("lt-block-day");

async function loadBlocks() {
  const from = (c) => dbApi.getDocs(dbApi.query(dbApi.collection(db, c), dbApi.where("date", ">=", kstToday())));
  const [slots, offs] = await Promise.all([from("ltslots"), from("ltclosed")]);
  const ids = offs.docs.map((d) => d.id);
  ltBooked = new Set(slots.docs.map((d) => d.id));
  ltBlocked = new Set(ids.filter((id) => id.includes("_")));
  ltOffDays = new Set(ids.filter((id) => !id.includes("_")));
  blockDay.min = kstToday();
  if (!blockDay.value) blockDay.value = kstToday();
  drawBlocks();
}

async function setBlock(id, on) {
  try {
    const ref = dbApi.doc(db, "ltclosed", id);
    if (on) {
      // 그 사이 홈페이지로 신청이 들어왔으면 막지 않고 알려 드려요
      await loadBlocks();
      if (ltBooked.has(id)) { say(slotLabel(id) + "은 방금 홈페이지로 신청이 들어온 시간이에요. 신청 목록을 확인해 주세요.", "error"); await loadLevelTests(); return; }
      await dbApi.setDoc(ref, { date: id.slice(0, 10) });
    } else await dbApi.deleteDoc(ref);
    await loadBlocks();
    say(slotLabel(id) + (on ? " 시간을 막았어요." : " 시간을 다시 열었어요."), "ok");
  } catch (err) { say(errorText(err), "error"); }
}

function drawBlocks() {
  const box = $("lt-block-times"), day = blockDay.value;
  box.innerHTML = "";
  const hours = day ? SLOT_HOURS[weekday(day)] : [];
  if (!day) box.appendChild(el("p", "muted", "날짜를 골라 주세요."));
  else if (ltOffDays.has(day)) box.appendChild(el("p", "muted", "쉬는 날로 지정되어 있어서 이미 신청을 받지 않아요."));
  else if (!hours.length) box.appendChild(el("p", "muted", "일요일은 원래 신청을 받지 않아요."));
  else hours.forEach((h) => {
    const id = slotId(day, h);
    const booked = ltBooked.has(id), blocked = ltBlocked.has(id), past = isPast(day, h);
    const b = el("button", "lt-time" + (blocked ? " blocked" : ""));
    b.type = "button";
    b.appendChild(el("span", "", (h < 12 ? "오전 " : "오후 ") + (h > 12 ? h - 12 : h) + ":00"));
    b.appendChild(el("small", "", booked ? "신청 있음" : blocked ? "막음" : past ? "지난 시간" : "신청 가능"));
    b.disabled = booked || past;
    b.setAttribute("aria-pressed", String(blocked));
    b.addEventListener("click", () => { b.disabled = true; setBlock(id, !blocked); });
    box.appendChild(b);
  });

  const list = $("lt-block-list");
  list.innerHTML = "";
  const ids = [...ltBlocked].filter((id) => !isPast(id.slice(0, 10), id.slice(11))).sort();
  if (!ids.length) { list.appendChild(el("p", "muted lt-empty", "지금 막아 둔 시간이 없어요.")); return; }
  const ul = el("ul", "admin-list");
  ids.forEach((id) => {
    const li = el("li");
    const info = el("div", "admin-info");
    info.appendChild(el("strong", "", slotLabel(id)));
    li.appendChild(info);
    const act = el("div", "admin-actions");
    act.appendChild(btn("다시 열기", "", () => setBlock(id, false)));
    li.appendChild(act);
    ul.appendChild(li);
  });
  list.appendChild(ul);
}
// 날짜를 바꿀 때마다 새로 들어온 신청까지 다시 확인해요
blockDay.addEventListener("change", () => { drawBlocks(); loadBlocks().catch((err) => say(errorText(err), "error")); });

// ---------------- 레벨테스트 쉬는 날 ----------------
// ltclosed/{YYYY-MM-DD} 하루에 하나씩 저장해요. 신청서 달력에서 그 날짜는 "휴무"가 돼요.
const WDK = "일월화수목금토";
function dayText(d) { return Number(d.slice(5, 7)) + "/" + Number(d.slice(8)) + "(" + WDK[weekday(d)] + ")"; }

async function loadClosed() {
  const q = dbApi.query(dbApi.collection(db, "ltclosed"), dbApi.where("date", ">=", kstDay(0)), dbApi.orderBy("date"));
  const snap = await dbApi.getDocs(q);
  const days = snap.docs.filter((d) => !d.id.includes("_")).map((d) => ({ date: d.id, reason: d.data().reason || "" }));
  // 이어진 날짜 + 같은 사유는 한 줄로 묶어요
  const groups = [];
  days.forEach((d) => {
    const g = groups[groups.length - 1];
    if (g && g.reason === d.reason && addDays(g.to, 1) === d.date) { g.to = d.date; g.days.push(d.date); }
    else groups.push({ from: d.date, to: d.date, reason: d.reason, days: [d.date] });
  });
  const box = $("lt-closed-list");
  box.innerHTML = "";
  if (!groups.length) { box.appendChild(el("p", "muted lt-empty", "앞으로 지정된 쉬는 날이 없어요.")); return; }
  const ul = el("ul", "admin-list");
  groups.forEach((g) => {
    const li = el("li");
    const info = el("div", "admin-info");
    info.appendChild(el("strong", "", dayText(g.from) + (g.to !== g.from ? " ~ " + dayText(g.to) + " · " + g.days.length + "일" : "")));
    if (g.reason) info.appendChild(el("span", "muted", g.reason));
    li.appendChild(info);
    const act = el("div", "admin-actions");
    act.appendChild(btn("삭제", "danger", async () => {
      if (!confirm(dayText(g.from) + (g.to !== g.from ? " ~ " + dayText(g.to) : "") + " 쉬는 날을 지울까요? 그 날짜에 다시 신청을 받아요.")) return;
      try {
        const batch = dbApi.writeBatch(db);
        g.days.forEach((d) => batch.delete(dbApi.doc(db, "ltclosed", d)));
        await batch.commit();
        await loadClosed();
        await loadBlocks();
      } catch (err) { say(errorText(err), "error"); }
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

$("lt-closed-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const from = f.from.value, to = f.to.value || f.from.value;
  if (!from) return;
  if (to < from) { say("마지막 날이 시작일보다 빨라요.", "error"); return; }
  const days = [];
  for (let d = from; d <= to && days.length <= 200; d = addDays(d, 1)) days.push(d);
  if (days.length > 120) { say("한 번에 120일까지만 넣을 수 있어요.", "error"); return; }
  try {
    const batch = dbApi.writeBatch(db);
    days.forEach((d) => batch.set(dbApi.doc(db, "ltclosed", d), { date: d, reason: f.reason.value.trim() }));
    await batch.commit();
    f.reset();
    say("쉬는 날을 추가했어요. (" + days.length + "일)", "ok");
    await loadClosed();
    await loadBlocks();
  } catch (err) { say(errorText(err), "error"); }
});

// ---------------- Q&A 자주 묻는 질문 ----------------
const faqForm = $("faq-form");
let faqList = [];
let faqEditing = null;

function resetFaqForm() {
  const cat = faqForm.category.value;
  faqEditing = null;
  faqForm.reset();
  faqForm.category.value = cat;
  $("faq-form-title").textContent = "자주 묻는 질문 올리기";
  $("faq-edit-note").hidden = true;
  $("faq-cancel").hidden = true;
  faqForm.querySelector("button[type=submit]").textContent = "질문 올리기";
}
$("faq-cancel").addEventListener("click", () => { resetFaqForm(); say(""); });

function startFaqEdit(f) {
  faqEditing = f;
  ["category", "q", "a", "linkText", "linkUrl"].forEach((k) => { faqForm[k].value = f[k] || ""; });
  $("faq-form-title").textContent = "자주 묻는 질문 고치기";
  $("faq-edit-note").textContent = "'" + f.q + "' 질문을 고치는 중이에요. 다 고친 뒤 '수정 저장'을 눌러 주세요.";
  $("faq-edit-note").hidden = false;
  $("faq-cancel").hidden = false;
  faqForm.querySelector("button[type=submit]").textContent = "수정 저장";
  $("panel-faq").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadFaq() {
  const snap = await dbApi.getDocs(dbApi.query(dbApi.collection(db, "faqs"), dbApi.orderBy("order")));
  faqList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const defaults = (typeof ACADEMY !== "undefined" && ACADEMY.faq) || [];
  const cats = [...new Set((faqList.length ? faqList : defaults).map((f) => f.category))];
  const dl = $("faq-cats");
  dl.innerHTML = "";
  cats.forEach((c) => { const o = el("option"); o.value = c; dl.appendChild(o); });

  const box = $("admin-faq");
  box.innerHTML = "";
  faqForm.hidden = !faqList.length && !!defaults.length;
  if (faqForm.hidden) {
    // 기본 질문이 보이는 중: 먼저 가져와야 새 질문을 올려도 기본 질문이 사라지지 않아요
    box.appendChild(el("p", "muted", "지금 홈페이지에는 기본 질문 " + defaults.length + "개가 보여요. 아래 버튼을 누르면 여기서 고치고, 지우고, 새로 추가할 수 있어요."));
    box.appendChild(btn("기본 질문 가져와서 관리 시작하기", "ok", async () => {
      try {
        const batch = dbApi.writeBatch(db);
        defaults.forEach((f, i) => batch.set(dbApi.doc(db, "faqs", "default-" + String(i).padStart(2, "0")), {
          category: f.category, q: f.q, a: f.a, linkText: f.linkText || "", linkUrl: f.linkUrl || "", order: i
        }));
        await batch.commit();
        say("기본 질문을 가져왔어요. 이제 고치거나 추가할 수 있어요.", "ok");
        await loadFaq();
      } catch (err) { say(errorText(err), "error"); }
    }));
    return;
  }
  cats.forEach((c) => {
    const items = faqList.filter((f) => f.category === c);
    box.appendChild(el("h4", "admin-group", c + " (" + items.length + ")"));
    const ul = el("ul", "admin-list");
    items.forEach((f, i) => {
      const li = el("li");
      const info = el("div", "admin-info");
      info.appendChild(el("strong", "", f.q));
      info.appendChild(el("span", "muted", f.a.replace(/\s+/g, " ").slice(0, 70)));
      li.appendChild(info);
      const act = el("div", "admin-actions");
      const swap = async (other) => {
        try {
          const batch = dbApi.writeBatch(db);
          batch.update(dbApi.doc(db, "faqs", f.id), { order: other.order });
          batch.update(dbApi.doc(db, "faqs", other.id), { order: f.order });
          await batch.commit();
          await loadFaq();
        } catch (err) { say(errorText(err), "error"); }
      };
      if (i > 0) act.appendChild(btn("▲", "", () => swap(items[i - 1])));
      if (i < items.length - 1) act.appendChild(btn("▼", "", () => swap(items[i + 1])));
      act.appendChild(btn("수정", "", () => startFaqEdit(f)));
      act.appendChild(btn("삭제", "danger", async () => {
        const last = faqList.length === 1 && defaults.length;
        if (!confirm("'" + f.q + "' 질문을 지울까요?" + (last ? "\n(마지막 질문을 지우면 홈페이지에 기본 질문이 다시 보여요.)" : ""))) return;
        try {
          await dbApi.deleteDoc(dbApi.doc(db, "faqs", f.id));
          if (faqEditing && faqEditing.id === f.id) resetFaqForm();
          say("질문을 지웠어요.", "ok");
          await loadFaq();
        } catch (err) { say(errorText(err), "error"); }
      }));
      li.appendChild(act);
      ul.appendChild(li);
    });
    box.appendChild(ul);
  });
}

faqForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => faqForm[k].value.trim();
  const linkUrl = safeLink(v("linkUrl"));
  if (v("linkUrl") && !linkUrl) { say("버튼 링크는 https:// 로 시작하는 주소, 전화번호, 또는 about.html#tuition 처럼 적어 주세요.", "error"); return; }
  const data = { category: v("category"), q: v("q"), a: v("a"), linkText: v("linkText"), linkUrl };
  const submit = faqForm.querySelector("button[type=submit]");
  submit.disabled = true;
  try {
    if (faqEditing) await dbApi.updateDoc(dbApi.doc(db, "faqs", faqEditing.id), data);
    else await dbApi.addDoc(dbApi.collection(db, "faqs"), { ...data, order: faqList.reduce((m, f) => Math.max(m, f.order), -1) + 1 });
    say(faqEditing ? "질문을 고쳤어요." : "질문을 올렸어요. Q&A 페이지에서 확인해 보세요.", "ok");
    resetFaqForm();
    await loadFaq();
  } catch (err) { say(errorText(err), "error"); }
  submit.disabled = false;
});

// ---------------- Q&A 방문자 질문 ----------------
// questions: 들어온 질문(이름·연락처 있음, 관리자만 봄) / qna: 공개한 답변(같은 id, 이름은 가림)
let askList = [];
let askFilter = "new";

function maskName(n) {
  const c = [...String(n || "").trim()];
  return c.length ? c[0] + "○".repeat(Math.min(Math.max(c.length - 1, 1), 2)) : "익명";
}

async function loadQuestions() {
  const [qs, as] = await Promise.all([
    dbApi.getDocs(dbApi.query(dbApi.collection(db, "questions"), dbApi.orderBy("createdAt", "desc"))),
    dbApi.getDocs(dbApi.collection(db, "qna"))
  ]);
  const pub = {};
  as.docs.forEach((d) => { pub[d.id] = d.data(); });
  askList = qs.docs.map((d) => ({ id: d.id, ...d.data(), pub: pub[d.id] }));
  drawQuestions();
}

function drawQuestions() {
  const fresh = askList.filter((t) => t.status !== "done").length;
  $("ask-badge").textContent = fresh ? String(fresh) : "";
  $("ask-tabs").querySelectorAll("button").forEach((b) => {
    const f = b.dataset.filter;
    const n = askList.filter((t) => !f || (f === "done") === (t.status === "done")).length;
    b.textContent = (f === "new" ? "새 질문" : f === "done" ? "답변완료" : "전체") + " " + n;
    b.classList.toggle("active", f === askFilter);
  });
  const box = $("admin-questions");
  box.innerHTML = "";
  const items = askList.filter((t) => !askFilter || (askFilter === "done") === (t.status === "done"));
  if (!items.length) { box.appendChild(el("p", "muted lt-empty", askFilter === "new" ? "새로 들어온 질문이 없어요." : "아직 질문이 없어요.")); return; }
  const ul = el("ul", "lt-list");
  items.forEach((t) => {
    const isDone = t.status === "done";
    const li = el("li", "lt-item" + (isDone ? " is-done" : ""));
    const head = el("div", "lt-head");
    head.appendChild(el("strong", "lt-name", t.name));
    head.appendChild(el("span", "tag", t.reply === "private" ? "비공개 답변 원함" : "공개 답변 원함"));
    if (t.pub) head.appendChild(el("span", "pop-state", "공개 중"));
    else if (isDone) head.appendChild(el("span", "pop-state off", "답변완료"));
    head.appendChild(el("span", "lt-when", ltWhen(t.createdAt)));
    li.appendChild(head);

    const rows = el("dl", "lt-rows");
    const add = (k, node) => { const dd = el("dd"); dd.appendChild(node); rows.append(el("dt", "", k), dd); };
    if (t.phone) {
      const tel = el("a", "lt-phone", t.phone);
      tel.href = "tel:" + t.phone.replace(/[^0-9]/g, "");
      add("연락처", tel);
    }
    add("질문", el("span", "lt-memo", t.question));
    li.appendChild(rows);

    // 공개 답변 쓰기 (비공개를 원한 질문에는 보이지 않아요)
    let qBox, aBox;
    if (t.reply !== "private") {
      const field = (name, value, max) => {
        const l = el("label", "ask-edit", name);
        const ta = el("textarea", "ask-answer");
        ta.value = value; ta.maxLength = max;
        l.appendChild(ta);
        li.appendChild(l);
        return ta;
      };
      qBox = field("홈페이지에 보일 질문 (이름·학교처럼 누구인지 알 수 있는 말은 빼 주세요)", t.pub ? t.pub.question : t.question, 1000);
      aBox = field("답변", t.pub ? t.pub.answer : "", 3000);
    }

    const act = el("div", "admin-actions lt-actions");
    const run = async (fn, okText) => {
      try { await fn(); await loadQuestions(); say(okText, "ok"); }
      catch (err) { say(errorText(err), "error"); }
    };
    const qRef = dbApi.doc(db, "questions", t.id), pRef = dbApi.doc(db, "qna", t.id);
    if (aBox) act.appendChild(btn(t.pub ? "답변 고쳐서 저장" : "답변 공개", "ok", () => {
      if (!qBox.value.trim() || !aBox.value.trim()) { say("질문과 답변을 모두 적어 주세요.", "error"); return; }
      run(async () => {
        const batch = dbApi.writeBatch(db);
        batch.set(pRef, { name: maskName(t.name), question: qBox.value.trim(), answer: aBox.value.trim(), answeredAt: t.pub ? t.pub.answeredAt : dbApi.serverTimestamp() });
        batch.update(qRef, { status: "done", doneAt: dbApi.serverTimestamp() });
        await batch.commit();
      }, "답변을 공개했어요. Q&A 페이지에서 확인해 보세요.");
    }));
    if (t.pub) act.appendChild(btn("공개 취소", "", () => run(() => dbApi.deleteDoc(pRef), "홈페이지에서 내렸어요.")));
    else act.appendChild(btn(isDone ? "새 질문으로 되돌리기" : "답변완료", "", () => run(() => dbApi.updateDoc(qRef, isDone
      ? { status: "new", doneAt: dbApi.deleteField() }
      : { status: "done", doneAt: dbApi.serverTimestamp() }), "저장했어요.")));
    act.appendChild(btn("삭제", "danger", () => {
      if (!confirm("'" + t.name + "' 님의 질문을 지울까요? 지우면 되돌릴 수 없어요." + (t.pub ? "\n(홈페이지에 공개한 답변도 함께 지워져요.)" : ""))) return;
      run(async () => {
        const batch = dbApi.writeBatch(db);
        batch.delete(qRef); batch.delete(pRef);
        await batch.commit();
        dbApi.deleteDoc(dbApi.doc(db, "askpings", t.id)).catch((err) => console.warn(err)); // 알림용 표시도 정리
      }, "질문을 지웠어요.");
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

$("ask-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  askFilter = b.dataset.filter;
  drawQuestions();
});

// ---------------- 합격 후기 ----------------
// stories: 들어온 후기(이름·연락처 있음, 관리자만 봄) / storypub: 공개한 후기(같은 id, 이름은 가림)
let storyList = [];
let storyFilter = "new";
const storyState = (t) => (t.pub ? "open" : t.status === "new" ? "new" : "hold");

async function loadStories() {
  const [ss, ps] = await Promise.all([
    dbApi.getDocs(dbApi.query(dbApi.collection(db, "stories"), dbApi.orderBy("createdAt", "desc"))),
    dbApi.getDocs(dbApi.collection(db, "storypub"))
  ]);
  const pub = {};
  ps.docs.forEach((d) => { pub[d.id] = d.data(); });
  storyList = ss.docs.map((d) => ({ id: d.id, ...d.data(), pub: pub[d.id] }));
  drawStories();
}

function drawStories() {
  const count = (f) => storyList.filter((t) => storyState(t) === f).length;
  $("st-badge").textContent = count("new") ? String(count("new")) : "";
  $("st-tabs").querySelectorAll("button").forEach((b) => {
    const f = b.dataset.filter;
    b.textContent = { new: "새 후기", open: "공개 중", hold: "공개 안 함" }[f] + " " + count(f);
    b.classList.toggle("active", f === storyFilter);
  });
  const box = $("admin-stories");
  box.innerHTML = "";
  const items = storyList.filter((t) => storyState(t) === storyFilter);
  if (!items.length) { box.appendChild(el("p", "muted lt-empty", storyFilter === "new" ? "새로 들어온 후기가 없어요." : "아직 후기가 없어요.")); return; }
  const ul = el("ul", "lt-list");
  items.forEach((t) => {
    const li = el("li", "lt-item" + (t.status === "new" ? "" : " is-done"));
    const head = el("div", "lt-head");
    head.append(el("strong", "lt-name", t.name), el("span", "tag", t.who), el("span", "lt-school", t.year + "학년도 " + t.type), el("span", "lt-when", ltWhen(t.createdAt)));
    li.appendChild(head);
    const rows = el("dl", "lt-rows");
    const tel = el("a", "lt-phone", t.phone);
    tel.href = "tel:" + t.phone.replace(/[^0-9]/g, "");
    const dd = el("dd");
    dd.appendChild(tel);
    rows.append(el("dt", "", "연락처"), dd, el("dt", "", "보일 이름"), el("dd", "", maskName(t.name) + (t.who === "학부모" ? " 학부모님" : " 학생")));
    li.appendChild(rows);

    const field = (name, node, value, max) => {
      const l = el("label", "ask-edit", name);
      node.value = value; node.maxLength = max;
      l.appendChild(node);
      li.appendChild(l);
      return node;
    };
    const school = field("합격한 학교", el("input", "ask-answer story-school"), (t.pub || t).school, 40);
    const body = field("홈페이지에 보일 후기 (맞춤법이나 개인정보만 고쳐 주세요)", el("textarea", "ask-answer"), (t.pub || t).body, 2000);

    const sRef = dbApi.doc(db, "stories", t.id), pRef = dbApi.doc(db, "storypub", t.id);
    const run = async (fill, okText) => {
      try {
        const batch = dbApi.writeBatch(db);
        fill(batch);
        await batch.commit();
        await loadStories();
        say(okText, "ok");
      } catch (err) { say(errorText(err), "error"); }
    };
    const act = el("div", "admin-actions lt-actions");
    act.appendChild(btn(t.pub ? "고쳐서 저장" : "홈페이지에 공개", "ok", () => {
      if (!school.value.trim() || !body.value.trim()) { say("학교 이름과 후기를 모두 적어 주세요.", "error"); return; }
      run((b) => {
        b.set(pRef, { name: maskName(t.name), who: t.who, type: t.type, year: t.year, school: school.value.trim(), body: body.value.trim(), publishedAt: t.pub ? t.pub.publishedAt : dbApi.serverTimestamp() });
        b.update(sRef, { status: "done" });
      }, "후기를 공개했어요. 합격 후기 페이지에서 확인해 보세요.");
    }));
    if (t.pub) act.appendChild(btn("공개 취소", "", () => run((b) => { b.delete(pRef); b.update(sRef, { status: "done" }); }, "홈페이지에서 내렸어요. '공개 안 함'에 남아 있어요.")));
    else if (t.status === "new") act.appendChild(btn("공개 안 함", "", () => run((b) => b.update(sRef, { status: "done" }), "공개하지 않고 넘겼어요.")));
    act.appendChild(btn("삭제", "danger", () => {
      if (!confirm("'" + t.name + "' 님의 후기를 지울까요? 지우면 되돌릴 수 없어요." + (t.pub ? "\n(홈페이지에 공개한 후기도 함께 지워져요.)" : ""))) return;
      run((b) => { b.delete(sRef); b.delete(pRef); }, "후기를 지웠어요.");
    }));
    li.appendChild(act);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}

$("st-tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  storyFilter = b.dataset.filter;
  drawStories();
});
$("st-copy").addEventListener("click", async () => {
  const url = "https://etenglish.com/stories.html#write";
  try { await navigator.clipboard.writeText(url); say("후기 쓰기 주소를 복사했어요. 카카오톡에 붙여 넣어 보내세요.", "ok"); }
  catch (err) { say("이 주소를 보내 주세요: " + url, "info"); }
});
