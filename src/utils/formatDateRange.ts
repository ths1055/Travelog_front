const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

/**
 * 여행 기간 표기 (디자인 확정 형식)
 * - 같은 달: "Oct 15 – 18, 2024"
 * - 다른 달: "Sep 30 – Oct 2, 2024"
 * - 다른 해: "Dec 30, 2024 – Jan 2, 2025"
 * - 예외 처리: 파싱 불가한 날짜면 원본 문자열 그대로 반환
 */
export function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} – ${endDate}`;
  }

  const startLabel = `${MONTH_LABELS[start.getMonth()]} ${start.getDate()}`;
  if (start.getFullYear() !== end.getFullYear()) {
    return `${startLabel}, ${start.getFullYear()} – ${MONTH_LABELS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${startLabel} – ${MONTH_LABELS[end.getMonth()]} ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (start.getDate() === end.getDate()) {
    return `${startLabel}, ${end.getFullYear()}`;
  }
  return `${startLabel} – ${end.getDate()}, ${end.getFullYear()}`;
}
