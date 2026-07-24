import { useCallback, useEffect, useState } from 'react';
import {
  fetchTravelById,
  updateTravel,
  type TravelPatch,
} from '../services/travelService';
import type { Travel } from '../types';

/** 여행 1건 조회 + 수정. Travel Detail / Place Detail에서 사용 */
export function useTravel(travelId: string | undefined) {
  const [travel, setTravel] = useState<Travel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 예외 처리: URL 파라미터 누락
    if (!travelId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetchTravelById(travelId)
      .then((data) => {
        if (!cancelled) setTravel(data);
      })
      .catch((err) => console.error('[useTravel] 조회 실패', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [travelId]);

  /** 수정 저장. 검증 실패 시 Error가 그대로 전파된다 (호출부에서 토스트 안내) */
  const update = useCallback(
    async (patch: TravelPatch) => {
      if (!travelId) return;
      const updated = await updateTravel(travelId, patch);
      setTravel(updated);
    },
    [travelId],
  );

  return { travel, loading, update, setTravel };
}
