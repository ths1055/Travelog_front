/** 국가명 → 국기 이모지. 지오코딩이 한글/영문 어느 쪽을 주든 대응 */
export const COUNTRY_FLAGS: Record<string, string> = {
  Japan: '🇯🇵',
  일본: '🇯🇵',
  Korea: '🇰🇷',
  'South Korea': '🇰🇷',
  대한민국: '🇰🇷',
  Australia: '🇦🇺',
  호주: '🇦🇺',
};

export const DEFAULT_COUNTRY_FLAG = '🌍';

/**
 * 프로필 편집 - 거주 국가/지역 선택 드롭다운의 옵션 목록 (SRS 2.1).
 * COUNTRY_FLAGS의 별칭 중복(Japan/일본 등)을 피해 대표 표기만 사용한다.
 */
export const COUNTRY_OPTIONS = ['대한민국', '일본', '호주'] as const;
