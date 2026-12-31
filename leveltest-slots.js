// 레벨테스트 시간표 (신청서와 관리자 페이지가 같이 써요)
// 요일별 시작 시각(24시 기준). 0=일요일 … 6=토요일. 빈 칸 [] 이면 그 요일은 신청을 받지 않아요.
// ※ 시간을 바꾸면 firestore.rules 의 ltslots 시간 검사(10~20시)도 맞는지 확인해 주세요.
const WEEKDAY = [14, 15, 16, 17, 18, 19, 20];
export const SLOT_HOURS = [[], WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, WEEKDAY, [10, 11, 12, 13, 14]];
export const MONTHS = 2; // 이번 달 + 다음 달 (오늘부터 고를 수 있어요. 오늘은 아직 지나지 않은 시간만)

// 날짜는 모두 한국 시간 기준 "YYYY-MM-DD"
export function kstToday() {
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}
// 시작 시각이 이미 지난 시간인지 (한국 시간 기준)
export function isPast(day, hour) {
  return Date.now() >= Date.parse(day + "T" + String(hour).padStart(2, "0") + ":00:00+09:00");
}
export function addDays(day, n) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function weekday(day) {
  return new Date(day + "T00:00:00Z").getUTCDay();
}
export function slotId(day, hour) {
  return day + "_" + String(hour).padStart(2, "0");
}
// "2026-12-24_15" → "12월 24일 (목) 오후 3시"
export function slotLabel(id) {
  const m = String(id || "").match(/^(\d{4})-(\d{2})-(\d{2})_(\d{2})$/);
  if (!m) return "";
  const h = Number(m[4]);
  return Number(m[2]) + "월 " + Number(m[3]) + "일 (" + "일월화수목금토"[weekday(id.slice(0, 10))] + ") " + (h < 12 ? "오전 " : "오후 ") + (h > 12 ? h - 12 : h) + "시";
}
