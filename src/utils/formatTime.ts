/** Date → "10:30 AM" 형식 라벨 */
export function toTimeLabel(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/** Date → "2024-10-15" (ISO date만) */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
