import { Layers, Plus, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import MarkerSheet from '../components/home/MarkerSheet';
import TripSummaryCard from '../components/home/TripSummaryCard';
import GlobeMap from '../components/map/GlobeMap';
import AnalysisOverlay from '../components/upload/AnalysisOverlay';
import LocationMissingModal from '../components/upload/LocationMissingModal';
import UploadSheet from '../components/upload/UploadSheet';
import { useHomeMap } from '../hooks/useHomeMap';
import { useToast } from '../hooks/useToast';
import { useUploadFlow } from '../hooks/useUploadFlow';
import type { MapMarkerData } from '../types';
import type { HomeMapMode } from '../utils/homeMapView';
import { getTravelStatus } from '../utils/travelStatus';

/**
 * SRS 1 - 홈 화면 (지구본)
 * - 1.1 지구본 지도 조회 + 1.2 여행 경로 시각화 → GlobeMap
 * - 확정사항 #7: 스마트 기본값(진행 중/최근 여행만 표시, 없으면 전체 합산)
 * - 지도 표시 모드 토글: 세션 한정 전체보기 강제 전환 (Home 이탈 시 리셋, 확정사항 #5)
 * - 업로드 플로우: + 버튼 → UploadSheet → 분석 → (GPS 누락 안내) → 카드/마커 갱신
 */
export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { travels, smartMode, markersForMode, loading, toggleVisited, refresh } =
    useHomeMap();
  const { toastMessage, showToast } = useToast();

  // 뷰 모드 오버라이드 (null = 스마트 기본값). 로컬 state라 Home 이탈 시 자동 리셋
  // - 토글 탭 → { type: 'all' } 강제
  // - 마커 시트 "이 여행 루트 보기" → { type: 'single', travelId }
  const [viewOverride, setViewOverride] = useState<HomeMapMode | null>(null);
  // 전체보기에서 탭한 마커 (바텀시트 대상)
  const [selectedMarker, setSelectedMarker] = useState<MapMarkerData | null>(null);

  // Profile TRIPS 통계 등 외부 진입점에서 전체보기 모드로 열기
  useEffect(() => {
    const state = location.state as { mapView?: string } | null;
    if (state?.mapView === 'all') {
      setViewOverride({ type: 'all' });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate]);

  // 진행 중(ON_TRIP) 여행 우선, 없으면 최신 여행 카드 노출
  const featuredTravel =
    travels.find((t) => getTravelStatus(t) === 'ON_TRIP') ?? travels[0] ?? null;

  const effectiveMode = viewOverride ?? smartMode;
  const isAllView = effectiveMode.type === 'all';
  const displayedMarkers = markersForMode(effectiveMode);

  /** 토글: 전체보기 중이면 스마트 기본값으로, 아니면 전체보기 강제 */
  const handleToggleView = () => {
    setSelectedMarker(null); // 모드 전환 시 열려 있던 시트 정리 (확정사항 #5)
    setViewOverride(isAllView ? null : { type: 'all' });
  };

  /**
   * 마커 탭: 전체보기면 확대 + 바텀시트, 단일 여행 보기면 방문 상태 토글 (SRS 1.2.4)
   */
  const handleMarkerClick = useCallback(
    (placeId: string) => {
      if (isAllView) {
        const marker = displayedMarkers.find((m) => m.id === placeId);
        if (marker) setSelectedMarker(marker);
        return;
      }
      void toggleVisited(placeId);
    },
    [isAllView, displayedMarkers, toggleVisited],
  );

  /** 마커 시트 "이 여행 루트 보기" → 해당 여행 단독 보기 (토글도 비활성으로 갱신됨) */
  const handleShowRoute = (travelId: string) => {
    setSelectedMarker(null);
    setViewOverride({ type: 'single', travelId });
  };

  // 확정사항 #2 - 업로드 완료 시 상세로 이동하지 않고 지도 마커 + 하단 카드만 갱신
  const handleUploadComplete = useCallback(() => {
    void refresh();
  }, [refresh]);

  const upload = useUploadFlow({ onComplete: handleUploadComplete, showToast });

  // 확정사항 #5 - 페이지 이탈 시 열려 있는 시트/오버레이 초기화
  useEffect(() => upload.reset, [upload.reset]);

  return (
    <div className="relative h-full w-full">
      <GlobeMap
        markers={displayedMarkers}
        onMarkerClick={handleMarkerClick}
        focus={selectedMarker}
      />

      {/* 예외 처리: 표시할 방문지가 하나도 없는 극단 상황 */}
      {!loading && displayedMarkers.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <p className="rounded-full bg-black/50 px-5 py-2.5 text-sm font-bold text-white backdrop-blur-sm">
            아직 지도에 표시할 여행이 없어요
          </p>
        </div>
      )}

      {/* 헤더 */}
      <header className="pointer-events-none absolute top-0 left-0 z-20 flex w-full items-center justify-between px-6 pt-12 pb-6">
        {/* 밝은 2D 지도 위에서도 읽히도록 섀도 처리 */}
        <h1 className="pointer-events-auto text-3xl font-extrabold tracking-tight text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.5)]">
          Travelog
        </h1>
        <div className="pointer-events-auto flex gap-3">
          <button
            type="button"
            aria-label="현재 여행 / 전체 여행 전환"
            aria-pressed={isAllView}
            onClick={handleToggleView}
            className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-colors ${
              isAllView
                ? 'border-white bg-white text-black'
                : 'border-white/20 bg-white/10 text-white'
            }`}
          >
            <Layers className="h-5 w-5" />
          </button>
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
            onClick={upload.openSheet}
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

      {/* 전체보기 마커 탭 바텀시트 */}
      <MarkerSheet
        marker={selectedMarker}
        travelTitle={
          selectedMarker
            ? (travels.find((t) => t.id === selectedMarker.travelId)?.title ?? null)
            : null
        }
        onClose={() => setSelectedMarker(null)}
        onShowRoute={handleShowRoute}
      />

      {/* 업로드 플로우 오버레이 */}
      <UploadSheet
        open={upload.step === 'sheet'}
        onClose={upload.reset}
        onFilesSelected={upload.handleFilesSelected}
      />
      <AnalysisOverlay visible={upload.step === 'analyzing'} />
      <LocationMissingModal
        visible={upload.step === 'missingLocation'}
        missingCount={upload.missingCount}
        onSkip={upload.handleSkipMissing}
      />
      <Toast message={toastMessage} />
    </div>
  );
}
