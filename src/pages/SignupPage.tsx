import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';

/** SRS 0.1 - 회원가입: 이름/이메일/비밀번호/비밀번호 확인/생년월일 */
export default function SignupPage() {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const { toastMessage, showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 에러 메시지
  const [pwError, setPwError] = useState('');

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await signup({ name, email, password, passwordConfirm, birthDate });
      // 가입 성공 → 자동 로그인 후 홈 이동
      navigate('/', { replace: true });
    } catch (err) {
      // 예외 처리: 형식 오류/비밀번호 불일치/이메일 중복 등 (SRS 0.1.1 포함)
      showToast(err instanceof Error ? err.message : '회원가입에 실패했어요');
      setSubmitting(false);
    }
  };

   // 패스워드 입력 감지 및 일치 검사
  const handlePWChange = (value: string) => {
    setPassword(value);
    if (passwordConfirm && value !== passwordConfirm) {
      setPwError("비밀번호가 일치하지 않습니다.");
    } else {
      setPwError('');
    }
  };
  const handlePWConfirmChange = (value: string) => {
    setPasswordConfirm(value);
    if (password && password !== value) {
      setPwError("비밀번호가 일치하지 않습니다.");
    } else {
      setPwError('');
    }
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

      <h1 className="mb-1 text-2xl font-black text-black">회원가입</h1>
      <p className="mb-8 text-sm font-medium text-zinc-500">
        Travelog에서 여행을 기록해보세요
      </p>

      <div className="mb-6 space-y-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="이름"
          autoComplete="name"
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="이메일"
          autoComplete="email"
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => handlePWChange(e.target.value)}
          placeholder="비밀번호 (8자 이상)"
          autoComplete="new-password"
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
        <input
          type="password"
          value={passwordConfirm}
          onChange={(e) => handlePWConfirmChange(e.target.value)}
          placeholder="비밀번호 확인"
          autoComplete="new-password"
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
        <span className="block min-h-[18px] mt-1 ml-2 text-xs text-red-500">
          {pwError}
        </span>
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
        {submitting ? '가입 중...' : '가입하기'}
      </button>

      <Toast message={toastMessage} />
    </div>
  );
}
