import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchMapMarkers,
  fetchTravels,
  togglePlaceVisited,
} from '../services/travelService';
import type { MapMarkerData, Travel } from '../types';
import { resolveSmartMapMode, type HomeMapMode } from '../utils/homeMapView';

/**
 * 홈 지도 상태 훅.
 * - 확정사항 #7: 마운트 시마다 스마트 기본값(단일 여행/전체)을 새로 평가
 * - 확정사항 #8: 마커 visited는 사진 유무에서 파생 (service에서 계산)
 * - SRS 1.2.4: 방문 상태 토글 시 즉시 갱신
 */
export function useHomeMap() {
  const [travels, setTravels] = useState<Travel[]>([]);
  const [allMarkers, setAllMarkers] = useState<MapMarkerData[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [travelData, markerData] = await Promise.all([
        fetchTravels(),
        fetchMapMarkers(),
      ]);
      setTravels(travelData);
      setAllMarkers(markerData);
    } catch (err) {
      // 예외 처리: 조회 실패 시 기존 상태 유지
      console.error('[useHomeMap] 지도 데이터 조회 실패', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // 확정사항 #7 - Home 진입 시(travels 로드 시) 스마트 기본값 평가
  const smartMode: HomeMapMode = useMemo(() => resolveSmartMapMode(travels), [travels]);

  /** 현재 모드에 따라 표시할 마커 */
  const markersForMode = useCallback(
    (mode: HomeMapMode): MapMarkerData[] =>
      mode.type === 'single'
        ? allMarkers.filter((m) => m.travelId === mode.travelId)
        : allMarkers,
    [allMarkers],
  );

  // SRS 1.2.4 - 방문 상태 토글 → 전체 마커 갱신 (파생 + 오버라이드)
  const toggleVisited = useCallback(async (placeId: string) => {
    setAllMarkers(await togglePlaceVisited(placeId));
  }, []);

  return {
    travels,
    allMarkers,
    smartMode,
    markersForMode,
    loading,
    toggleVisited,
    refresh: load,
  };
}
