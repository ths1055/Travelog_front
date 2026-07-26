// 인증 엔드포인트 바인딩 (POST /auth/login · refresh · logout)
import { request } from './client';

/** 백엔드 UserResponse */
export interface ApiUser {
  id: number;
  email: string;
  name: string;
  birth_date: string | null;
  created_at: string;
}

/** 백엔드 TokenResponse */
export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: ApiUser;
}

export function login(email: string, password: string): Promise<TokenResponse> {
  // auth: false — 로그인 실패(401)는 갱신 대상이 아니라 사용자에게 그대로 보여줘야 한다
  return request<TokenResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}

export function logout(refreshToken: string): Promise<void> {
  return request<void>('/auth/logout', {
    method: 'POST',
    body: { refresh_token: refreshToken },
  });
}
