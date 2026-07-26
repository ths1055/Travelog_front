import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Toast from '../components/common/Toast';
import MiniRouteMap from '../components/map/MiniRouteMap';
import AddPlaceSheet from '../components/travel/AddPlaceSheet';
import PlaceListItem from '../components/travel/PlaceListItem';
import TravelEditSheet from '../components/travel/TravelEditSheet';
import { useToast } from '../hooks/useToast';
import { useTravel } from '../hooks/useTravel';
import { addPlaceToTravel } from '../services/travelService';
import { formatDateRange } from '../utils/formatDateRange';

/**
 * SRS 5 - 여행 세부 페이지.
 * AI 제목 헤더 + 미니 경로 지도 + 방문지 리스트(탭 → Place Detail, 확정사항 #3)
 * 연필 버튼 → 수정 바텀시트 (제목/기간/상태/대표사진 실제 저장)
 */
export default function TravelDetailPage() {
  const { travelId } = useParams<{ travelId: string }>();
  const navigate = useNavigate();
  const { travel, loading, update, setTravel } = useTravel(travelId);
  const { toastMessage, showToast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [addPlaceOpen, setAddPlaceOpen] = useState(false);
  const location = useLocation();

  // Place Detail에서 저장 후 복귀 시 전달된 토스트 표시 (1회성 state 소비)
  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      showToast(state.toast);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate, showToast]);

  // 예외 처리: 존재하지 않는 여행 id로 접근
  if (!loading && !travel) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-white">
        <p className="text-sm font-bold text-zinc-400">여행을 찾을 수 없어요</p>
        <button
          type="button"
          className="rounded-2xl bg-black px-6 py-3 font-bold text-white"
          onClick={() => navigate('/')}
        >
          홈으로
        </button>
      </div>
    );
  }

  if (!travel) {
    return <div className="h-full bg-white" />;
  }

  return (
    <div className="h-full overflow-y-auto bg-white">
      {/* 헤더 이미지 */}
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-zinc-200">
        <img
          src={travel.coverImageUrl}
          alt={travel.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-transparent" />
        <button
          type="button"
          aria-label="뒤로 가기"
          className="absolute top-12 left-6 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label="여행 수정"
          className="absolute top-12 right-6 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="h-5 w-5" />
        </button>
        <div className="absolute bottom-6 left-6">
          <p className="mb-1 text-xs font-bold tracking-widest text-white/70 uppercase">
            {formatDateRange(travel.startDate, travel.endDate)}
          </p>
          <h2 className="text-2xl font-black text-white">{travel.aiTitle}</h2>
        </div>
      </div>

      <div className="p-6">
        {/* 미니 경로 지도 */}
        <div className="relative mb-6 h-40 overflow-hidden rounded-2xl bg-zinc-100">
          <MiniRouteMap places={travel.places} />
        </div>

        {/* 방문지 리스트 (확정사항 #3 - 일기는 Place Detail에서) */}
        {travel.places.length === 0 ? (
          // 예외 처리: GPS 사진이 없어 방문지가 생성되지 않은 여행
          <p className="text-center text-sm font-bold text-zinc-400">
            아직 방문지가 없어요
          </p>
        ) : (
          <div className="space-y-3">
            {[...travel.places]
              .sort((a, b) => a.order - b.order)
              .map((place) => (
                <PlaceListItem
                  key={place.id}
                  travel={travel}
                  place={place}
                  onOpen={(placeId) =>
                    navigate(`/travels/${travel.id}/places/${placeId}`)
                  }
                />
              ))}
          </div>
        )}

        {/* SRS 4.1 - 방문지 수동 추가 */}
        <button
          type="button"
          onClick={() => setAddPlaceOpen(true)}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-zinc-300 py-4 font-bold text-zinc-400"
        >
          <Plus className="h-5 w-5" />
          방문지 추가
        </button>
      </div>

      <TravelEditSheet
        travel={travel}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSave={update}
        showToast={showToast}
      />
      <AddPlaceSheet
        travel={travel}
        open={addPlaceOpen}
        onClose={() => setAddPlaceOpen(false)}
        onSave={async (input) => {
          const updated = await addPlaceToTravel(travel.id, input);
          setTravel(updated);
          showToast('방문지를 추가했어요');
        }}
        showToast={showToast}
      />
      <Toast message={toastMessage} />
    </div>
  );
}
