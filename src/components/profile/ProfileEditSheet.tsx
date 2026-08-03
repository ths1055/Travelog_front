import { Camera } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { COUNTRY_OPTIONS } from '../../constants/countryFlags';
import { updateProfileEdit } from '../../services/userService';
import type { Travel, UserProfile } from '../../types';

type EditView = 'form' | 'photo';

interface ProfileEditSheetProps {
  profile: UserProfile;
  /** 기존 업로드 사진 중 선택할 수 있도록 - ProfilePage가 이미 들고 있는 목록 재사용 */
  travels: Travel[];
  open: boolean;
  onClose: () => void;
  /** 저장 성공 시 상위 상태를 즉시 갱신 (새로고침 없이 반영) */
  onSaved: (profile: UserProfile) => void;
  showToast: (message: string) => void;
}

/**
 * SRS 2.1 - 프로필 편집 바텀시트. TravelEditSheet와 동일한 시각 패턴(백드롭,
 * 드래그 핸들, rounded-t, SaveRow) 재사용. 사진/이름/거주 국가를 한 화면에서
 * 편집하고, 대표사진 변경 화면과 동일한 그리드 선택 패턴으로 사진을 고른다.
 */
export default function ProfileEditSheet({
  profile,
  travels,
  open,
  onClose,
  onSaved,
  showToast,
}: ProfileEditSheetProps) {
  const [view, setView] = useState<EditView>('form');
  const [nickname, setNickname] = useState(profile.nickname);
  const [country, setCountry] = useState<string | null>(profile.country);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 시트를 열 때마다 현재 값으로 초기화 (확정사항 #5 - 상태 격리)
  useEffect(() => {
    if (open) {
      setView('form');
      setNickname(profile.nickname);
      setCountry(profile.country);
      setAvatarUrl(profile.avatarUrl);
    }
  }, [open, profile]);

  // 이 여행들에 업로드된 사진 전체 (최신순) - "기존 업로드 사진 중 선택"용
  const uploadedPhotos = travels.flatMap((t) => t.photos).reverse();

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    // 예외 처리: 선택 취소
    if (!file) return;
    setAvatarUrl(URL.createObjectURL(file));
    setView('form');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await updateProfileEdit({ nickname, country, avatarUrl });
      if (result.status === 'unchanged') {
        // SRS 2.1 - 변경된 내용이 없으면 저장 없이 안내 후 종료
        showToast('변경된 내용이 없어요');
      } else {
        onSaved(result.profile);
        showToast('프로필을 수정했어요');
      }
      onClose();
    } catch (err) {
      // 예외 처리: 빈 이름 등 검증 실패는 시트를 유지해 바로 고칠 수 있게 한다
      showToast(err instanceof Error ? err.message : '저장에 실패했어요');
    } finally {
      setSaving(false);
    }
  };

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
        aria-label="프로필 편집"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />

        {view === 'form' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">프로필 편집</h3>

            <div className="mb-6 flex justify-center">
              <button
                type="button"
                aria-label="프로필 사진 변경"
                onClick={() => setView('photo')}
                className="relative h-20 w-20"
              >
                <div className="h-20 w-20 overflow-hidden rounded-full bg-zinc-200">
                  <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                </div>
                <span className="absolute right-0 bottom-0 flex h-7 w-7 items-center justify-center rounded-full bg-black text-white">
                  <Camera className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>

            <div className="mb-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block px-1 text-xs font-bold text-zinc-400">이름</span>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="이름"
                  className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block px-1 text-xs font-bold text-zinc-400">
                  거주 국가/지역
                </span>
                <select
                  value={country ?? ''}
                  onChange={(e) => setCountry(e.target.value || null)}
                  className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black"
                >
                  <option value="">선택 안 함</option>
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                className="flex-1 rounded-2xl bg-zinc-100 py-4 font-bold text-black"
                onClick={onClose}
              >
                취소
              </button>
              <button
                type="button"
                disabled={saving}
                className="flex-2 rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
                onClick={() => void handleSave()}
              >
                {saving ? '저장 중...' : '적용'}
              </button>
            </div>
          </>
        )}

        {view === 'photo' && (
          <>
            <h3 className="mb-4 text-xl font-black text-black">사진 선택</h3>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelected}
            />
            <button
              type="button"
              className="mb-4 block w-full rounded-2xl bg-black py-4 text-center font-bold text-white"
              onClick={() => fileInputRef.current?.click()}
            >
              파일에서 선택
            </button>

            <p className="mb-2 text-xs font-bold text-zinc-400">내 여행 사진 중에서 선택</p>
            {uploadedPhotos.length === 0 ? (
              // 예외 처리: 업로드된 사진이 아직 없는 경우
              <p className="mb-4 text-sm font-bold text-zinc-400">
                아직 업로드한 사진이 없어요
              </p>
            ) : (
              <div className="mb-4 grid max-h-64 grid-cols-4 gap-2 overflow-y-auto">
                {uploadedPhotos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    className={`aspect-square overflow-hidden rounded-xl border-2 ${
                      photo.imageUrl === avatarUrl ? 'border-black' : 'border-transparent'
                    }`}
                    onClick={() => {
                      setAvatarUrl(photo.imageUrl);
                      setView('form');
                    }}
                  >
                    <img src={photo.imageUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="block w-full rounded-2xl bg-zinc-100 py-4 text-center font-bold text-black"
              onClick={() => setView('form')}
            >
              뒤로
            </button>
          </>
        )}
      </div>
    </>
  );
}
