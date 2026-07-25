import { Route } from 'lucide-react';
import type { MapMarkerData } from '../../types';

interface MarkerSheetProps {
  /** null이면 닫힘 */
  marker: MapMarkerData | null;
  /** 마커가 속한 여행 제목 (컨텍스트 표시용) */
  travelTitle: string | null;
  onClose: () => void;
  /** "이 여행 루트 보기" → 해당 여행 단독 보기로 전환 */
  onShowRoute: (travelId: string) => void;
}

/** 전체보기에서 마커 탭 시 뜨는 바텀시트 */
export default function MarkerSheet({
  marker,
  travelTitle,
  onClose,
  onShowRoute,
}: MarkerSheetProps) {
  const open = marker !== null;
  return (
    <>
      {/* BottomNav(z-50) 오버레이보다 위에 떠야 버튼이 가려지지 않는다 */}
      <div
        className={`fixed inset-0 z-[55] transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed bottom-0 left-1/2 z-[60] w-full max-w-[430px] -translate-x-1/2 rounded-t-[2rem] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        role="dialog"
        aria-label="방문지 정보"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />
        <div className="mb-6 flex items-center gap-3">
          <span
            className={`h-3 w-3 shrink-0 rounded-full ${
              marker?.visited ? 'bg-red-500' : 'bg-zinc-400'
            }`}
          />
          <div className="min-w-0">
            <h3 className="truncate text-xl font-black text-black">{marker?.name}</h3>
            {travelTitle && (
              <p className="mt-0.5 truncate text-xs font-bold text-zinc-400">
                {travelTitle} · {marker?.visited ? '방문' : '예정'}
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-black py-4 font-bold text-white"
          onClick={() => marker && onShowRoute(marker.travelId)}
        >
          <Route className="h-5 w-5" />이 여행 루트 보기
        </button>
      </div>
    </>
  );
}
