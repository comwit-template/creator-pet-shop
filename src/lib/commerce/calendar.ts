const DAY = 86_400_000;
const KST = 9 * 3_600_000;

/** 한국 날짜 `YYYY-MM-DD`. */
export const todayKst = (now = new Date()) =>
  new Date(now.getTime() + KST).toISOString().slice(0, 10);
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY)
    .toISOString()
    .slice(0, 10);
const label = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("ko-KR", {
    timeZone: "UTC",
    ...options,
  });
/** 1월 15일 금요일 */
export const dayLabel = (day: string) =>
  label(day, { month: "long", day: "numeric", weekday: "long" });
/** 11월 3일 */
export const shortDay = (day: string) =>
  label(day, { month: "long", day: "numeric" });
