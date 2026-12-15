// 수업 영상 목록 불러오기 (고칠 필요 없어요)
// 영상은 네이버 카페에 있고, 홈페이지는 선생님별 링크만 보여 줘요.
import { ready, db, dbApi, errorText } from "./fb.js";

const msg = document.getElementById("member-msg");
const area = document.getElementById("video-area");

function say(text, kind) {
  msg.textContent = text || "";
  msg.className = "member-msg" + (kind ? " " + kind : "");
  msg.hidden = !text;
}

if (!ready) {
  say("수업 영상 목록을 준비하고 있어요.", "info");
} else {
  (async () => {
    try {
      const q = dbApi.query(dbApi.collection(db, "videos"), dbApi.orderBy("createdAt", "desc"));
      const vs = await dbApi.getDocs(q);
      say("");
      area.hidden = false;
      window.renderVideos(vs.docs.map((d) => d.data()));
    } catch (err) {
      say(errorText(err), "error");
    }
  })();
}
