// JWT 토큰 저장소. 앱에서 토큰에 직접 접근하는 유일한 지점이다.
// 저장 위치를 바꾸려면 이 파일만 고치면 된다.
// access 30분 / refresh 14일이라, 탭을 닫아도 유지되도록 localStorage를 쓴다.

const ACCESS_TOKEN_KEY = 'travelog-access-token';
const REFRESH_TOKEN_KEY = 'travelog-refresh-token';

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}
