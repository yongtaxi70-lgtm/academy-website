// 방문자 수 세기 (고칠 필요 없어요)
// 하루에 한 번(같은 브라우저 기준) '방문자'를, 페이지를 열 때마다 '페이지뷰'를 1씩 올려요.
// 결과는 관리자 페이지에서만 볼 수 있어요. 개인 정보는 저장하지 않아요.
(function () {
  try {
    var cfg = window.FIREBASE_CONFIG || {};
    if (!cfg.apiKey || !cfg.projectId || /붙여넣기/.test(cfg.apiKey)) return;
    if (navigator.webdriver) return;                         // 자동 프로그램(봇)은 세지 않아요
    if (localStorage.getItem("et-no-count") === "1") return; // 관리자 컴퓨터는 세지 않아요
    var day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    var newVisitor = localStorage.getItem("et-visit-day") !== day;
    var local = ["localhost", "127.0.0.1"].indexOf(location.hostname) >= 0 && /[?&]emulator/.test(location.search);
    var base = local ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com";
    var docPath = "projects/" + cfg.projectId + "/databases/(default)/documents/stats/" + day;
    var transforms = [{ fieldPath: "views", increment: { integerValue: "1" } }];
    if (newVisitor) transforms.push({ fieldPath: "visitors", increment: { integerValue: "1" } });
    fetch(base + "/v1/projects/" + cfg.projectId + "/databases/(default)/documents:commit?key=" + encodeURIComponent(cfg.apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ writes: [{ transform: { document: docPath, fieldTransforms: transforms } }] }),
      keepalive: true
    }).then(function (r) {
      if (r.ok && newVisitor) localStorage.setItem("et-visit-day", day);
    }).catch(function () {});
  } catch (e) {}
})();
