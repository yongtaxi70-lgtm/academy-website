// Q&A 페이지: 자주 묻는 질문 + 방문자 질문 남기기 + 공개 답변 (고칠 필요 없어요)
// 자주 묻는 질문은 관리자 페이지에서 올리고, 아직 없으면 info.js 의 faq 를 보여줘요.
import { ready, db, dbApi } from "./fb.js";
import { safeLink } from "./popup-ui.js?v=44";

const $ = (id) => document.getElementById(id);
const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

// 누르면 펼쳐지는 질문 한 줄
function row(title, extra, fill) {
  const li = el("li", "news-item");
  const head = el("button", "news-head");
  head.type = "button";
  head.setAttribute("aria-expanded", "false");
  head.append(el("span", "faq-q", "Q"), el("span", "notice-title", title));
  if (extra) head.appendChild(el("span", "faq-by", extra));
  head.appendChild(el("span", "news-arrow", "▾"));
  const body = el("div", "news-body");
  body.hidden = true;
  fill(body);
  head.addEventListener("click", () => {
    body.hidden = !body.hidden;
    li.classList.toggle("open", !body.hidden);
    head.setAttribute("aria-expanded", String(!body.hidden));
  });
  li.append(head, body);
  return li;
}

// ---------------- 자주 묻는 질문 ----------------
let faqs = A.faq || [];
let cat = "";
function drawFaq() {
  const cats = [...new Set(faqs.map((f) => f.category))];
  if (!cats.includes(cat)) cat = "";
  const tabs = $("faq-tabs");
  tabs.innerHTML = "";
  ["", ...cats].forEach((c) => {
    const b = el("button", "tab" + (c === cat ? " active" : ""), c || "전체");
    b.type = "button";
    b.addEventListener("click", () => { cat = c; drawFaq(); });
    tabs.appendChild(b);
  });
  const ul = $("faq-list");
  ul.innerHTML = "";
  // '전체'에서도 같은 분류끼리 모아서 보여줘요
  (cat ? [cat] : cats).flatMap((c) => faqs.filter((f) => f.category === c)).forEach((f) => ul.appendChild(row(f.q, "", (body) => {
    body.appendChild(el("p", "", f.a));
    const url = safeLink(f.linkUrl);
    if (url) {
      const a = el("a", "btn btn-primary", f.linkText || "자세히 보기");
      a.href = url;
      if (/^https?:/i.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
      body.appendChild(a);
    }
  })));
}
drawFaq();

// ---------------- 공개 답변 ----------------
let answers = [], shown = 10;
function drawAnswers() {
  $("answers").hidden = $("tab-answers").hidden = !answers.length;
  const ul = $("qna-list");
  ul.innerHTML = "";
  answers.slice(0, shown).forEach((x) => {
    const q = String(x.question || "");
    const first = q.split("\n")[0];
    const title = first.length > 60 ? first.slice(0, 60) + "…" : first;
    ul.appendChild(row(title, x.name, (body) => {
      if (title !== q) body.appendChild(el("p", "faq-ask", q));
      body.appendChild(el("p", "", x.answer));
    }));
  });
  $("qna-more").hidden = answers.length <= shown;
}
$("qna-more").addEventListener("click", () => { shown += 10; drawAnswers(); });

if (ready) {
  dbApi.getDocs(dbApi.query(dbApi.collection(db, "faqs"), dbApi.orderBy("order")))
    .then((s) => { if (!s.empty) { faqs = s.docs.map((d) => d.data()); drawFaq(); } })
    .catch((err) => console.warn(err));
  dbApi.getDocs(dbApi.query(dbApi.collection(db, "qna"), dbApi.orderBy("answeredAt", "desc"), dbApi.limit(100)))
    .then((s) => { answers = s.docs.map((d) => d.data()); drawAnswers(); })
    .catch((err) => console.warn(err));
}

// ---------------- 질문 남기기 ----------------
const form = $("ask-form");
const msg = $("ask-msg");
function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
  if (text && kind) msg.scrollIntoView({ behavior: "smooth", block: "center" });
}
if (A.phone) document.querySelectorAll(".ask-tel").forEach((a) => { a.textContent = A.phone; a.href = "tel:" + A.phone.replace(/[^0-9+]/g, ""); });
form.addEventListener("change", () => {
  const priv = form.reply.value === "private";
  $("ask-phone-req").hidden = !priv;
  $("ask-phone-opt").hidden = priv;
});

function prettyPhone(n) {
  if (/^02\d{7,8}$/.test(n)) return n.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  return n.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
}
function done() {
  form.hidden = true;
  say("질문이 접수되었어요. " + (form.reply.value === "private" ? "확인 후 남겨 주신 연락처로 답해 드릴게요." : "확인 후 이 페이지에 답변을 올려 드릴게요.") + " 감사합니다!", "ok");
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => String(form[k].value || "").trim();
  const digits = v("phone").replace(/[^0-9]/g, "");
  if (!v("name")) { say("이름을 적어 주세요.", "error"); form.name.focus({ preventScroll: true }); return; }
  if (v("reply") === "private" && !digits) { say("비공개 답변을 받으실 연락처를 적어 주세요.", "error"); form.phone.focus({ preventScroll: true }); return; }
  if (v("phone") && !/^0\d{8,10}$/.test(digits)) { say("연락처를 확인해 주세요. (예: 010-1234-5678)", "error"); form.phone.focus({ preventScroll: true }); return; }
  if (!v("question")) { say("질문을 적어 주세요.", "error"); form.question.focus({ preventScroll: true }); return; }
  if (!form.agree.checked) { say("개인정보 수집·이용에 동의해 주셔야 보낼 수 있어요.", "error"); return; }
  if (v("website")) { done(); return; } // 자동 스팸 프로그램은 조용히 무시해요
  if (!ready) { say("지금은 질문을 보낼 수 없어요. 전화로 문의해 주세요.", "error"); return; }
  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  say("보내는 중...");
  try {
    const ref = await dbApi.addDoc(dbApi.collection(db, "questions"), {
      name: v("name"),
      phone: digits ? prettyPhone(digits) : "",
      reply: v("reply"),
      question: v("question"),
      agree: true,
      status: "new",
      createdAt: dbApi.serverTimestamp()
    });
    // 학원 휴대폰 알림용 표시예요(질문 내용·연락처 없이 시간만). 실패해도 질문은 이미 접수됐어요.
    dbApi.setDoc(dbApi.doc(db, "askpings", ref.id), { at: dbApi.serverTimestamp() }).catch((err) => console.warn(err));
    done();
  } catch (err) {
    console.warn(err);
    btn.disabled = false;
    say("질문을 보내지 못했어요. 잠시 후 다시 시도하시거나 전화로 문의해 주세요.", "error");
  }
});

// 메뉴에서 "질문 남기기"로 바로 들어오면 목록이 그려진 뒤 그 자리로 가요
if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t && !t.hidden) t.scrollIntoView(); }
