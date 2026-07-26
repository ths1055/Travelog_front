import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';

/** 소셜 로그인 버튼 (브랜드 컬러 준수) */
const SOCIAL_BUTTONS = [
  { label: '카카오로 계속하기', bg: '#FEE500', color: '#000000' },
  { label: '네이버로 계속하기', bg: '#03C75A', color: '#FFFFFF' },
  { label: 'Apple로 계속하기', bg: '#000000', color: '#FFFFFF' },
] as const;

const FOOTER_LINKS = [
  { label: '아이디 찾기', to: '/find-email' },
  { label: '비밀번호 찾기', to: '/find-password' },
  { label: '회원가입', to: '/signup' },
] as const;

/** 로그인 화면 — 이메일 로그인 / 소셜(준비 중) / 게스트 시작 */
export default function LoginPage() {
  const navigate = useNavigate();
  const { login, startGuest } = useAuth();
  const { toastMessage, showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch (err) {
      // 예외 처리: 빈 입력값 등 검증 실패
      showToast(err instanceof Error ? err.message : '로그인에 실패했어요');
      setSubmitting(false);
    }
  };

  const handleGuest = () => {
    startGuest();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex h-full flex-col items-center justify-center overflow-y-auto bg-white px-8">
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight text-black">Travelog</h1>
      <p className="mb-12 text-sm font-medium text-zinc-500">
        사진만 올리면, 여행이 완성됩니다
      </p>

      <div className="mb-8 w-full space-y-3">
        <input
          type="text"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="이메일 또는 아이디"
          autoComplete="username"
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="비밀번호"
          autoComplete="current-password"
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleLogin();
          }}
          className="h-12 w-full rounded-2xl bg-zinc-50 px-4 text-sm font-bold text-black placeholder-zinc-400"
        />
      </div>

      <button
        type="button"
        disabled={submitting}
        onClick={handleLogin}
        className="mb-6 w-full rounded-2xl bg-black py-4 font-bold text-white disabled:opacity-50"
      >
        {submitting ? '로그인 중...' : '로그인'}
      </button>

      <div className="mb-8 w-full space-y-3">
        {SOCIAL_BUTTONS.map((social) => (
          <button
            key={social.label}
            type="button"
            style={{ backgroundColor: social.bg, color: social.color }}
            className="h-12 w-full rounded-2xl text-sm font-bold"
            onClick={() => showToast('곧 제공될 기능이에요')}
          >
            {social.label}
          </button>
        ))}
      </div>

      <div className="mb-6 flex items-center gap-2 text-xs font-medium text-zinc-400">
        {FOOTER_LINKS.map((link, i) => (
          <span key={link.label} className="flex items-center gap-2">
            {i > 0 && <span>·</span>}
            <button type="button" onClick={() => navigate(link.to)}>
              {link.label}
            </button>
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={handleGuest}
        className="pb-8 text-sm font-bold text-zinc-500"
      >
        게스트로 시작하기
      </button>

      <Toast message={toastMessage} />
    </div>
  );
}
