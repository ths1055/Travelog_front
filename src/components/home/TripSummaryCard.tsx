import { ChevronRight } from 'lucide-react';
import type { Travel } from '../../types';
import { getTravelStatus } from '../../utils/travelStatus';
import StatusBadge from '../common/StatusBadge';

interface TripSummaryCardProps {
  travel: Travel;
  onOpen: (travelId: string) => void;
}

/**
 * 홈 하단 여행 카드 (확정 결정사항 #4)
 * - 축소/확장 없이 2줄 고정 컴팩트 형태
 * - 카드 탭 → Travel Detail 이동
 */
export default function TripSummaryCard({ travel, onOpen }: TripSummaryCardProps) {
  const photoCount = travel.photos.length;
  const placeCount = travel.places.length;

  return (
    <button
      type="button"
      onClick={() => onOpen(travel.id)}
      className="w-full cursor-pointer rounded-[2rem] bg-white p-4 text-left shadow-2xl"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-xs font-bold tracking-tighter text-white">
            {photoCount}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-black text-black">{travel.title}</span>
              <StatusBadge status={getTravelStatus(travel)} />
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              방문지 {placeCount}곳 · 사진 {photoCount}장
            </p>
          </div>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-100 text-zinc-900">
          <ChevronRight className="h-5 w-5" />
        </span>
      </div>
    </button>
  );
}
