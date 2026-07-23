import { TRIP_ACTIVE_THRESHOLD_DAYS } from '../constants';
import type { Travel, TravelStatus } from '../types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * 여행 상태 자동 판정 (확정 결정사항 #1)
 * - 마지막 사진 촬영일(EXIF) 기준 TRIP_ACTIVE_THRESHOLD_DAYS 이내 → ON_TRIP
 * - 사용자가 수동으로 상태를 바꾸면 그 설정이 자동 판정보다 우선
 */
export function getTravelStatus(travel: Travel, now: Date = new Date()): TravelStatus {
  if (travel.manualStatus) return travel.manualStatus;

  const exifDates = travel.photos
    .map((p) => p.exifDate)
    .filter((d): d is string => d !== null)
    .map((d) => new Date(d).getTime())
    .filter((t) => !Number.isNaN(t));

  // 예외 처리: EXIF 날짜가 하나도 없으면 endDate 기준으로 판정
  const lastShotAt =
    exifDates.length > 0 ? Math.max(...exifDates) : new Date(travel.endDate).getTime();

  const elapsedDays = (now.getTime() - lastShotAt) / MS_PER_DAY;
  return elapsedDays <= TRIP_ACTIVE_THRESHOLD_DAYS ? 'ON_TRIP' : 'COMPLETED';
}
