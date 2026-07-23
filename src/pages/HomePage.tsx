import { Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GlobeMap from '../components/map/GlobeMap';
import TripSummaryCard from '../components/home/TripSummaryCard';
import { useMapMarkers } from '../hooks/useMapMarkers';
import { fetchTravels } from '../services/travelService';
import type { Travel } from '../types';
import { getTravelStatus } from '../utils/travelStatus';

/**
 * SRS 1 - 홈 화면 (지구본)
 * - 1.1 지구본 지도 조회 + 1.2 여행 경로 시각화 → GlobeMap
 * - 1.3.3 여행 리스트 이동은 BottomNav, 검색/업로드는 헤더 버튼
 */
export default function HomePage() {
  const navigate = useNavigate();
  const { markers, toggleVisited } = useMapMarkers();
  const [featuredTravel, setFeaturedTravel] = useState<Travel | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTravels().then((travels) => {
      if (cancelled) return;
      // 진행 중(ON_TRIP) 여행 우선, 없으면 최신 여행 카드 노출
      const onTrip = travels.find((t) => getTravelStatus(t) === 'ON_TRIP');
      setFeaturedTravel(onTrip ?? travels[0] ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative h-full w-full">
      <GlobeMap markers={markers} onMarkerClick={toggleVisited} />

      {/* 헤더 */}
      <header className="pointer-events-none absolute top-0 left-0 z-20 flex w-full items-center justify-between px-6 pt-12 pb-6">
        <h1 className="pointer-events-auto text-3xl font-extrabold tracking-tight text-white">
          Travelog
        </h1>
        <div className="pointer-events-auto flex gap-3">
          <button
            type="button"
            aria-label="여행 검색"
            onClick={() => navigate('/search')}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="새 여행 업로드"
            // TODO(Upload Flow 단계): 업로드 바텀시트 연결
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-md"
          >
            <Plus className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* 하단 여행 카드 (컴팩트 고정) */}
      {featuredTravel && (
        <div className="absolute bottom-25 left-0 z-30 w-full px-5 pb-6">
          <TripSummaryCard
            travel={featuredTravel}
            onOpen={(travelId) => navigate(`/travels/${travelId}`)}
          />
        </div>
      )}
    </div>
  );
}
