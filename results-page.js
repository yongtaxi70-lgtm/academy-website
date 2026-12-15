// 시험 결과 페이지 (고칠 필요 없어요)
// results.html?id=... 이면 그 시험의 성적표 이미지를 보여 주고, 아래에 다른 시험 목록을 보여 줘요.
import { ready, db, dbApi, errorText } from "./fb.js";

const $ = (id) => document.getElementById(id);
function say(text, kind) {
  const m = $("res-msg");
  m.textContent = text || "";
  m.className = "member-msg" + (kind ? " " + kind : "");
  m.hidden = !text;
}

if (!ready) {
  say("시험 결과를 준비하고 있어요.", "info");
} else {
  (async () => {
    const id = new URLSearchParams(location.search).get("id");
    try {
      if (id) {
        const snap = await dbApi.getDoc(dbApi.doc(db, "results", id));
        if (!snap.exists()) {
          say("이 시험 결과를 찾을 수 없어요. 아래 목록에서 골라 주세요.", "info");
        } else {
          const r = snap.data();
          $("res-title").textContent = r.title;
          $("res-sub").textContent = [r.date, r.note].filter(Boolean).join(" · ") || "이티영어학원 학생들의 시험 결과예요.";
          document.title = r.title + " | 이티영어학원";
          const imgs = await dbApi.getDocs(dbApi.query(dbApi.collection(db, "results", id, "images"), dbApi.orderBy("order")));
          const box = $("res-images");
          imgs.docs.forEach((d) => {
            const x = d.data();
            if (!x.data) return;
            const url = URL.createObjectURL(new Blob([x.data.toUint8Array()], { type: x.type || "image/jpeg" }));
            const fig = document.createElement("figure");
            fig.className = "res-image";
            const img = document.createElement("img");
            img.src = url; img.alt = r.title + " " + (x.order + 1);
            if (x.w && x.h) { img.width = x.w; img.height = x.h; }
            img.loading = "lazy";
            fig.appendChild(img);
            box.appendChild(fig);
          });
          say(imgs.empty ? "아직 올린 성적표 이미지가 없어요." : "");
        }
      }
      const all = await dbApi.getDocs(dbApi.query(dbApi.collection(db, "results"), dbApi.orderBy("createdAt", "desc")));
      const others = all.docs.filter((d) => d.id !== id);
      const list = $("res-list");
      others.forEach((d) => list.appendChild(window.resultCard({ id: d.id, ...d.data() })));
      $("res-list-title").textContent = id ? "다른 시험 결과" : "전체 시험 결과";
      $("res-list-title").hidden = !others.length;
      if (!id) say(others.length ? "" : "아직 올린 시험 결과가 없어요.", others.length ? "" : "info");
    } catch (err) {
      say(errorText(err), "error");
    }
  })();
}
