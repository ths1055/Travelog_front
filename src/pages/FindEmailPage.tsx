import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { findEmail } from '../services/authService';
import { useToast } from '../hooks/useToast';

/** SRS 0.2.5 - 아이디(이메일) 찾기: 이름 + 생년월일 → 마스킹된 이메일 */
export default function FindEmailPage() {
  const navigate = useNavigate();
  const { toastMessage, showToast } = useToast();

  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const result = await findEmail({ name, birthDate });
      setMaskedEmail(result);
    } catch (err) {
      // 예외 처리: 필수값 누락 / 일치하는 계정 없음
      showToast(err instanceof Error ? err.message : '아이디 찾기에 실패했어요');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetry = () => {
    setMaskedEmail(null);
    setName('');
    setBirthDate('');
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

      <h1 className="mb-1 text-2xl font-black text-black">아이디 찾기</h1>
      <p className="mb-8 text-sm font-medium text-zinc-500">
        가입 시 입력한 이름과 생년월일을 확인해주세요
      </p>

      {maskedEmail === null ? (
        <>
          <div className="mb-6 space-y-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="이름"
              autoComplete="name"
              className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
            />
            <div>
              <label className="mb-1.5 block px-1 text-xs font-bold text-zinc-400">
                생년월일
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                max={new Date().toISOString().slice(0, 10)}
                className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="w-full rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
          >
            {submitting ? '찾는 중...' : '아이디 찾기'}
          </button>
        </>
      ) : (
        <div className="rounded-2xl bg-zinc-50 p-6">
          <p className="mb-1 text-sm font-bold text-zinc-500">계정을 찾았어요</p>
          <p className="mb-6 text-base font-black text-black">{maskedEmail} 로 가입하셨어요</p>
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
            다시 찾기
          </button>
        </div>
      )}

      <Toast message={toastMessage} />
    </div>
  );
}
