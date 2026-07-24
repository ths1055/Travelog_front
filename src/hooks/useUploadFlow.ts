import { useCallback, useRef, useState } from 'react';
import { UPLOAD } from '../constants';
import { addTravel } from '../services/travelService';
import { analyzePhotos, type UploadAnalysisResult } from '../services/uploadService';

type UploadStep = 'idle' | 'sheet' | 'analyzing' | 'missingLocation';

interface UseUploadFlowOptions {
  /** 여행 저장 완료 후 호출 (마커/카드 갱신용). 확정사항 #2: 상세로 자동 이동하지 않음 */
  onComplete: () => void;
  showToast: (message: string) => void;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * 업로드 플로우 상태 머신
 * sheet → analyzing(EXIF 분석) → (GPS 누락 시 missingLocation) → 저장 → idle
 */
export function useUploadFlow({ onComplete, showToast }: UseUploadFlowOptions) {
  const [step, setStep] = useState<UploadStep>('idle');
  const [missingCount, setMissingCount] = useState(0);
  const pendingResultRef = useRef<UploadAnalysisResult | null>(null);

  const openSheet = useCallback(() => setStep('sheet'), []);

  /** 확정사항 #5 - 페이지 이탈 등에서 열려 있는 시트/오버레이 전체 초기화 */
  const reset = useCallback(() => {
    pendingResultRef.current = null;
    setMissingCount(0);
    setStep('idle');
  }, []);

  const commit = useCallback(
    async (result: UploadAnalysisResult) => {
      // 예외 처리: GPS 있는 사진이 한 장도 없으면 여행 생성 불가
      if (!result.travel) {
        showToast('위치 정보가 있는 사진이 없어요');
        reset();
        return;
      }
      await addTravel(result.travel);
      reset();
      showToast('여행이 추가되었습니다');
      onComplete();
    },
    [onComplete, reset, showToast],
  );

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      setStep('analyzing');
      try {
        // 분석과 최소 표시 시간을 함께 대기해 오버레이 깜빡임 방지
        const [result] = await Promise.all([
          analyzePhotos(files),
          delay(UPLOAD.MIN_ANALYSIS_OVERLAY_MS),
        ]);

        if (result.missingLocationCount > 0) {
          // 확정사항 #6 - GPS 없는 사진 안내 후 사용자가 건너뛰기 선택
          pendingResultRef.current = result;
          setMissingCount(result.missingLocationCount);
          setStep('missingLocation');
          return;
        }
        await commit(result);
      } catch (err) {
        // 예외 처리: 분석 자체가 실패해도 앱이 죽지 않도록
        console.error('[useUploadFlow] 사진 분석 실패', err);
        showToast('사진 분석에 실패했어요. 다시 시도해주세요');
        reset();
      }
    },
    [commit, reset, showToast],
  );

  const handleSkipMissing = useCallback(async () => {
    const result = pendingResultRef.current;
    if (!result) {
      reset();
      return;
    }
    await commit(result);
  }, [commit, reset]);

  return {
    step,
    missingCount,
    openSheet,
    reset,
    handleFilesSelected,
    handleSkipMissing,
  };
}
