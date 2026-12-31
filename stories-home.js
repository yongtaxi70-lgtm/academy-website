// 첫 화면 '합격 후기' 불러오기 (고칠 필요 없어요). 관리자 페이지에서 공개한 후기만 보여요.
import { ready, db, dbApi } from "./fb.js";

if (ready) {
  dbApi.getDocs(dbApi.query(dbApi.collection(db, "storypub"), dbApi.orderBy("publishedAt", "desc"), dbApi.limit(3)))
    .then((s) => window.renderStories(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
    .catch((err) => console.warn(err)); // 불러오지 못하면 칸을 숨긴 채로 둬요.
}
