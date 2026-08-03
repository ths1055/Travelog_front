// 사용자 프로필 mock 서비스. 로그인 단계에서 인증 상태와 연결된다.
import type { UserProfile } from '../types';

const simulateLatency = (ms = 100) => new Promise((r) => setTimeout(r, ms));

let profile: UserProfile = {
  id: 'user-1',
  nickname: '여행자 J',
  bio: '지도 위에 기억을 남기는 중',
  avatarUrl:
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop',
  country: null,
  isGuest: false,
};

export async function fetchProfile(): Promise<UserProfile> {
  await simulateLatency();
  return { ...profile };
}

/** 로그인 단계에서 사용: 게스트/로그인 상태 전환 */
export function setGuestMode(isGuest: boolean): void {
  profile = { ...profile, isGuest };
}

/** 로그인/회원가입 성공 시 프로필을 실제 계정 정보로 동기화 */
export function updateProfile(patch: Partial<Pick<UserProfile, 'nickname' | 'bio'>>): void {
  profile = { ...profile, ...patch };
}

export interface ProfileEditInput {
  nickname: string;
  /** 거주 국가/지역. 선택 안 함은 null */
  country: string | null;
  avatarUrl: string;
}

export type ProfileEditResult =
  | { status: 'unchanged' }
  | { status: 'saved'; profile: UserProfile };

/**
 * SRS 2.1 - 프로필 편집 저장.
 * avatarUrl/country는 아직 백엔드에 없는 필드라 이 mock 프로필에만 반영한다.
 * 실제 프로필 API가 생기면 이 함수 내부만 FastAPI PATCH 호출로 교체하면 된다.
 */
export async function updateProfileEdit(input: ProfileEditInput): Promise<ProfileEditResult> {
  const nickname = input.nickname.trim();
  // 예외 처리: 빈 이름
  if (!nickname) {
    throw new Error('이름을 입력해주세요');
  }

  // SRS 2.1 - 기존 값과 완전히 동일하면 저장하지 않고 안내만 (에러가 아닌 정상 흐름)
  const unchanged =
    nickname === profile.nickname &&
    input.country === profile.country &&
    input.avatarUrl === profile.avatarUrl;
  if (unchanged) {
    return { status: 'unchanged' };
  }

  await simulateLatency();
  profile = { ...profile, nickname, country: input.country, avatarUrl: input.avatarUrl };
  return { status: 'saved', profile: { ...profile } };
}
