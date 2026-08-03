import { useEffect, useState } from 'react';

interface WithdrawSheetProps {
  open: boolean;
  onClose: () => void;
  /** 비밀번호 검증 실패/미지원 계정 시 Error throw (SRS 2.1.1~2.1.3) */
  onConfirm: (password: string) => Promise<void>;
  showToast: (message: string) => void;
}

/** 회원 탈퇴 바텀시트 — 비밀번호 재확인 + 최종 확인 문구 */
export default function WithdrawSheet({
  open,
  onClose,
  onConfirm,
  showToast,
}: WithdrawSheetProps) {
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 시트를 열 때마다 초기화 (확정사항 #5 - 상태 격리)
  useEffect(() => {
    if (open) setPassword('');
  }, [open]);

  const handleWithdraw = async () => {
    setSubmitting(true);
    try {
      await onConfirm(password);
      // 성공 시 상위(SettingsPage)가 로그아웃 처리 + 이동을 담당
    } catch (err) {
      // 예외 처리: 비밀번호 불일치 / 미지원 계정 메시지를 그대로 안내
      showToast(err instanceof Error ? err.message : '탈퇴에 실패했어요');
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-black/30 transition-opacity ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <div
        className={`fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-[2rem] bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.2)] transition-transform duration-300 ${
          open ? 'translate-y-0' : 'translate-y-full'
        }`}
        role="dialog"
        aria-label="회원 탈퇴"
      >
        <div className="mx-auto mb-6 h-1 w-12 rounded-full bg-zinc-200" />
        <h3 className="mb-2 text-xl font-black text-black">회원 탈퇴</h3>
        <p className="mb-6 text-sm text-zinc-500">
          정말 탈퇴하시겠어요? 이 작업은 되돌릴 수 없고, 모든 기록이 사라져요.
        </p>

        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호 확인"
          autoComplete="current-password"
          className="mb-4 h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />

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
            disabled={submitting}
            className="flex-1 rounded-2xl bg-red-500 py-4 font-bold text-white disabled:opacity-50"
            onClick={() => void handleWithdraw()}
          >
            {submitting ? '처리 중...' : '탈퇴하기'}
          </button>
        </div>
      </div>
    </>
  );
}
