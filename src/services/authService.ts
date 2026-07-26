// 인증 mock 서비스. 실제로는 FastAPI JWT 엔드포인트(apis/)로 교체한다.
export type AuthStatus = 'authenticated' | 'guest' | 'anonymous';

const STORAGE_KEY = 'travelog-auth-status';
/** 현재 로그인된 계정 이메일 (탈퇴 시 본인 계정 판별용) */
const CURRENT_EMAIL_KEY = 'travelog-auth-email';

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
 * 가입 계정 mock 저장소. 새로고침하면 초기화된다(다른 mock 서비스와 동일).
 * 데모용으로 하나 시딩해 로그인/아이디 찾기/비밀번호 찾기를 바로 테스트할 수 있게 한다.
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

/**
 * 로그인. 가입 계정 목록과 대조해 이메일/비밀번호를 검증한다.
 * (회원 탈퇴로 목록에서 제거된 계정은 이후 로그인이 거부된다 — SRS 2.1.1~2.1.3)
 */
export async function login(
  email: string,
  password: string,
): Promise<{ name: string; email: string }> {
  const trimmedEmail = email.trim().toLowerCase();
  // 예외 처리: 빈 입력값
  if (trimmedEmail.length === 0 || password.length === 0) {
    throw new Error('이메일과 비밀번호를 입력해주세요');
  }
  await simulateLatency();
  const account = accounts.find((a) => a.email === trimmedEmail);
  // 예외 처리: 가입되지 않았거나(탈퇴 포함) 비밀번호 불일치
  if (!account || account.password !== password) {
    throw new Error('이메일 또는 비밀번호가 올바르지 않아요');
  }
  sessionStorage.setItem(STORAGE_KEY, 'authenticated');
  sessionStorage.setItem(CURRENT_EMAIL_KEY, account.email);
  return { name: account.name, email: account.email };
}

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  passwordConfirm: string;
  /** YYYY-MM-DD */
  birthDate: string;
}

/** SRS 0.1 - 회원가입. 성공 시 자동 로그인 상태로 전환한다. */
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
  sessionStorage.setItem(STORAGE_KEY, 'authenticated');
  sessionStorage.setItem(CURRENT_EMAIL_KEY, email);
  return { name, email };
}

/** SRS 0.2.5 - 아이디(이메일) 찾기: 이름 + 생년월일로 매칭 후 마스킹된 이메일 반환 */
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

/** SRS 0.2.5 - 비밀번호 찾기: 가입된 이메일인지 확인 (실제 발송은 하지 않는 mock) */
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
  sessionStorage.setItem(STORAGE_KEY, 'guest');
  sessionStorage.removeItem(CURRENT_EMAIL_KEY);
}

export function logout(): void {
  sessionStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(CURRENT_EMAIL_KEY);
}

/**
 * SRS 2.1.1~2.1.3 - 회원 탈퇴. 비밀번호 재확인 후 계정을 목록에서 제거하고
 * 즉시 로그아웃한다. 제거된 계정으로는 이후 login()이 항상 거부된다.
 */
export async function withdrawAccount(password: string): Promise<void> {
  const currentEmail = sessionStorage.getItem(CURRENT_EMAIL_KEY);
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
  // 예외 처리: 비밀번호 불일치
  if (!account || account.password !== password) {
    throw new Error('비밀번호가 일치하지 않아요');
  }
  accounts = accounts.filter((a) => a.email !== currentEmail);
  logout();
}

export function getStoredStatus(): AuthStatus {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (stored === 'authenticated' || stored === 'guest') return stored;
  return 'anonymous';
}
