// 사용자 프로필 mock 서비스. 로그인 단계에서 인증 상태와 연결된다.
import type { UserProfile } from '../types';

const simulateLatency = (ms = 100) => new Promise((r) => setTimeout(r, ms));

let profile: UserProfile = {
  id: 'user-1',
  nickname: '여행자 J',
  bio: '지도 위에 기억을 남기는 중',
  avatarUrl:
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop',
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
