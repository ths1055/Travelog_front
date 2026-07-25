// 인증 mock 서비스. 실제로는 FastAPI JWT 엔드포인트(apis/)로 교체한다.
export type AuthStatus = 'authenticated' | 'guest' | 'anonymous';

/** 새로고침 시에도 세션 동안 로그인 상태 유지 */
const STORAGE_KEY = 'travelog-auth-status';

const simulateLatency = (ms = 300) => new Promise((r) => setTimeout(r, ms));

export async function login(email: string, password: string): Promise<void> {
  // 예외 처리: 빈 입력값
  if (email.trim().length === 0 || password.trim().length === 0) {
    throw new Error('이메일과 비밀번호를 입력해주세요');
  }
  await simulateLatency();
  // mock: 형식만 맞으면 성공. 실제 구현 시 JWT 토큰을 저장한다.
  sessionStorage.setItem(STORAGE_KEY, 'authenticated');
}

export function startGuest(): void {
  sessionStorage.setItem(STORAGE_KEY, 'guest');
}

export function logout(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}

export function getStoredStatus(): AuthStatus {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (stored === 'authenticated' || stored === 'guest') return stored;
  return 'anonymous';
}
