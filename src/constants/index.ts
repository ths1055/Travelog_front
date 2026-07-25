// Magic Number 금지 규칙에 따라 모든 임계값/설정값을 이곳에서 관리한다.

/** Layout & Viewport (모바일 앱 형식 웹앱) */
export const LAYOUT = {
  /** 모바일 컨테이너 최대 너비 (px) */
  MAX_APP_WIDTH: 430,
  /** 기준 뷰포트 너비 (px) */
  BASE_VIEWPORT_WIDTH: 390,
  /** 최소 지원 너비 (px) */
  MIN_APP_WIDTH: 320,
} as const;

/** SRS 1.1 - 지구본 지도 조회 관련 설정 */
export const MAP = {
  /** 초기 중심 좌표 (한국-일본 사이) */
  DEFAULT_CENTER: { lat: 35.5, lng: 133.0 },
  /** 초기 줌 레벨 (지구본/광역 뷰) */
  DEFAULT_ZOOM: 5.5,
  /** SRS 1.1.1 - 이 줌 이상 확대 시 2D 지도(roadmap)로 전환 */
  MAP_2D_ZOOM_THRESHOLD: 8,
  /** 미니맵 fitBounds 패딩 (px) */
  MINI_MAP_BOUNDS_PADDING: 40,
  /** Place Detail 미니맵 줌 */
  PLACE_MAP_ZOOM: 15,
  /** 홈 지도 fitBounds 패딩 (px) */
  HOME_FIT_BOUNDS_PADDING: 60,
  /** 마커가 1개뿐일 때 fitBounds 대신 사용할 줌 */
  SINGLE_MARKER_ZOOM: 10,
  /** 전체보기에서 마커 탭 시 확대 줌 */
  MARKER_FOCUS_ZOOM: 13,
} as const;

/** SRS 1.2 - 여행 경로 시각화 색상 */
export const MARKER = {
  /** SRS 1.2.1 - 방문 완료 여행지 마커 색 */
  VISITED_COLOR: '#EF4444',
  /** SRS 1.2.2 - 미방문 여행지 마커 색 */
  UNVISITED_COLOR: '#9CA3AF',
  /** SRS 1.2.3 - 경로 점선 색 */
  ROUTE_COLOR: '#9CA3AF',
  MARKER_SCALE: 6,
  MARKER_STROKE_WEIGHT: 2,
  MARKER_STROKE_COLOR: '#FFFFFF',
  /** 점선 반복 간격 */
  ROUTE_DASH_REPEAT: '15px',
} as const;

/** 여행 상태 자동 판정: 마지막 사진 촬영일 기준 N일 이내면 ON TRIP */
export const TRIP_ACTIVE_THRESHOLD_DAYS = 2;

/**
 * 확정사항 #7 - 홈 지도 스마트 기본값:
 * ON TRIP이 없을 때, 최근 여행 종료일이 이 일수 이내면 그 여행만 표시
 */
export const TRIP_RECENT_THRESHOLD_DAYS = 30;

/** 업로드 분석 관련 설정 */
export const UPLOAD = {
  /** 같은 방문지(Place)로 묶는 사진 간 거리 임계값 (m) */
  PLACE_CLUSTER_RADIUS_M: 300,
  /** 분석 오버레이 최소 표시 시간 (ms) - 너무 빨리 사라져 깜빡이는 것 방지 */
  MIN_ANALYSIS_OVERLAY_MS: 1200,
} as const;

/** 토스트 표시 시간 (ms) */
export const TOAST_DURATION_MS = 2000;

/** SRS 5.2 - 날씨 선택 칩 옵션 */
export const WEATHER_OPTIONS = [
  { type: 'SUNNY', label: '☀️ 맑음' },
  { type: 'CLOUDY', label: '☁️ 흐림' },
  { type: 'RAINY', label: '🌧️ 비' },
] as const;

export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';
export const GOOGLE_MAPS_API_KEY: string =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '';
