import { useCallback, useEffect, useState } from 'react';
import { fetchMapMarkers, togglePlaceVisited } from '../services/travelService';
import type { MapMarkerData } from '../types';

/**
 * SRS 1.2 - 홈 지구본 마커 상태 관리 훅.
 * 방문 상태 변경(1.2.4) 시 상태를 갱신해 지도가 즉시 다시 그려진다.
 */
export function useMapMarkers() {
  const [markers, setMarkers] = useState<MapMarkerData[]>([]);
  const [loading, setLoading] = useState(true);

  // 업로드 등으로 서버 상태가 바뀐 뒤 재조회 (SRS 1.2.4 - 즉시 갱신)
  const refresh = useCallback(async () => {
    try {
      setMarkers(await fetchMapMarkers());
    } catch (err) {
      // 예외 처리: 조회 실패 시 기존 마커 유지
      console.error('[useMapMarkers] 마커 조회 실패', err);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMapMarkers()
      .then((data) => {
        if (!cancelled) setMarkers(data);
      })
      .catch((err) => {
        // 예외 처리: 조회 실패 시 빈 지도로 유지
        console.error('[useMapMarkers] 마커 조회 실패', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // SRS 1.2.4 - 방문 상태 토글 → 마커/경로 즉시 갱신
  const toggleVisited = useCallback(async (markerId: string) => {
    const next = await togglePlaceVisited(markerId);
    setMarkers(next);
  }, []);

  return { markers, loading, toggleVisited, refresh };
}
