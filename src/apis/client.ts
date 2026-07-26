// FastAPI 백엔드 호출 래퍼.
// Authorization 헤더 부착과 401 → refresh 재시도를 이 파일 한 곳에서만 처리한다.
import { API_BASE_URL } from '../constants';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from './tokenStore';

/** 백엔드 라우터 접두사 */
const API_PREFIX = '/api/v1';

/** 백엔드 전역 예외 핸들러의 공통 응답 포맷 */
interface ApiErrorBody {
  code?: string;
  message?: string;
}

/** HTTP 상태와 백엔드 code를 함께 나르는 에러. message는 그대로 토스트에 노출된다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, message: string, code: string | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** false면 Authorization을 붙이지 않고 401 재시도도 하지 않는다 (로그인/갱신용) */
  auth?: boolean;
}

/** 진행 중인 갱신 요청. 여러 요청이 동시에 401을 받아도 refresh는 1회만 나간다. */
let refreshInFlight: Promise<boolean> | null = null;

async function requestRefresh(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  // 예외 처리: 갱신할 토큰이 없으면 시도하지 않는다
  if (!refreshToken) return false;

  try {
    const response = await fetch(`${API_BASE_URL}${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!response.ok) return false;

    const data = (await response.json()) as { access_token: string; refresh_token: string };
    // 백엔드가 rotation을 하므로(기존 토큰 폐기) 새 refresh 토큰으로 반드시 교체해야 한다
    setTokens(data.access_token, data.refresh_token);
    return true;
  } catch {
    // 예외 처리: 네트워크 오류도 갱신 실패로 취급한다
    return false;
  }
}

function refreshTokens(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function toApiError(response: Response): Promise<ApiError> {
  let message = '요청을 처리하지 못했어요';
  let code: string | null = null;
  try {
    const body = (await response.json()) as ApiErrorBody;
    if (body.message) message = body.message;
    if (body.code) code = body.code;
  } catch {
    // 예외 처리: JSON이 아닌 응답(게이트웨이 오류 등)은 기본 메시지를 쓴다
  }
  return new ApiError(response.status, message, code);
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;

  const send = (): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const accessToken = auth ? getAccessToken() : null;
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
    return fetch(`${API_BASE_URL}${API_PREFIX}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  };

  let response = await send();

  // access 만료(401)면 refresh로 딱 1회 재시도한다. 그래도 401이면 토큰을 버리고 로그아웃.
  if (response.status === 401 && auth) {
    const refreshed = await refreshTokens();
    if (refreshed) response = await send();
    if (!refreshed || response.status === 401) {
      clearTokens();
      throw new ApiError(401, '다시 로그인해주세요', 'UNAUTHORIZED');
    }
  }

  if (!response.ok) throw await toApiError(response);

  // 예외 처리: 204 No Content 등 본문이 없는 응답
  if (response.status === 204) return undefined as unknown as T;
  return (await response.json()) as T;
}
