// 레벨테스트 신청서: 적은 내용을 Firebase(leveltests)에 저장해요. 관리자 페이지에서만 볼 수 있어요. (고칠 필요 없어요)
import { ready, db, dbApi } from "./fb.js";

const $ = (id) => document.getElementById(id);
const form = $("lt-form");
const msg = $("lt-msg");

function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
}

// 학원 전화번호는 info.js 에서 가져와요
const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
if (A.phone) { const t = $("lt-tel"); t.textContent = A.phone; t.href = "tel:" + A.phone.replace(/[^0-9+]/g, ""); }

// 010-1234-5678 처럼 보기 좋게
function prettyPhone(n) {
  if (/^02\d{7,8}$/.test(n)) return n.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  return n.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => String(form[k].value || "").trim();
  const digits = v("phone").replace(/[^0-9]/g, "");
  if (!v("name")) { say("학생 이름을 적어 주세요.", "error"); form.name.focus(); return; }
  if (!v("grade")) { say("학년을 골라 주세요.", "error"); form.grade.focus(); return; }
  if (!/^0\d{8,10}$/.test(digits)) { say("학부모 연락처를 확인해 주세요. (예: 010-1234-5678)", "error"); form.phone.focus(); return; }
  if (!form.agree.checked) { say("개인정보 수집·이용에 동의해 주셔야 신청할 수 있어요.", "error"); form.agree.focus(); return; }
  if (!ready) { say("지금은 신청서를 보낼 수 없어요. 전화로 신청해 주세요.", "error"); return; }
  if (v("website")) { done(); return; } // 자동 스팸 프로그램은 조용히 무시해요

  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  say("보내는 중...");
  try {
    await dbApi.addDoc(dbApi.collection(db, "leveltests"), {
      name: v("name"),
      grade: v("grade"),
      school: v("school"),
      phone: prettyPhone(digits),
      wantTime: v("wantTime"),
      memo: v("memo"),
      agree: true,
      status: "new",
      createdAt: dbApi.serverTimestamp()
    });
    done();
  } catch (err) {
    console.warn(err);
    btn.disabled = false;
    say("신청서를 보내지 못했어요. 잠시 후 다시 시도하시거나 전화로 신청해 주세요.", "error");
  }
});

function done() {
  form.hidden = true;
  say("신청이 접수되었어요. 확인 후 학부모님께 전화로 날짜와 시간을 안내해 드릴게요. 감사합니다!", "ok");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
