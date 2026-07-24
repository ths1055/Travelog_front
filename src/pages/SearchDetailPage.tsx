import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { useToast } from '../hooks/useToast';
import {
  fetchPublicTravelById,
  importPublicTravel,
} from '../services/travelService';
import type { PublicTravel } from '../types';

/**
 * 공개 여행 상세 — "내 여행으로 가져오기" 실제 복사 로직 포함.
 * 가져오면 내 여행 리스트에 추가되고 홈 지구본에 미방문(회색) 마커가 생긴다.
 */
export default function SearchDetailPage() {
  const { publicId } = useParams<{ publicId: string }>();
  const navigate = useNavigate();
  const { toastMessage, showToast } = useToast();
  const [publicTravel, setPublicTravel] = useState<PublicTravel | null>(null);
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!publicId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetchPublicTravelById(publicId)
      .then((data) => {
        if (!cancelled) setPublicTravel(data);
      })
      .catch((err) => console.error('[SearchDetailPage] 조회 실패', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [publicId]);

  // 예외 처리: 존재하지 않는 공개 여행
  if (!loading && !publicTravel) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-white">
        <p className="text-sm font-bold text-zinc-400">여행을 찾을 수 없어요</p>
        <button
          type="button"
          className="rounded-2xl bg-black px-6 py-3 font-bold text-white"
          onClick={() => navigate('/search')}
        >
          검색으로 돌아가기
        </button>
      </div>
    );
  }
  if (!publicTravel) return <div className="h-full bg-white" />;

  const handleImport = async () => {
    setImporting(true);
    try {
      const imported = await importPublicTravel(publicTravel.id);
      // 가져온 여행의 상세로 이동해 바로 확인 가능하게, 토스트는 라우터 state로 전달
      navigate(`/travels/${imported.id}`, {
        replace: true,
        state: { toast: '내 여행으로 가져왔어요' },
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : '가져오기에 실패했어요');
      setImporting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white">
      {/* 헤더 이미지 */}
      <div className="relative flex h-56 items-center justify-center overflow-hidden bg-zinc-200">
        <img
          src={publicTravel.imageUrl}
          alt={publicTravel.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-transparent" />
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => navigate(-1)}
          className="absolute top-12 left-6 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/20 text-white backdrop-blur-md"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="absolute bottom-6 left-6">
          <p className="mb-1 text-xs font-bold tracking-widest text-white/70 uppercase">
            Public Travel
          </p>
          <h2 className="text-2xl font-black text-white">{publicTravel.title}</h2>
        </div>
      </div>

      <div className="p-6">
        <p className="mb-6 text-sm font-bold text-zinc-500">
          {publicTravel.country} · {publicTravel.durationDays}일 ·{' '}
          {publicTravel.places.length}개 방문지
        </p>

        <h3 className="mb-3 text-sm font-bold tracking-wider text-zinc-400 uppercase">
          방문지
        </h3>
        <div className="space-y-3">
          {publicTravel.places.map((place, idx) => (
            <div key={place.name} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-black">
                {idx + 1}
              </span>
              <div>
                <p className="text-sm font-bold text-black">{place.name}</p>
                <p className="text-xs text-zinc-400">{place.timeLabel}</p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={importing}
          onClick={handleImport}
          className="mt-8 w-full rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
        >
          {importing ? '가져오는 중...' : '내 여행으로 가져오기'}
        </button>
      </div>

      <Toast message={toastMessage} />
    </div>
  );
}
