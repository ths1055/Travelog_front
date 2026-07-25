import { useRef } from 'react';

interface UploadSheetProps {
  open: boolean;
  onClose: () => void;
  /** 사진 선택 완료 시 호출. 분석 플로우는 상위(HomePage)가 담당 */
  onFilesSelected: (files: File[]) => void;
}

/** New Trip 바텀시트 — 사진 라이브러리 선택 진입점 */
export default function UploadSheet({ open, onClose, onFilesSelected }: UploadSheetProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    // 같은 파일을 다시 선택해도 change 이벤트가 발생하도록 초기화
    e.target.value = '';
    // 예외 처리: 선택 취소(0장)면 시트 유지
    if (files.length === 0) return;
    onFilesSelected(files);
  };

  return (
    <>
      {/* 백드롭 (BottomNav z-50 오버레이보다 위) */}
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
        aria-label="새 여행 만들기"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />
        <h3 className="mb-2 text-xl font-black text-black">New Trip</h3>
        <p className="mb-6 text-sm text-zinc-500">Select photos from your recent travel.</p>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={handleChange}
        />
        <button
          type="button"
          className="mb-3 block w-full rounded-2xl bg-black py-4 text-center font-bold text-white"
          onClick={() => fileInputRef.current?.click()}
        >
          Select from Library
        </button>
        <button
          type="button"
          className="block w-full rounded-2xl bg-zinc-100 py-4 text-center font-bold text-black"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </>
  );
}
