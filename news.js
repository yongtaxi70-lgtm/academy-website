// 초·중·고등부 '학원소식' 불러오기 (고칠 필요 없어요). 소식은 관리자 페이지에서 올려요.
import { ready, db, dbApi } from "./fb.js";

const divKey = document.body.dataset.division || "";

if (ready && divKey) {
  (async () => {
    try {
      const q = dbApi.query(dbApi.collection(db, "news"), dbApi.orderBy("createdAt", "desc"));
      const snap = await dbApi.getDocs(q);
      const items = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .filter((n) => Array.isArray(n.divisions) && n.divisions.includes(divKey))
        .map((n) => ({
          title: n.title,
          date: n.date,
          body: n.body || "",
          hasImage: !!n.hasImage,
          created: n.createdAt && n.createdAt.toMillis ? n.createdAt.toMillis() : 0,
          loadImage: async () => {
            const x = await dbApi.getDoc(dbApi.doc(db, "news", n.id, "images", "0"));
            if (!x.exists() || !x.data().data) return "";
            return URL.createObjectURL(new Blob([x.data().data.toUint8Array()], { type: x.data().type || "image/jpeg" }));
          }
        }));
      window.renderNews(items);
    } catch (err) {
      // 불러오지 못하면 info.js 에 적은 소식만 보여요.
    }
  })();
}
