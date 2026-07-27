import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { requestPasswordReset } from '../services/authService';
import { useToast } from '../hooks/useToast';

/** SRS 0.2.5 - 비밀번호 찾기: 이메일 확인 → 재설정 링크 발송 안내 (mock) */
export default function FindPasswordPage() {
  const navigate = useNavigate();
  const { toastMessage, showToast } = useToast();

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      // 예외 처리: 형식 오류 / 등록되지 않은 이메일
      showToast(err instanceof Error ? err.message : '비밀번호 찾기에 실패했어요');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setSent(false);
    setEmail('');
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white px-8 pt-12 pb-8">
      <button
        type="button"
        aria-label="뒤로 가기"
        onClick={() => navigate('/login')}
        className="mb-6 flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-black"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <h1 className="mb-1 text-2xl font-black text-black">비밀번호 찾기</h1>
      <p className="mb-8 text-sm font-medium text-zinc-500">
        가입한 이메일로 재설정 링크를 보내드려요
      </p>

      {!sent ? (
        <>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일"
            autoComplete="email"
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSubmit();
            }}
            className="mb-6 h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
          />
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="w-full rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
          >
            {submitting ? '확인 중...' : '재설정 링크 보내기'}
          </button>
        </>
      ) : (
        <div className="rounded-2xl bg-zinc-50 p-6">
          <p className="mb-1 text-sm font-bold text-zinc-500">전송 완료</p>
          <p className="mb-6 text-base font-black text-black">
            {email} 로 재설정 링크를 보냈어요
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mb-3 w-full rounded-2xl bg-black py-4 font-bold text-white"
          >
            로그인하러 가기
          </button>
          <button
            type="button"
            onClick={handleRetry}
            className="w-full rounded-2xl bg-zinc-100 py-4 font-bold text-black"
          >
            다시 시도
          </button>
        </div>
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
