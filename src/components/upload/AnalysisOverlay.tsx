interface AnalysisOverlayProps {
  visible: boolean;
}

/** 업로드 분석 중 오버레이 — "사진에서 여행을 만들고 있어요" */
export default function AnalysisOverlay({ visible }: AnalysisOverlayProps) {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-white/30 border-t-white" />
      <p className="text-lg font-bold text-white">사진에서 여행을 만들고 있어요</p>
    </div>
  );
}
