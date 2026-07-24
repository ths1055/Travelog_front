import { ArrowLeft, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Toast from '../components/common/Toast';
import PlaceMap from '../components/map/PlaceMap';
import { WEATHER_OPTIONS } from '../constants';
import { useToast } from '../hooks/useToast';
import { useTravel } from '../hooks/useTravel';
import { addPhotosToPlace, savePlaceDiary } from '../services/travelService';
import { parsePhotoMeta } from '../services/uploadService';
import type { WeatherType } from '../types';

/**
 * SRS 5 - 방문지 일기 페이지 (확정사항 #3)
 * 사진 갤러리(가로 스와이프 + 추가) → 날씨 칩(5.2) → 일기 입력(5.3) → 저장 → 미니 지도
 */
export default function PlaceDetailPage() {
  const { travelId, placeId } = useParams<{ travelId: string; placeId: string }>();
  const navigate = useNavigate();
  const { travel, loading, setTravel } = useTravel(travelId);
  const { toastMessage, showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [diaryInput, setDiaryInput] = useState('');
  const [weather, setWeather] = useState<WeatherType | null>(null);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const place = travel?.places.find((p) => p.id === placeId) ?? null;
  const photos = travel?.photos.filter((p) => p.placeId === placeId) ?? [];
  const diary = travel?.diaries.find((d) => d.placeId === placeId) ?? null;

  // 기존 일기/날씨로 입력값 초기화 (최초 1회)
  useEffect(() => {
    if (!initialized && travel && place) {
      setDiaryInput(diary?.content ?? '');
      setWeather(diary?.weather ?? null);
      setInitialized(true);
    }
  }, [initialized, travel, place, diary]);

  // 예외 처리: 잘못된 여행/방문지 id
  if (!loading && (!travel || !place)) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 bg-white">
        <p className="text-sm font-bold text-zinc-400">방문지를 찾을 수 없어요</p>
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
  if (!travel || !place) return <div className="h-full bg-white" />;

  /** SRS 5.1 - 사진 추가: EXIF 날짜/시간 자동 추출 후 이 방문지에 배정 */
  const handleAddPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return; // 예외 처리: 선택 취소
    try {
      const metas = await parsePhotoMeta(files);
      const updated = await addPhotosToPlace(travel.id, place.id, metas);
      setTravel(updated);
      showToast(`사진 ${files.length}장을 추가했어요`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '사진 추가에 실패했어요');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePlaceDiary(travel.id, place.id, diaryInput, weather);
      // 저장 후 목록으로 복귀, 토스트는 Travel Detail에서 표시
      navigate(`/travels/${travel.id}`, {
        replace: true,
        state: { toast: '저장되었습니다' },
      });
    } catch (err) {
      // 예외 처리: 빈 내용 저장 등 검증 실패
      showToast(err instanceof Error ? err.message : '저장에 실패했어요');
      setSaving(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-white pb-8">
      {/* 헤더 */}
      <div className="flex items-center gap-3 px-6 pt-12 pb-4">
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => navigate(-1)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-black"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h2 className="truncate text-lg font-black text-black">
          {place.name} · {place.timeLabel}
        </h2>
      </div>

      {/* 사진 갤러리 (가로 스와이프 + 사진 추가 타일) */}
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-6 pb-4">
        {photos.map((photo) => (
          <div
            key={photo.id}
            className="h-48 w-64 shrink-0 snap-center overflow-hidden rounded-2xl bg-zinc-200"
          >
            <img src={photo.imageUrl} alt={place.name} className="h-full w-full object-cover" />
          </div>
        ))}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex h-48 w-64 shrink-0 snap-center flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300"
        >
          <Plus className="h-8 w-8 text-zinc-400" />
          <span className="text-xs font-bold text-zinc-400">사진 추가</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleAddPhotos}
        />
      </div>

      {/* SRS 5.2 - 날씨 선택 칩 */}
      <div className="flex gap-2 px-6 pb-4">
        {WEATHER_OPTIONS.map((option) => {
          const selected = weather === option.type;
          return (
            <button
              key={option.type}
              type="button"
              onClick={() => setWeather(selected ? null : option.type)}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                selected
                  ? 'border-black bg-black text-white'
                  : 'border-zinc-200 bg-white text-zinc-600'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* SRS 5.3 - 일기 입력 + 저장 */}
      <div className="px-6 pb-4">
        <textarea
          value={diaryInput}
          onChange={(e) => setDiaryInput(e.target.value)}
          placeholder="이곳에서의 기억을 남겨보세요"
          className="h-32 w-full resize-none rounded-2xl bg-zinc-50 p-4 text-sm font-medium text-black placeholder-zinc-400"
        />
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="mt-3 w-full rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
        >
          {saving ? '저장 중...' : '저장'}
        </button>
      </div>

      {/* 하단 미니 지도 */}
      <div className="px-6">
        <div className="h-40 overflow-hidden rounded-2xl bg-zinc-100">
          <PlaceMap place={place} />
        </div>
      </div>

      <Toast message={toastMessage} />
    </div>
  );
}
