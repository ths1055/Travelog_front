// 인증 서비스. login/logout은 실제 FastAPI JWT 엔드포인트(apis/auth)를 호출한다.
// signup/findEmail/requestPasswordReset/withdrawAccount는 해당 백엔드 엔드포인트가
// 아직 없어 당분간 mock으로 유지한다. 화면(AuthContext/LoginPage 등)이 쓰는
// 시그니처는 mock 시절과 동일하게 유지한다.
import * as authApi from '../apis/auth';
import { clearTokens, getRefreshToken, setTokens } from '../apis/tokenStore';

export type AuthStatus = 'authenticated' | 'guest' | 'anonymous';

/** 로그인 여부는 토큰 보유로 판단하므로, 저장소에는 게스트 여부만 따로 기록한다 */
const GUEST_STORAGE_KEY = 'travelog-auth-status';
const GUEST_VALUE = 'guest';

/**
 * 현재 로그인한 사용자(이메일/이름). 실제 로그인 응답(ApiUser)에는 담겨 있지만
 * 토큰과 달리 별도로 저장되지 않으므로, 탈퇴 시 본인 계정 판별 등에 쓸 수 있게
 * 여기서 세션 동안만 기억해둔다.
 */
const CURRENT_USER_KEY = 'travelog-current-user';

interface CurrentUser {
  email: string;
  name: string;
}

