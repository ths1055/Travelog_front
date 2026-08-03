import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';
import WithdrawSheet from '../components/profile/WithdrawSheet';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';

/** 앱 버전/개발자 정보 (SRS 3.1.5) — 하드코딩 표기 */
const APP_VERSION = 'Travelog v0.1.0';
const TEAM_NAME = 'Travelog Team';

/** 설정 페이지 — 로그아웃 / 회원 탈퇴 / 앱 정보 (SRS 2.1.1~2.1.3, 3.1.5) */
export default function SettingsPage() {
  const navigate = useNavigate();
  const { isGuest, logout, withdrawAccount } = useAuth();
  const { toastMessage, showToast } = useToast();

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleWithdraw = async (password: string) => {
    await withdrawAccount(password); // 검증 실패 시 throw → WithdrawSheet가 토스트로 안내
    setWithdrawOpen(false);
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white">
      <div className="flex items-center gap-3 px-6 pt-12 pb-6">
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => navigate(-1)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-black"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h2 className="text-xl font-black text-black">설정</h2>
      </div>

      <div className="flex-1 space-y-2 px-6">
        <button
          type="button"
          className="w-full rounded-2xl bg-zinc-50 px-4 py-4 text-left font-bold text-black"
          onClick={() => setLogoutConfirmOpen(true)}
        >
          로그아웃
        </button>

        {/* 게스트는 삭제할 실제 계정이 없으므로 탈퇴 메뉴 대신 안내만 표시 */}
        {isGuest ? (
          <button
            type="button"
            className="w-full rounded-2xl bg-zinc-50 p-4 text-left"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            <p className="text-xs font-bold text-zinc-500">
              게스트 모드입니다. 로그인하고 계정을 만들어보세요.
            </p>
          </button>
        ) : (
          <button
            type="button"
            className="w-full rounded-2xl bg-zinc-50 px-4 py-4 text-left font-bold text-red-500"
            onClick={() => setWithdrawOpen(true)}
          >
            회원 탈퇴
          </button>
        )}

        <div className="pt-8 pb-4 text-center">
          <p className="text-xs font-bold text-zinc-400">{APP_VERSION}</p>
          <p className="mt-1 text-xs text-zinc-300">{TEAM_NAME}</p>
        </div>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="로그아웃 하시겠어요?"
        confirmLabel="로그아웃"
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
      <WithdrawSheet
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        onConfirm={handleWithdraw}
        showToast={showToast}
      />
      <Toast message={toastMessage} />
    </div>
  );
}
