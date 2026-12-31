/*
  이티영어학원 홈페이지 새 신청 알림 (Google Apps Script 에 붙여 넣어 쓰는 코드예요)

  5분마다 홈페이지를 확인해서, 새 레벨테스트 신청이나 Q&A 질문이 있으면 휴대폰으로 알려 줘요.
  이름과 전화번호는 알림에 넣지 않아요. 자세한 내용은 관리자 페이지에서 확인해요.

  1. 아래 따옴표 안에 텔레그램 봇 토큰을 넣어요.
  2. 위쪽 메뉴에서 install 을 고르고 [실행]을 눌러요. 시험 알림이 오면 끝이에요.
  ※ 토큰은 비밀번호와 같아요. 다른 사람에게 보여 주거나 캡처해서 보내지 마세요.
*/
var TELEGRAM_TOKEN = "";

// ───────── 여기부터는 고칠 필요 없어요 ─────────
var BASE = "https://firestore.googleapis.com/v1/projects/et-english/databases/(default)/documents";
var ADMIN_URL = "https://etenglish.com/admin.html";

function install() {
  if (!TELEGRAM_TOKEN) throw new Error("맨 위에 텔레그램 토큰을 먼저 넣어 주세요.");
  var props = PropertiesService.getScriptProperties();
  // 봇에게 "시작"을 누른 사람을 찾아 알림 받을 사람으로 저장해요
  var chats = JSON.parse(props.getProperty("chats") || "{}");
  telegram("getUpdates", {}).result.forEach(function (u) {
    var c = u.message && u.message.chat;
    if (c && c.type === "private") chats[c.id] = c.first_name || "이름 없음";
  });
  if (!Object.keys(chats).length) throw new Error("텔레그램에서 만든 봇을 열어 [시작]을 누른 뒤 다시 실행해 주세요.");
  props.setProperty("chats", JSON.stringify(chats));
  console.log("텔레그램 알림 받을 사람: " + Object.keys(chats).map(function (id) { return chats[id]; }).join(", "));
  send("✅ 이티영어학원 홈페이지 알림이 연결됐어요. 새 신청이 들어오면 여기로 알려 드릴게요.");
  ["sinceTests", "sinceAsks"].forEach(function (k) {
    if (!props.getProperty(k)) props.setProperty(k, new Date().toISOString());
  });
  removeTriggers();
  ScriptApp.newTrigger("check").timeBased().everyMinutes(5).create();
}

// 알림을 끄고 싶을 때 실행해요. 저장된 사람 목록도 지워요.
function stop() {
  removeTriggers();
  PropertiesService.getScriptProperties().deleteAllProperties();
}

function removeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
}

// 5분마다 자동으로 실행돼요
function check() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    var props = PropertiesService.getScriptProperties();
    var sinceTests = props.getProperty("sinceTests"), sinceAsks = props.getProperty("sinceAsks");
    var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    var after = function (since) { return function (d) { return stamp(d.createTime) > stamp(since); }; };
    var early = new Date(new Date(sinceAsks).getTime() - 60e3).toISOString(); // 거의 동시에 온 질문도 놓치지 않게 1분 앞부터
    var tests = query("ltslots", "date", { stringValue: today }).filter(after(sinceTests));
    var asks = [];
    // Firebase 규칙을 새로 게시하기 전에는 질문 표시를 읽을 수 없어요. 그래도 레벨테스트 알림은 보내요.
    try { asks = query("askpings", "at", { timestampValue: early }).filter(after(sinceAsks)); } catch (e) { console.warn(e.message); }
    if (!tests.length && !asks.length) return;

    var lines = [];
    if (tests.length) {
      lines.push("🔔 새 레벨테스트 신청 " + tests.length + "건");
      tests.slice(0, 10).forEach(function (d) { lines.push("· " + slotText(d.name.split("/").pop())); });
      if (tests.length > 10) lines.push("· 그 밖에 " + (tests.length - 10) + "건");
    }
    if (asks.length) lines.push("💬 새 Q&A 질문 " + asks.length + "건");
    lines.push("", "확인하기: " + ADMIN_URL);
    send(lines.join("\n"));
    // 알림이 잘 간 뒤에만 기록해요. 실패하면 다음 번에 다시 보내요.
    if (tests.length) props.setProperty("sinceTests", latest(tests));
    if (asks.length) props.setProperty("sinceAsks", latest(asks));
  } finally {
    lock.releaseLock();
  }
}

function latest(docs) {
  return docs.map(function (d) { return d.createTime; })
    .reduce(function (a, b) { return stamp(b) > stamp(a) ? b : a; });
}

// 소수점 자릿수가 달라도 시간 순서를 바르게 비교할 수 있게 맞춰요
function stamp(t) {
  var m = String(t).match(/^(.{19})(?:\.(\d+))?Z$/);
  return m[1] + "." + ((m[2] || "") + "000000000").slice(0, 9);
}

function query(collection, field, value) {
  var res = fetchJson(BASE + ":runQuery", {
    structuredQuery: {
      from: [{ collectionId: collection }],
      where: { fieldFilter: { field: { fieldPath: field }, op: "GREATER_THAN_OR_EQUAL", value: value } }
    }
  });
  return res.filter(function (r) { return r.document; }).map(function (r) { return r.document; });
}

// "2027-01-05_15" → "1월 5일(화) 오후 3시"
function slotText(id) {
  var m = id.match(/^(\d{4})-(\d{2})-(\d{2})_(\d{2})$/);
  if (!m) return id;
  var h = Number(m[4]);
  var wd = "일월화수목금토"[new Date(id.slice(0, 10) + "T00:00:00Z").getUTCDay()];
  return Number(m[2]) + "월 " + Number(m[3]) + "일(" + wd + ") " + (h < 12 ? "오전 " : "오후 ") + (h > 12 ? h - 12 : h) + "시";
}

function send(text) {
  var ok = 0, errors = [];
  Object.keys(JSON.parse(PropertiesService.getScriptProperties().getProperty("chats") || "{}")).forEach(function (id) {
    try { telegram("sendMessage", { chat_id: id, text: text }); ok++; } catch (e) { errors.push(e.message); }
  });
  if (errors.length) console.warn(errors.join(" / "));
  // 한 분에게라도 갔으면 성공이에요 (같은 알림이 되풀이되지 않게)
  if (!ok) throw new Error("알림을 보내지 못했어요: " + errors.join(" / "));
}

function telegram(method, body) {
  return fetchJson("https://api.telegram.org/bot" + TELEGRAM_TOKEN.trim() + "/" + method, body);
}

function fetchJson(url, body) {
  var res = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify(body), muteHttpExceptions: true });
  var code = res.getResponseCode();
  // 주소에 토큰이 들어 있으니 오류 글에는 주소를 넣지 않아요
  if (code !== 200) throw new Error("응답 " + code + ": " + res.getContentText().slice(0, 200));
  return JSON.parse(res.getContentText());
}
