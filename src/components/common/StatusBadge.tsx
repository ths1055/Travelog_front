import type { TravelStatus } from '../../types';

interface StatusBadgeProps {
  status: TravelStatus;
}

/** 여행 상태 뱃지 (ON TRIP / COMPLETED) */
export default function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'ON_TRIP') {
    return (
      <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-green-600">
        ● ON TRIP
      </span>
    );
  }
  return (
    <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-bold tracking-wide text-zinc-500">
      ✓ COMPLETED
    </span>
  );
}
