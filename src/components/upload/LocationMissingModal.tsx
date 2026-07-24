interface LocationMissingModalProps {
  /** GPS 없는 사진 수. 0이면 렌더하지 않음 */
  missingCount: number;
  visible: boolean;
  /** 건너뛰기: 위치 미상 사진은 방문지에 배정하지 않고 여행 생성 진행 */
  onSkip: () => void;
}

/**
 * SRS 4.1 예외 / 확정사항 #6 - GPS 없는 사진 안내 모달.
 * (지도 탭 수동 위치 지정은 Travel Detail 단계에서 연결 예정)
 */
export default function LocationMissingModal({
  missingCount,
  visible,
  onSkip,
}: LocationMissingModalProps) {
  if (!visible || missingCount === 0) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-[2rem] bg-white p-6">
        <h3 className="mb-2 text-lg font-black text-black">Location Missing</h3>
        <p className="mb-6 text-sm text-zinc-500">
          위치를 알 수 없는 사진 {missingCount}장이 있어요. 지도를 탭해 직접 위치를
          지정하거나, 건너뛸 수 있어요.
        </p>
        <button
          type="button"
          className="w-full rounded-2xl bg-black py-4 font-bold text-white"
          onClick={onSkip}
        >
          건너뛰기
        </button>
      </div>
    </div>
  );
}
