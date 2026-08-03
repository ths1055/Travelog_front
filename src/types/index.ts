// DB Schema(CLAUDE.md) 기반 도메인 타입 정의

export type TravelStatus = 'ON_TRIP' | 'COMPLETED';
export type WeatherType = 'SUNNY' | 'CLOUDY' | 'RAINY';

export interface Photo {
  id: string;
  travelId: string;
  placeId: string | null;
  imageUrl: string;
  /** EXIF에서 추출한 촬영 일시 (ISO). 없으면 null */
  exifDate: string | null;
  /** EXIF GPS. 없으면 null → 수동 지정 or 건너뛰기 대상 */
  latitude: number | null;
  longitude: number | null;
}

export interface Place {
  id: string;
  travelId: string;
  name: string;
  latitude: number;
  longitude: number;
  /** 방문 순서 (시간순 정렬 결과) */
  order: number;
  /** 대표 방문 시각 (표시용, ex. "10:30 AM") */
  timeLabel: string;
}

export interface Diary {
  id: string;
  travelId: string;
  placeId: string;
  content: string;
  weather: WeatherType | null;
  aiGenerated: boolean;
}

export interface Travel {
  id: string;
  title: string;
  /** AI 생성 제목 (SRS: AI 제목/요약 생성) */
  aiTitle: string;
  coverPhotoId: string | null;
  coverImageUrl: string;
  country: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  /** 사용자가 수동으로 상태를 지정한 경우. 자동 판정보다 우선 */
  manualStatus: TravelStatus | null;
  places: Place[];
  photos: Photo[];
  diaries: Diary[];
}

/**
 * SRS 1.2 - 홈 지구본에 표시되는 방문지 마커.
 * 여행(Travel)의 Place에서 파생되며, 확정사항 #8에 따라
 * visited = 해당 방문지에 사진이 1장 이상 있는지 (수동 토글 시 오버라이드)
 */
export interface MapMarkerData {
  /** placeId */
  id: string;
  /** 어떤 여행의 방문지인지 (경로는 여행 단위로 연결) */
  travelId: string;
  name: string;
  latitude: number;
  longitude: number;
  /** SRS 1.2.1 / 1.2.2 - 방문(빨강) / 예정(회색) */
  visited: boolean;
  /** SRS 1.2.3 - 여행 내 방문 순서 (점선 경로 연결 순서) */
  order: number;
}

/** 공개 여행의 방문지 (가져오기 시 내 Place로 복사되므로 좌표 포함) */
export interface PublicPlace {
  name: string;
  timeLabel: string;
  latitude: number;
  longitude: number;
}

/** 검색 결과로 노출되는 다른 사용자의 공개 여행 */
export interface PublicTravel {
  id: string;
  title: string;
  imageUrl: string;
  country: string;
  durationDays: number;
  tags: string[];
  /** 검색 매칭용 키워드 (제목/태그 외 추가 검색어) */
  keywords: string[];
  places: PublicPlace[];
}

export interface UserProfile {
  id: string;
  nickname: string;
  bio: string;
  avatarUrl: string;
  /** 거주 국가/지역. 미설정이면 null (SRS 2.1) */
  country: string | null;
  isGuest: boolean;
}
