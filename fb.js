// Firebase 연결 (고칠 필요 없어요. 설정값은 firebase-config.js 에 넣어요.)
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js";
import * as authApi from "https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js";
import * as dbApi from "https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js";

const cfg = window.FIREBASE_CONFIG || {};
export const ready = !!(cfg.apiKey && cfg.projectId && !/붙여넣기/.test(cfg.apiKey));

export let auth = null;
export let db = null;
if (ready) {
  const app = initializeApp(cfg);
  auth = authApi.getAuth(app);
  auth.languageCode = "ko";
  db = dbApi.getFirestore(app);
  // 개발용 테스트 (내 컴퓨터에서만 동작)
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  if (local && new URLSearchParams(location.search).has("emulator")) {
    authApi.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    dbApi.connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
}
export { authApi, dbApi };

export function errorText(e) {
  const code = (e && e.code) || "";
  const map = {
    "auth/invalid-email": "이메일 주소 형식이 올바르지 않아요.",
    "auth/email-already-in-use": "이미 가입된 이메일이에요. 로그인해 주세요.",
    "auth/weak-password": "비밀번호는 6자 이상이어야 해요.",
    "auth/invalid-credential": "이메일 또는 비밀번호가 맞지 않아요.",
    "auth/wrong-password": "이메일 또는 비밀번호가 맞지 않아요.",
    "auth/user-not-found": "가입되지 않은 이메일이에요.",
    "auth/too-many-requests": "시도가 너무 많아요. 잠시 후 다시 해 주세요.",
    "auth/network-request-failed": "인터넷 연결을 확인해 주세요.",
    "permission-denied": "권한이 없어요."
  };
  return map[code] || "문제가 생겼어요. 잠시 후 다시 시도해 주세요. (" + (code || e) + ")";
}
