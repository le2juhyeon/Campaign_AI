// 한국 공휴일 (2025-2027) — 대체공휴일 포함
export const KOREAN_HOLIDAYS: Record<string, string> = {
  // 2025
  "2025-01-01": "신정",
  "2025-01-28": "설날 연휴",
  "2025-01-29": "설날",
  "2025-01-30": "설날 연휴",
  "2025-03-01": "삼일절",
  "2025-03-03": "삼일절 대체공휴일",
  "2025-05-05": "어린이날/부처님오신날",
  "2025-05-06": "어린이날 대체공휴일",
  "2025-06-06": "현충일",
  "2025-08-15": "광복절",
  "2025-10-03": "개천절",
  "2025-10-05": "추석 연휴",
  "2025-10-06": "추석",
  "2025-10-07": "추석 연휴",
  "2025-10-08": "추석 대체공휴일",
  "2025-10-09": "한글날",
  "2025-12-25": "성탄절",
  // 2026
  "2026-01-01": "신정",
  "2026-02-16": "설날 연휴",
  "2026-02-17": "설날",
  "2026-02-18": "설날 연휴",
  "2026-03-01": "삼일절",
  "2026-03-02": "삼일절 대체공휴일",
  "2026-05-05": "어린이날",
  "2026-05-24": "부처님오신날",
  "2026-05-25": "부처님오신날 대체공휴일",
  "2026-06-06": "현충일",
  "2026-08-15": "광복절",
  "2026-08-17": "광복절 대체공휴일",
  "2026-09-24": "추석 연휴",
  "2026-09-25": "추석",
  "2026-09-26": "추석 연휴",
  "2026-10-03": "개천절",
  "2026-10-05": "개천절 대체공휴일",
  "2026-10-09": "한글날",
  "2026-12-25": "성탄절",
  // 2027
  "2027-01-01": "신정",
  "2027-02-06": "설날 연휴",
  "2027-02-07": "설날",
  "2027-02-08": "설날 연휴",
  "2027-02-09": "설날 대체공휴일",
  "2027-03-01": "삼일절",
  "2027-05-05": "어린이날",
  "2027-05-13": "부처님오신날",
  "2027-06-06": "현충일",
  "2027-06-07": "현충일 대체공휴일",
  "2027-08-15": "광복절",
  "2027-08-16": "광복절 대체공휴일",
  "2027-09-14": "추석 연휴",
  "2027-09-15": "추석",
  "2027-09-16": "추석 연휴",
  "2027-10-03": "개천절",
  "2027-10-04": "개천절 대체공휴일",
  "2027-10-09": "한글날",
  "2027-10-11": "한글날 대체공휴일",
  "2027-12-25": "성탄절",
};

const toISO = (d: Date) => d.toISOString().split("T")[0];

export function isWeekend(dateStr: string): boolean {
  const d = new Date(dateStr + "T00:00:00");
  const dow = d.getDay();
  return dow === 0 || dow === 6;
}

export function isHoliday(dateStr: string): boolean {
  return dateStr in KOREAN_HOLIDAYS;
}

export function isNonWorkingDay(dateStr: string): boolean {
  return isWeekend(dateStr) || isHoliday(dateStr);
}

// 주어진 날짜가 비영업일이면 다음 영업일로 이동
export function nextBusinessDay(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  let d = new Date(dateStr + "T00:00:00");
  while (true) {
    const iso = toISO(d);
    if (!isNonWorkingDay(iso)) return iso;
    d.setDate(d.getDate() + 1);
  }
}

// 주어진 날짜가 비영업일이면 이전 영업일로 이동 (종료일 보정에 유용)
export function previousBusinessDay(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  let d = new Date(dateStr + "T00:00:00");
  while (true) {
    const iso = toISO(d);
    if (!isNonWorkingDay(iso)) return iso;
    d.setDate(d.getDate() - 1);
  }
}

// 기간 내 공휴일 목록 (프롬프트에 주입용)
export function listHolidaysInRange(start: string, end: string): string[] {
  const list: string[] = [];
  const s = new Date(start + "T00:00:00");
  const e = new Date(end + "T00:00:00");
  for (const [date, name] of Object.entries(KOREAN_HOLIDAYS)) {
    const d = new Date(date + "T00:00:00");
    if (d >= s && d <= e) list.push(`${date}(${name})`);
  }
  return list;
}