function setCurrentUser(user: CurrentUser): void {
  sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

function getCurrentUser(): CurrentUser | null {
  const raw = sessionStorage.getItem(CURRENT_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CurrentUser;
  } catch {
    // 예외 처리: 손상된 저장값
    return null;
  }
}

function clearCurrentUser(): void {
  sessionStorage.removeItem(CURRENT_USER_KEY);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const simulateLatency = (ms = 300) => new Promise((r) => setTimeout(r, ms));

interface MockAccount {
  name: string;
  email: string;
  password: string;
  /** YYYY-MM-DD */
  birthDate: string;
}

/**
 * 회원가입/아이디 찾기/비밀번호 찾기/탈퇴가 참조하는 mock 계정 저장소.
 * 새로고침하면 초기화된다(다른 mock 서비스와 동일). 실제 로그인(authApi.login)은
 * 이 목록과 무관하게 백엔드 DB를 기준으로 동작한다.
 * 데모용으로 하나 시딩해 아이디/비밀번호 찾기를 바로 테스트할 수 있게 한다.
 */
let accounts: MockAccount[] = [
  { name: '여행자 J', email: 'traveler@travelog.app', password: 'travelog1234', birthDate: '1995-05-20' },
];

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  const visible = local.slice(0, 2);
  const maskLength = Math.max(local.length - visible.length, 1);
  return `${visible}${'*'.repeat(maskLength)}@${domain}`;
}

/** 실제 로그인. 성공 시 토큰과 현재 사용자 정보를 저장한다. */
export async function login(
  email: string,
  password: string,
): Promise<{ name: string; email: string }> {
  // 예외 처리: 빈 입력값은 서버까지 보내지 않고 즉시 안내
  if (email.trim().length === 0 || password.trim().length === 0) {
    throw new Error('이메일과 비밀번호를 입력해주세요');
  }

  const tokens = await authApi.login(email.trim(), password);
  setTokens(tokens.access_token, tokens.refresh_token);
  setCurrentUser({ email: tokens.user.email, name: tokens.user.name });
  sessionStorage.removeItem(GUEST_STORAGE_KEY);
  return { name: tokens.user.name, email: tokens.user.email };
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
  /** YYYY-MM-DD */
  birthDate: string;
}

/**
 * SRS 0.1 - 회원가입 (mock, 백엔드 엔드포인트 준비 전).
 * 성공 시 mock 토큰을 발급해 getStoredStatus()가 즉시 'authenticated'로 판정하게 한다.
 * 실제 가입 API가 생기면 이 함수 내부만 authApi 호출로 교체하면 된다.
 */
export async function signup(input: SignupInput): Promise<{ name: string; email: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  // 예외 처리: 필수값 누락
  if (!name || !email || !input.password || !input.birthDate) {
    throw new Error('모든 항목을 입력해주세요');
  }
  // 예외 처리: 이메일 형식
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('올바른 이메일 형식이 아니에요');
  }
  // 예외 처리: 비밀번호 확인 불일치
  if (input.password !== input.passwordConfirm) {
    throw new Error('비밀번호가 일치하지 않아요');
  }
  // 예외 처리: 비밀번호 강도(최소 길이)
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상이어야 해요`);
  }
  // 예외 처리: 미래 생년월일
  if (new Date(input.birthDate).getTime() > Date.now()) {
    throw new Error('생년월일을 확인해주세요');
  }
  // SRS 0.1.1 - 이메일 중복
  if (accounts.some((a) => a.email === email)) {
    throw new Error('이미 사용 중인 이메일이에요');
  }

  await simulateLatency();
  accounts.push({ name, email, password: input.password, birthDate: input.birthDate });

  // mock 토큰: 실제 백엔드가 없어도 getStoredStatus()가 동일한 기준(토큰 보유)으로
  // 로그인 상태를 판정하도록 맞춘다. tokenStore 입장에서는 문자열일 뿐이라 안전하다.
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  setTokens(`mock-access-${stamp}`, `mock-refresh-${stamp}`);
  setCurrentUser({ email, name });
  sessionStorage.removeItem(GUEST_STORAGE_KEY);
  return { name, email };
}

/** SRS 0.2.5 - 아이디(이메일) 찾기: 이름 + 생년월일로 매칭 후 마스킹된 이메일 반환 (mock) */
export async function findEmail(input: { name: string; birthDate: string }): Promise<string> {
  const name = input.name.trim();
  // 예외 처리: 필수값 누락
  if (!name || !input.birthDate) {
    throw new Error('이름과 생년월일을 입력해주세요');
  }
  await simulateLatency();
  const match = accounts.find((a) => a.name === name && a.birthDate === input.birthDate);
  // 예외 처리: 일치하는 계정 없음
  if (!match) {
    throw new Error('일치하는 계정을 찾을 수 없어요');
  }
  return maskEmail(match.email);
}

/** SRS 0.2.5 - 비밀번호 찾기: 가입된 이메일인지 확인 (mock, 실제 발송은 하지 않음) */
export async function requestPasswordReset(email: string): Promise<void> {
  const trimmed = email.trim().toLowerCase();
  // 예외 처리: 빈 입력값
  if (!trimmed) {
    throw new Error('이메일을 입력해주세요');
  }
  // 예외 처리: 이메일 형식
  if (!EMAIL_REGEX.test(trimmed)) {
    throw new Error('올바른 이메일 형식이 아니에요');
  }
  await simulateLatency();
  // 예외 처리: 등록되지 않은 이메일
  if (!accounts.some((a) => a.email === trimmed)) {
    throw new Error('등록되지 않은 이메일이에요');
  }
}

export function startGuest(): void {
  clearTokens();
  clearCurrentUser();
  sessionStorage.setItem(GUEST_STORAGE_KEY, GUEST_VALUE);
}

export function logout(): void {
  const refreshToken = getRefreshToken();

  // 서버 무효화를 먼저 발사한다 — request()가 Authorization 헤더를 동기적으로 읽으므로
  // 아래 clearTokens()보다 앞서야 access 토큰이 실린다. 응답은 기다리지 않는다.
  // (mock 회원가입으로 발급된 가짜 토큰이어도 실패는 catch로 무시되므로 안전하다.)
  if (refreshToken) {
    // 예외 처리: 서버 무효화가 실패해도 로컬 로그아웃은 그대로 진행한다
    void authApi.logout(refreshToken).catch(() => undefined);
  }

  clearTokens();
  clearCurrentUser();
  sessionStorage.removeItem(GUEST_STORAGE_KEY);
}

/**
 * SRS 2.1.1~2.1.3 - 회원 탈퇴 (mock, 백엔드 삭제 엔드포인트 준비 전).
 * 비밀번호 재확인 후 mock 계정 목록에서 제거하고 즉시 로그아웃한다.
 * mock으로 가입/시딩된 계정은 제거 후 login()이 항상 거부한다.
 */
export async function withdrawAccount(password: string): Promise<void> {
  const currentEmail = getCurrentUser()?.email ?? null;
  // 예외 처리: 로그인 계정이 아닌 상태(게스트 등)에서의 호출
  if (!currentEmail) {
    throw new Error('로그인이 필요해요');
  }
  // 예외 처리: 빈 비밀번호
  if (!password) {
    throw new Error('비밀번호를 입력해주세요');
  }
  await simulateLatency();
  const account = accounts.find((a) => a.email === currentEmail);
  // 예외 처리: mock 계정 목록에 없는 사용자 = 실제 백엔드 로그인 계정.
  // 회원 탈퇴 API가 아직 없어 mock으로는 처리할 수 없으므로 정확한 사유를 안내한다.
  if (!account) {
    throw new Error('회원 탈퇴는 준비 중이에요');
  }
  // 예외 처리: 비밀번호 불일치
  if (account.password !== password) {
    throw new Error('비밀번호가 일치하지 않아요');
  }
  accounts = accounts.filter((a) => a.email !== currentEmail);
  logout();
}

export function getStoredStatus(): AuthStatus {
  if (getRefreshToken() !== null) return 'authenticated';
  if (sessionStorage.getItem(GUEST_STORAGE_KEY) === GUEST_VALUE) return 'guest';
  return 'anonymous';
}
