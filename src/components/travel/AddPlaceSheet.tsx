import { MapPin, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Travel } from '../../types';
import LocationPickerMap from '../map/LocationPickerMap';

type AddPlaceView = 'method' | 'search' | 'map';

interface Prediction {
  placeId: string;
  mainText: string;
  description: string;
}

interface PickedLocation {
  latitude: number;
  longitude: number;
}

interface AddPlaceSheetProps {
  travel: Travel;
  open: boolean;
  onClose: () => void;
  /** 저장 로직 (검증 실패 시 Error throw) */
  onSave: (input: { name: string; latitude: number; longitude: number }) => Promise<void>;
  showToast: (message: string) => void;
}

const AUTOCOMPLETE_DEBOUNCE_MS = 300;

/**
 * SRS 4.1 - 방문지 수동 추가 바텀시트.
 * 장소 검색(Places 자동완성) 또는 지도 탭 직접 지정 중 선택.
 */
export default function AddPlaceSheet({
  travel,
  open,
  onClose,
  onSave,
  showToast,
}: AddPlaceSheetProps) {
  const [view, setView] = useState<AddPlaceView>('method');
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<PickedLocation | null>(null);
  const [saving, setSaving] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // 시트를 열 때마다 초기화 (확정사항 #5 - 상태 격리)
  useEffect(() => {
    if (open) {
      setView('method');
      setName('');
      setQuery('');
      setPredictions([]);
      setPicked(null);
    }
  }, [open]);

  // 장소 검색 자동완성 (디바운스)
  useEffect(() => {
    if (view !== 'search') return;
    const trimmed = query.trim();
    if (!trimmed) {
      setPredictions([]);
      setSearching(false);
      return;
    }
    // 예외 처리: Places 라이브러리 미로드
    if (!window.google?.maps?.places) {
      setSearching(false);
      setPredictions([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      const service = new google.maps.places.AutocompleteService();
      service.getPlacePredictions({ input: trimmed }, (results, status) => {
        if (cancelled) return;
        setSearching(false);
        if (status !== google.maps.places.PlacesServiceStatus.OK || !results) {
          // 예외 처리: 결과 없음/쿼터 초과 등 → 빈 결과로 안내 문구 노출
          setPredictions([]);
          return;
        }
        setPredictions(
          results.map((r) => ({
            placeId: r.place_id,
            mainText: r.structured_formatting.main_text,
            description: r.description,
          })),
        );
      });
    }, AUTOCOMPLETE_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [view, query]);

  /** 자동완성 결과 선택 → placeId 지오코딩으로 좌표 확보 */
  const handlePickPrediction = async (prediction: Prediction) => {
    try {
      const geocoder = new google.maps.Geocoder();
      const { results } = await geocoder.geocode({ placeId: prediction.placeId });
      const location = results[0]?.geometry.location;
      if (!location) throw new Error('장소를 찾을 수 없어요');
      setPicked({ latitude: location.lat(), longitude: location.lng() });
      setName(prediction.mainText);
      setPredictions([]);
      setQuery(prediction.mainText);
    } catch {
      showToast('장소를 찾을 수 없어요');
    }
  };

  const handleSave = async () => {
    // 예외 처리: 위치 미지정 상태로 저장 시도
    if (!picked) {
      showToast('위치를 지정해주세요');
      return;
    }
    setSaving(true);
    try {
      await onSave({ name, latitude: picked.latitude, longitude: picked.longitude });
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : '저장에 실패했어요');
    } finally {
      setSaving(false);
    }
  };

  const firstPlace = travel.places[0];
  const mapCenter = firstPlace
    ? { latitude: firstPlace.latitude, longitude: firstPlace.longitude }
    : { latitude: 36.5, longitude: 127.8 }; // 예외 처리: 방문지 0개면 한반도 중심

  const noResults = !searching && query.trim().length > 0 && predictions.length === 0 && !picked;

  return (
    <>
      <div
        className={`fixed inset-0 z-[55] bg-black/30 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed bottom-0 left-1/2 z-[60] w-full max-w-[430px] -translate-x-1/2 rounded-t-[2rem] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        role="dialog"
        aria-label="방문지 추가"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />

        {view === 'method' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">방문지 추가</h3>
            <div className="space-y-2">
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-4 font-bold text-black"
                onClick={() => {
                  setView('search');
                  setTimeout(() => searchInputRef.current?.focus(), 100);
                }}
              >
                <Search className="h-5 w-5 text-zinc-400" />
                장소 검색
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-2xl bg-zinc-50 px-4 py-4 font-bold text-black"
                onClick={() => setView('map')}
              >
                <MapPin className="h-5 w-5 text-zinc-400" />
                지도에서 지정
              </button>
            </div>
            <button
              type="button"
              className="mt-4 block w-full rounded-2xl bg-zinc-100 py-4 text-center font-bold text-black"
              onClick={onClose}
            >
              취소
            </button>
          </>
        )}

        {view === 'search' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">장소 검색</h3>
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPicked(null);
              }}
              placeholder="장소 이름을 검색하세요"
              className="mb-3 h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
            />
            {predictions.length > 0 && (
              <div className="mb-3 max-h-48 space-y-1 overflow-y-auto">
                {predictions.map((p) => (
                  <button
                    key={p.placeId}
                    type="button"
                    className="w-full rounded-xl px-3 py-3 text-left hover:bg-zinc-50"
                    onClick={() => void handlePickPrediction(p)}
                  >
                    <p className="text-sm font-bold text-black">{p.mainText}</p>
                    <p className="truncate text-xs text-zinc-400">{p.description}</p>
                  </button>
                ))}
              </div>
            )}
            {/* 예외 처리: 검색 결과 없음 → 지도 탭 안내 */}
            {noResults && (
              <div className="mb-3 rounded-2xl bg-zinc-50 p-4">
                <p className="text-sm font-bold text-zinc-500">장소를 찾을 수 없어요</p>
                <button
                  type="button"
                  className="mt-1 text-xs font-bold text-black underline"
                  onClick={() => setView('map')}
                >
                  지도를 탭해 직접 지정하기
                </button>
              </div>
            )}
            {picked && (
              <p className="mb-3 text-xs font-bold text-zinc-400">
                📍 '{name}' 위치가 지정되었어요
              </p>
            )}
            <SaveRow
              saving={saving}
              onBack={() => setView('method')}
              onSave={() => void handleSave()}
            />
          </>
        )}

        {view === 'map' && (
          <>
            <h3 className="mb-1 text-xl font-black text-black">지도에서 지정</h3>
            <p className="mb-3 text-xs font-bold text-zinc-400">
              지도를 탭해 방문지 위치를 지정하세요
            </p>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="장소명 입력"
              className="mb-3 h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
            />
            <div className="mb-3 h-44 overflow-hidden rounded-2xl bg-zinc-100">
              <LocationPickerMap
                center={mapCenter}
                picked={picked}
                onPick={setPicked}
              />
            </div>
            <SaveRow
              saving={saving}
              onBack={() => setView('method')}
              onSave={() => void handleSave()}
            />
          </>
        )}
      </div>
    </>
  );
}

function SaveRow({
  saving,
  onBack,
  onSave,
}: {
  saving: boolean;
  onBack: () => void;
  onSave: () => void;
}) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        className="flex-1 rounded-2xl bg-zinc-100 py-4 font-bold text-black"
        onClick={onBack}
      >
        뒤로
      </button>
      <button
        type="button"
        disabled={saving}
        className="flex-2 rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
        onClick={onSave}
      >
        {saving ? '저장 중...' : '저장'}
      </button>
    </div>
  );
}
