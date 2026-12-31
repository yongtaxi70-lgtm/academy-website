// 합격 후기 페이지: 공개된 후기 보기 + 후기 쓰기 (고칠 필요 없어요)
// 보낸 후기는 stories 에 저장돼 관리자만 볼 수 있고, 관리자가 공개한 것만 storypub 에서 보여요.
import { ready, db, dbApi } from "./fb.js";

const $ = (id) => document.getElementById(id);
const A = typeof ACADEMY !== "undefined" ? ACADEMY : {};
const PAGE = 10;

// ---------------- 후기 보기 ----------------
let stories = [], type = "", shown = PAGE;
function draw() {
  const types = ["국제고", "외고", "전국 자사고", "그 외"].filter((t) => stories.some((s) => s.type === t));
  const tabs = $("story-tabs");
  tabs.innerHTML = "";
  if (types.length > 1) ["", ...types].forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "tab" + (t === type ? " active" : "");
    b.textContent = t || "전체";
    b.addEventListener("click", () => { type = t; shown = PAGE; draw(); });
    tabs.appendChild(b);
  });
  const list = stories.filter((s) => !type || s.type === type);
  $("story-list").replaceChildren(...list.slice(0, shown).map((s) => window.storyCard(s)));
  $("story-more").hidden = list.length <= shown;
}
$("story-more").addEventListener("click", () => { shown += PAGE; draw(); });

function empty() {
  $("story-msg").textContent = "합격 후기를 준비하고 있어요. 합격한 학생과 학부모님의 첫 후기를 기다려요!";
  $("story-msg").hidden = false;
}
// 메뉴의 "후기 쓰기"나 첫 화면 카드로 들어오면 목록이 그려진 뒤 그 자리로 가요
function jump() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  if (id.startsWith("s-")) {
    const i = stories.findIndex((s) => "s-" + s.id === id);
    if (i >= shown) { shown = i + 1; draw(); }
  }
  const t = $(id);
  if (t) t.scrollIntoView();
}
if (ready) {
  dbApi.getDocs(dbApi.query(dbApi.collection(db, "storypub"), dbApi.orderBy("publishedAt", "desc"), dbApi.limit(200)))
    .then((s) => {
      stories = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      if (!stories.length) { empty(); return; }
      $("story-msg").hidden = true;
      draw();
    })
    .catch((err) => { console.warn(err); empty(); })
    .then(jump);
} else empty();

// ---------------- 후기 쓰기 ----------------
const form = $("write-form");
const msg = $("write-msg");
function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
  if (text && kind) msg.scrollIntoView({ behavior: "smooth", block: "center" });
}
if (A.phone) document.querySelectorAll(".write-tel").forEach((a) => { a.textContent = A.phone; a.href = "tel:" + A.phone.replace(/[^0-9+]/g, ""); });

// 입학 연도: 가을(9월)부터는 다음 해 입학이 먼저 보여요
const now = new Date(Date.now() + 9 * 3600e3);
const latest = now.getUTCFullYear() + (now.getUTCMonth() >= 8 ? 1 : 0);
for (let y = latest; y > latest - 10; y--) form.year.add(new Option(y + "학년도", String(y)));

function prettyPhone(n) {
  if (/^02\d{7,8}$/.test(n)) return n.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3");
  return n.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3");
}
function done() {
  form.hidden = true;
  say("후기를 잘 받았어요. 학원에서 확인한 뒤 이 페이지에 올려 드릴게요. 합격을 다시 한번 축하해요!", "ok");
}
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const v = (k) => String(form[k].value || "").trim();
  const digits = v("phone").replace(/[^0-9]/g, "");
  const stop = (text, k) => { say(text, "error"); if (k) form[k].focus({ preventScroll: true }); };
  if (!v("name")) return stop("학생 이름을 적어 주세요.", "name");
  if (!/^0\d{8,10}$/.test(digits)) return stop("연락처를 확인해 주세요. (예: 010-1234-5678)", "phone");
  if (!v("type")) return stop("합격한 학교가 국제고, 외고, 전국 자사고 중 어디인지 골라 주세요.");
  if (!v("school")) return stop("학교 이름을 적어 주세요.", "school");
  if (!v("body")) return stop("후기를 적어 주세요.", "body");
  if (!form.agree.checked) return stop("개인정보 수집·이용에 동의해 주셔야 보낼 수 있어요.", "agree");
  if (!form.open.checked) return stop("홈페이지 공개에 동의해 주셔야 후기를 올릴 수 있어요.", "open");
  if (v("website")) { done(); return; } // 자동 스팸 프로그램은 조용히 무시해요
  if (!ready) return stop("지금은 후기를 보낼 수 없어요. 학원으로 연락해 주세요.");
  const btn = form.querySelector("button[type=submit]");
  btn.disabled = true;
  say("보내는 중...");
  try {
    await dbApi.addDoc(dbApi.collection(db, "stories"), {
      who: v("who"), name: v("name"), phone: prettyPhone(digits),
      type: v("type"), school: v("school"), year: v("year"), body: v("body"),
      agree: true, open: true, status: "new", createdAt: dbApi.serverTimestamp()
    });
    done();
  } catch (err) {
    console.warn(err);
    btn.disabled = false;
    say("후기를 보내지 못했어요. 잠시 후 다시 시도하시거나 학원으로 연락해 주세요.", "error");
  }
});
