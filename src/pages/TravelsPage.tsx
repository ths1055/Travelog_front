import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TravelCard from '../components/travel/TravelCard';
import { fetchTravels } from '../services/travelService';
import type { Travel } from '../types';

/**
 * SRS 1.3.3 - 여행 리스트 (My Travels)
 */
export default function TravelsPage() {
  const navigate = useNavigate();
  const [travels, setTravels] = useState<Travel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchTravels()
      .then((data) => {
        if (!cancelled) setTravels(data);
      })
      .catch((err) => console.error('[TravelsPage] 조회 실패', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="shrink-0 px-6 pt-12 pb-4">
        <h2 className="text-2xl font-black text-black">My Travels</h2>
        <p className="mt-1 text-sm font-bold text-zinc-400">
          {travels.length} {travels.length === 1 ? 'trip' : 'trips'}
        </p>
      </div>

      {/* BottomNav(오버레이)에 가리지 않도록 하단 여백 확보 */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-32">
        {/* 예외 처리: 여행이 없는 경우 */}
        {!loading && travels.length === 0 && (
          <p className="pt-16 text-center text-sm font-bold text-zinc-400">
            아직 여행이 없어요. 홈에서 사진을 올려 첫 여행을 만들어보세요!
          </p>
        )}
        {travels.map((travel) => (
          <TravelCard
            key={travel.id}
            travel={travel}
            onOpen={(travelId) => navigate(`/travels/${travelId}`)}
          />
        ))}
      </div>
    </div>
  );
}
