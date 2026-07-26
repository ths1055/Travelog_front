// 인증 서비스. 실제 FastAPI JWT 엔드포인트(apis/auth)를 호출한다.
// 화면(AuthContext/LoginPage)이 쓰는 시그니처는 mock 시절과 동일하게 유지한다.
import * as authApi from '../apis/auth';
import { clearTokens, getRefreshToken, setTokens } from '../apis/tokenStore';

export type AuthStatus = 'authenticated' | 'guest' | 'anonymous';

/** 로그인 여부는 토큰 보유로 판단하므로, 저장소에는 게스트 여부만 따로 기록한다 */
const GUEST_STORAGE_KEY = 'travelog-auth-status';
const GUEST_VALUE = 'guest';

export async function login(email: string, password: string): Promise<void> {
  // 예외 처리: 빈 입력값은 서버까지 보내지 않고 즉시 안내
  if (email.trim().length === 0 || password.trim().length === 0) {
    throw new Error('이메일과 비밀번호를 입력해주세요');
  }

  const tokens = await authApi.login(email.trim(), password);
  setTokens(tokens.access_token, tokens.refresh_token);
  sessionStorage.removeItem(GUEST_STORAGE_KEY);
}

export function startGuest(): void {
  clearTokens();
  sessionStorage.setItem(GUEST_STORAGE_KEY, GUEST_VALUE);
}

export function logout(): void {
  const refreshToken = getRefreshToken();

  // 서버 무효화를 먼저 발사한다 — request()가 Authorization 헤더를 동기적으로 읽으므로
  // 아래 clearTokens()보다 앞서야 access 토큰이 실린다. 응답은 기다리지 않는다.
  if (refreshToken) {
    // 예외 처리: 서버 무효화가 실패해도 로컬 로그아웃은 그대로 진행한다
    void authApi.logout(refreshToken).catch(() => undefined);
  }

  clearTokens();
  sessionStorage.removeItem(GUEST_STORAGE_KEY);
}

export function getStoredStatus(): AuthStatus {
  if (getRefreshToken() !== null) return 'authenticated';
  if (sessionStorage.getItem(GUEST_STORAGE_KEY) === GUEST_VALUE) return 'guest';
  return 'anonymous';
}
