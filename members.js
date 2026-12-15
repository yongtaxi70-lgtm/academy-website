// 회원 로그인 / 가입 / 수업 영상 불러오기 (고칠 필요 없어요)
import { ready, auth, db, authApi, dbApi, errorText } from "./fb.js";

const $ = (id) => document.getElementById(id);
const msg = $("member-msg");
const loginForm = $("login-form");
const signupForm = $("signup-form");
const box = $("member-box");
const bar = $("member-bar");
const area = $("video-area");

function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
}
function showForm(id) {
  loginForm.hidden = id !== "login-form";
  signupForm.hidden = id !== "signup-form";
}
document.querySelectorAll("[data-show]").forEach((b) =>
  b.addEventListener("click", () => { say(""); showForm(b.dataset.show); })
);

if (!ready) {
  say("회원 기능을 준비하고 있어요. 조금만 기다려 주세요.", "info");
} else {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(loginForm);
    say("로그인 중...");
    try {
      await authApi.signInWithEmailAndPassword(auth, f.get("email").trim(), f.get("password"));
    } catch (err) { say(errorText(err), "error"); }
  });

  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(signupForm);
    const name = String(f.get("name") || "").trim().slice(0, 30);
    say("가입 신청 중...");
    try {
      const cred = await authApi.createUserWithEmailAndPassword(auth, f.get("email").trim(), f.get("password"));
      await authApi.updateProfile(cred.user, { displayName: name });
      await dbApi.setDoc(dbApi.doc(db, "users", cred.user.uid), {
        name: name,
        email: cred.user.email,
        approved: false,
        createdAt: dbApi.serverTimestamp()
      });
      check(cred.user);
    } catch (err) { say(errorText(err), "error"); }
  });

  $("reset-btn").addEventListener("click", async () => {
    const email = loginForm.email.value.trim();
    if (!email) { say("이메일을 먼저 적고 '비밀번호 찾기'를 눌러 주세요.", "error"); return; }
    try {
      await authApi.sendPasswordResetEmail(auth, email);
      say("비밀번호 재설정 메일을 보냈어요. 메일함을 확인해 주세요.", "ok");
    } catch (err) { say(errorText(err), "error"); }
  });

  $("logout-btn").addEventListener("click", () => authApi.signOut(auth));

  authApi.onAuthStateChanged(auth, (user) => {
    if (!user) {
      bar.hidden = true;
      $("admin-link").hidden = true;
      area.hidden = true;
      box.hidden = false;
      say("로그인하면 수업 영상을 볼 수 있어요.", "info");
      showForm("login-form");
      return;
    }
    check(user);
  });
}

async function check(user) {
  showForm("");
  box.hidden = false;
  bar.hidden = false;
  $("member-name").textContent = (user.displayName || user.email) + " 님";
  say("회원 정보를 확인하는 중...");
  try {
    const snap = await dbApi.getDoc(dbApi.doc(db, "users", user.uid));
    const approved = snap.exists() && snap.data().approved === true;
    const q = dbApi.query(dbApi.collection(db, "videos"), dbApi.orderBy("createdAt", "desc"));
    let vs;
    if (approved) {
      vs = await dbApi.getDocs(q);
    } else {
      // 승인 전이라도 원장님(관리자)은 영상을 볼 수 있어요. 학생이면 여기서 막혀요.
      try { vs = await dbApi.getDocs(q); } catch (e) { vs = null; }
      if (!vs) {
        area.hidden = true;
        msg.innerHTML = "";
        msg.className = "member-msg info";
        msg.append("가입 신청이 접수됐어요. 원장님이 승인하면 수업 영상을 볼 수 있어요.");
        const tip = document.createElement("small");
        tip.className = "admin-tip";
        tip.innerHTML = '원장님이신가요? <a href="admin.html">관리자 페이지</a>에서 로그인해 주세요.';
        msg.append(tip);
        return;
      }
      $("admin-link").hidden = false;
    }
    box.hidden = true;
    area.hidden = false;
    window.renderVideos(vs.docs.map((d) => d.data()));
  } catch (err) {
    say(errorText(err), "error");
  }
}
