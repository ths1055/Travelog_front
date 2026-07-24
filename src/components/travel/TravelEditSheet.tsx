import { useEffect, useState } from 'react';
import type { TravelPatch } from '../../services/travelService';
import type { Travel, TravelStatus } from '../../types';
import { getTravelStatus } from '../../utils/travelStatus';

type EditView = 'menu' | 'title' | 'period' | 'status' | 'cover';

interface TravelEditSheetProps {
  travel: Travel;
  open: boolean;
  onClose: () => void;
  /** 저장 로직 (useTravel.update). 검증 실패 시 Error throw */
  onSave: (patch: TravelPatch) => Promise<void>;
  showToast: (message: string) => void;
}

/**
 * 여행 수정 바텀시트 — 제목/기간/상태/대표사진 실제 저장 로직 포함.
 * 상태 변경은 manualStatus로 저장되어 자동 판정보다 우선한다 (확정사항 #1).
 */
export default function TravelEditSheet({
  travel,
  open,
  onClose,
  onSave,
  showToast,
}: TravelEditSheetProps) {
  const [view, setView] = useState<EditView>('menu');
  const [titleInput, setTitleInput] = useState(travel.title);
  const [startInput, setStartInput] = useState(travel.startDate);
  const [endInput, setEndInput] = useState(travel.endDate);
  const [saving, setSaving] = useState(false);

  // 시트를 열 때마다 현재 값으로 초기화 (확정사항 #5 - 상태 격리)
  useEffect(() => {
    if (open) {
      setView('menu');
      setTitleInput(travel.title);
      setStartInput(travel.startDate);
      setEndInput(travel.endDate);
    }
  }, [open, travel]);

  const save = async (patch: TravelPatch, successMessage: string) => {
    setSaving(true);
    try {
      await onSave(patch);
      showToast(successMessage);
      onClose();
    } catch (err) {
      // 예외 처리: 검증 실패(빈 제목/기간 역전 등) 메시지를 그대로 안내
      showToast(err instanceof Error ? err.message : '저장에 실패했어요');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = (status: TravelStatus | null) =>
    save({ manualStatus: status }, status ? '여행 상태를 변경했어요' : '자동 판정으로 되돌렸어요');

  const menuItems: Array<{ label: string; view: EditView }> = [
    { label: '제목 수정', view: 'title' },
    { label: '여행 기간 수정', view: 'period' },
    { label: '여행 상태 변경', view: 'status' },
    { label: '대표사진 변경', view: 'cover' },
  ];

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-[2rem] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        role="dialog"
        aria-label="여행 수정"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />

        {view === 'menu' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">여행 수정</h3>
            <div className="space-y-2">
              {menuItems.map((item) => (
                <button
                  key={item.view}
                  type="button"
                  className="w-full rounded-2xl bg-zinc-50 px-4 py-4 text-left font-bold text-black"
                  onClick={() => setView(item.view)}
                >
                  {item.label}
                </button>
              ))}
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

        {view === 'title' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">제목 수정</h3>
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="여행 제목"
              className="mb-4 h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
            />
            <SaveRow
              saving={saving}
              onBack={() => setView('menu')}
              onSave={() => save({ title: titleInput }, '제목을 수정했어요')}
            />
          </>
        )}

        {view === 'period' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">여행 기간 수정</h3>
            <div className="mb-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-zinc-400">시작일</span>
                <input
                  type="date"
                  value={startInput}
                  onChange={(e) => setStartInput(e.target.value)}
                  className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-zinc-400">종료일</span>
                <input
                  type="date"
                  value={endInput}
                  onChange={(e) => setEndInput(e.target.value)}
                  className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black"
                />
              </label>
            </div>
            <SaveRow
              saving={saving}
              onBack={() => setView('menu')}
              onSave={() =>
                save({ startDate: startInput, endDate: endInput }, '여행 기간을 수정했어요')
              }
            />
          </>
        )}

        {view === 'status' && (
          <>
            <h3 className="mb-1 text-xl font-black text-black">여행 상태 변경</h3>
            <p className="mb-4 text-xs text-zinc-400">
              현재: {getTravelStatus(travel) === 'ON_TRIP' ? '● ON TRIP' : '✓ COMPLETED'}
              {travel.manualStatus ? ' (수동 설정)' : ' (자동 판정)'}
            </p>
            <div className="space-y-2">
              <button
                type="button"
                disabled={saving}
                className="w-full rounded-2xl bg-green-50 px-4 py-4 text-left font-bold text-green-600"
                onClick={() => setStatus('ON_TRIP')}
              >
                ● ON TRIP
              </button>
              <button
                type="button"
                disabled={saving}
                className="w-full rounded-2xl bg-zinc-50 px-4 py-4 text-left font-bold text-zinc-600"
                onClick={() => setStatus('COMPLETED')}
              >
                ✓ COMPLETED
              </button>
              {travel.manualStatus && (
                <button
                  type="button"
                  disabled={saving}
                  className="w-full rounded-2xl bg-zinc-50 px-4 py-4 text-left font-bold text-zinc-400"
                  onClick={() => setStatus(null)}
                >
                  자동 판정으로 되돌리기
                </button>
              )}
            </div>
            <BackButton onBack={() => setView('menu')} />
          </>
        )}

        {view === 'cover' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">대표사진 변경</h3>
            {travel.photos.length === 0 ? (
              // 예외 처리: 사진이 없는 여행
              <p className="mb-4 text-sm font-bold text-zinc-400">
                이 여행에는 아직 사진이 없어요
              </p>
            ) : (
              <div className="mb-4 grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
                {travel.photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    disabled={saving}
                    className={`aspect-square overflow-hidden rounded-xl border-2 ${
                      photo.id === travel.coverPhotoId ? 'border-black' : 'border-transparent'
                    }`}
                    onClick={() =>
                      save({ coverPhotoId: photo.id }, '대표사진을 변경했어요')
                    }
                  >
                    <img src={photo.imageUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            <BackButton onBack={() => setView('menu')} />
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

function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      className="mt-4 block w-full rounded-2xl bg-zinc-100 py-4 text-center font-bold text-black"
      onClick={onBack}
    >
      뒤로
    </button>
  );
}
