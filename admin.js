// 관리자 페이지: 회원 승인, 수업 영상 추가/삭제 (고칠 필요 없어요)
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

document.querySelectorAll(".admin-tabs .tab").forEach((t) =>
  t.addEventListener("click", () => {
    document.querySelectorAll(".admin-tabs .tab").forEach((x) => x.classList.toggle("active", x === t));
    $("panel-members").hidden = t.dataset.panel !== "panel-members";
    $("panel-videos").hidden = t.dataset.panel !== "panel-videos";
  })
);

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
      await loadMembers();
      await loadVideos();
      say("");
      panel.hidden = false;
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

async function loadMembers() {
  const snap = await dbApi.getDocs(dbApi.collection(db, "users"));
  const users = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  users.sort((a, b) => ((b.createdAt && b.createdAt.seconds) || 0) - ((a.createdAt && a.createdAt.seconds) || 0));
  const pending = users.filter((u) => !u.approved);
  const approved = users.filter((u) => u.approved);
  $("pending-count").textContent = pending.length ? String(pending.length) : "";

  function row(u, actions) {
    const li = el("li");
    const info = el("div", "admin-info");
    info.appendChild(el("strong", "", u.name || "(이름 없음)"));
    info.appendChild(el("span", "muted", u.email || ""));
    li.appendChild(info);
    const act = el("div", "admin-actions");
    actions.forEach((a) => act.appendChild(a));
    li.appendChild(act);
    return li;
  }
  const setApproved = (u, v) => async () => {
    try {
      await dbApi.updateDoc(dbApi.doc(db, "users", u.id), { approved: v });
      await loadMembers();
    } catch (err) { say(errorText(err), "error"); }
  };
  const remove = (u) => async () => {
    if (!confirm(u.name + " 학생의 가입 신청을 삭제할까요?")) return;
    try {
      await dbApi.deleteDoc(dbApi.doc(db, "users", u.id));
      await loadMembers();
    } catch (err) { say(errorText(err), "error"); }
  };

  const pl = $("pending-list");
  pl.innerHTML = "";
  pending.forEach((u) => pl.appendChild(row(u, [btn("승인", "ok", setApproved(u, true)), btn("삭제", "danger", remove(u))])));
  if (!pending.length) pl.appendChild(el("li", "muted", "기다리는 학생이 없어요."));

  const al = $("approved-list");
  al.innerHTML = "";
  approved.forEach((u) => al.appendChild(row(u, [btn("승인 취소", "", setApproved(u, false))])));
  if (!approved.length) al.appendChild(el("li", "muted", "아직 승인된 학생이 없어요."));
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
  if (!vids.length) box.appendChild(el("p", "muted", "아직 올린 영상이 없어요."));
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
        if (!confirm("'" + v.title + "' 영상을 목록에서 뺄까요?")) return;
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
  if (!/^https?:\/\//i.test(link)) { say("영상 주소는 https:// 로 시작해야 해요.", "error"); return; }
  if (!window.youtubeId(link) && !confirm("유튜브 주소가 아닌 것 같아요. 그래도 추가할까요? (새 창으로 열리는 링크로 보여요)")) return;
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
    say("영상을 추가했어요.", "ok");
    await loadVideos();
  } catch (err) { say(errorText(err), "error"); }
});
