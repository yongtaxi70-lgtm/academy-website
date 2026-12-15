// 첫 화면 '시험 결과' 목록 불러오기 (고칠 필요 없어요). 내용은 관리자 페이지에서 올려요.
import { ready, db, dbApi } from "./fb.js";

if (ready) {
  (async () => {
    try {
      const q = dbApi.query(dbApi.collection(db, "results"), dbApi.orderBy("createdAt", "desc"), dbApi.limit(3));
      const snap = await dbApi.getDocs(q);
      window.renderResults(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      // 불러오지 못하면 칸을 숨긴 채로 둬요.
    }
  })();
}
