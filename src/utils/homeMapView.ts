import { TRIP_RECENT_THRESHOLD_DAYS } from '../constants';
import type { Travel } from '../types';
import { getTravelStatus } from './travelStatus';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** 홈 지도 표시 모드: 단일 여행 경로 / 전체 여행 합산 */
export type HomeMapMode = { type: 'single'; travelId: string } | { type: 'all' };

/** 여행의 마지막 사진 촬영 시각. EXIF가 없으면 endDate로 fallback */
function lastPhotoTime(travel: Travel): number {
  const exifTimes = travel.photos
    .map((p) => (p.exifDate ? new Date(p.exifDate).getTime() : Number.NaN))
    .filter((t) => !Number.isNaN(t));
  if (exifTimes.length > 0) return Math.max(...exifTimes);
  return new Date(travel.endDate).getTime();
}

/**
 * 확정사항 #7 - 홈 지도 스마트 기본값 (Home 진입 시마다 재평가)
 * 1. ON TRIP 여행이 있으면 그 여행만 (여러 개면 마지막 사진 EXIF 최신 우선)
 * 2. 없으면 최근 여행 종료일이 TRIP_RECENT_THRESHOLD_DAYS 이내일 때 그 여행만
 * 3. 그 외(오래됐거나 여행 없음)는 전체 합산
 */
export function resolveSmartMapMode(travels: Travel[], now: Date = new Date()): HomeMapMode {
  // 예외 처리: 방문지가 0개인 여행은 지도에 그릴 게 없으므로 후보에서 제외
  const candidates = travels.filter((t) => t.places.length > 0);
  if (candidates.length === 0) return { type: 'all' };

  const onTrip = candidates.filter((t) => getTravelStatus(t, now) === 'ON_TRIP');
  if (onTrip.length > 0) {
    const latest = onTrip.reduce((a, b) => (lastPhotoTime(a) >= lastPhotoTime(b) ? a : b));
    return { type: 'single', travelId: latest.id };
  }

  const recent = candidates.reduce((a, b) =>
    new Date(a.endDate).getTime() >= new Date(b.endDate).getTime() ? a : b,
  );
  const elapsedDays = (now.getTime() - new Date(recent.endDate).getTime()) / MS_PER_DAY;
  if (elapsedDays <= TRIP_RECENT_THRESHOLD_DAYS) {
    return { type: 'single', travelId: recent.id };
  }
  return { type: 'all' };
}
