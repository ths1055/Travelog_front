import type { Travel } from '../../types';
import { formatDateRange } from '../../utils/formatDateRange';
import { getTravelStatus } from '../../utils/travelStatus';
import StatusBadge from '../common/StatusBadge';

interface TravelCardProps {
  travel: Travel;
  onOpen: (travelId: string) => void;
}

/** Travels 리스트 카드 — 커버 이미지 + 상태 뱃지 + 제목 + 기간 */
export default function TravelCard({ travel, onOpen }: TravelCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(travel.id)}
      className="w-full cursor-pointer overflow-hidden rounded-[2rem] border border-zinc-100 bg-white text-left shadow-lg"
    >
      <div className="relative h-40 bg-zinc-200">
        <img
          src={travel.coverImageUrl}
          alt={travel.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute top-4 right-4">
          <StatusBadge status={getTravelStatus(travel)} />
        </div>
      </div>
      <div className="p-5">
        <h3 className="text-lg font-black text-black">{travel.title}</h3>
        <p className="mt-1 text-xs font-bold text-zinc-400">
          {travel.country} · {formatDateRange(travel.startDate, travel.endDate)}
        </p>
      </div>
    </button>
  );
}
