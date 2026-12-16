// 관리자 페이지: 시험 결과, 선생님별 수업 영상(네이버 카페 링크) 추가/삭제 (고칠 필요 없어요)
import { ready, auth, db, authApi, dbApi, errorText } from "./fb.js";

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
      say("");
      panel.hidden = false;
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
