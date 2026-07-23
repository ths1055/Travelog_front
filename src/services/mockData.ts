// 실제 백엔드 연동 전 사용하는 mock 데이터.
// travelService가 이 데이터를 in-memory 상태로 관리한다.
import type { MapMarkerData, PublicTravel, Travel } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
/** 오사카 여행이 ON TRIP으로 자동 판정되도록 마지막 촬영일을 어제로 설정 */
const yesterday = new Date(Date.now() - DAY_MS).toISOString();

const OSAKA_COVER =
  'https://images.unsplash.com/photo-1590559899731-a382839e5549?w=800&auto=format&fit=crop';
const KYOTO_COVER =
  'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=800&auto=format&fit=crop';
const SEOUL_COVER =
  'https://images.unsplash.com/photo-1538485399081-7191377e8241?w=800&auto=format&fit=crop';
const JEJU_COVER =
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=800&auto=format&fit=crop';
const TOKYO_COVER =
  'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop';
const FUKUOKA_COVER =
  'https://images.unsplash.com/photo-1554797589-7241bb691973?w=800&auto=format&fit=crop';

/** SRS 1.2 - 홈 지구본 마커 (방문 완료/미방문) */
export const initialMarkers: MapMarkerData[] = [
  { id: 'tokyo', name: 'Tokyo', latitude: 35.6762, longitude: 139.6503, visited: true, order: 1 },
  { id: 'kyoto', name: 'Kyoto', latitude: 35.0116, longitude: 135.7681, visited: true, order: 2 },
  { id: 'osaka', name: 'Osaka', latitude: 34.6937, longitude: 135.5023, visited: true, order: 3 },
  { id: 'seoul', name: 'Seoul', latitude: 37.5665, longitude: 126.978, visited: false, order: 4 },
  { id: 'jeju', name: 'Jeju', latitude: 33.4996, longitude: 126.5312, visited: false, order: 5 },
];

export const initialTravels: Travel[] = [
  {
    id: 'osaka',
    title: '오사카 여행',
    aiTitle: '오사카 먹방 여행',
    coverPhotoId: 'osaka-p1',
    coverImageUrl: OSAKA_COVER,
    country: 'Japan',
    startDate: '2024-10-15',
    endDate: '2024-10-18',
    createdAt: '2024-10-15T09:00:00Z',
    manualStatus: null,
    places: [
      { id: 'osaka-castle', travelId: 'osaka', name: '오사카 성', latitude: 34.6873, longitude: 135.5259, order: 1, timeLabel: '10:30 AM' },
      { id: 'dotonbori', travelId: 'osaka', name: '도톤보리', latitude: 34.6687, longitude: 135.5013, order: 2, timeLabel: '02:00 PM' },
      { id: 'kuromon', travelId: 'osaka', name: '쿠로몬 시장', latitude: 34.6654, longitude: 135.5033, order: 3, timeLabel: '05:15 PM' },
    ],
    photos: [
      { id: 'osaka-p1', travelId: 'osaka', placeId: 'osaka-castle', imageUrl: OSAKA_COVER, exifDate: yesterday, latitude: 34.6873, longitude: 135.5259 },
      { id: 'osaka-p2', travelId: 'osaka', placeId: 'dotonbori', imageUrl: KYOTO_COVER, exifDate: yesterday, latitude: 34.6687, longitude: 135.5013 },
      { id: 'osaka-p3', travelId: 'osaka', placeId: 'kuromon', imageUrl: OSAKA_COVER, exifDate: yesterday, latitude: 34.6654, longitude: 135.5033 },
    ],
    diaries: [
      { id: 'osaka-d1', travelId: 'osaka', placeId: 'dotonbori', content: '맛있는 타코야끼와 함께', weather: 'SUNNY', aiGenerated: false },
    ],
  },
  {
    id: 'seoul',
    title: '서울 야경 산책',
    aiTitle: '서울의 밤을 걷다',
    coverPhotoId: null,
    coverImageUrl: SEOUL_COVER,
    country: 'Korea',
    startDate: '2024-09-01',
    endDate: '2024-09-03',
    createdAt: '2024-09-01T09:00:00Z',
    manualStatus: null,
    places: [
      { id: 'namsan', travelId: 'seoul', name: 'N서울타워', latitude: 37.5512, longitude: 126.9882, order: 1, timeLabel: '7:00 PM' },
      { id: 'gwangjang', travelId: 'seoul', name: '광장시장', latitude: 37.57, longitude: 126.999, order: 2, timeLabel: '8:30 PM' },
      { id: 'hangang', travelId: 'seoul', name: '한강공원', latitude: 37.528, longitude: 126.933, order: 3, timeLabel: '10:00 PM' },
    ],
    photos: [],
    diaries: [],
  },
  {
    id: 'jeju',
    title: '제주 바다 여행',
    aiTitle: '제주 바다와 하루',
    coverPhotoId: null,
    coverImageUrl: JEJU_COVER,
    country: 'Korea',
    startDate: '2024-08-10',
    endDate: '2024-08-12',
    createdAt: '2024-08-10T09:00:00Z',
    manualStatus: null,
    places: [
      { id: 'seongsan', travelId: 'jeju', name: '성산일출봉', latitude: 33.458, longitude: 126.9426, order: 1, timeLabel: '9:00 AM' },
      { id: 'hyeopjae', travelId: 'jeju', name: '협재해수욕장', latitude: 33.394, longitude: 126.239, order: 2, timeLabel: '2:00 PM' },
    ],
    photos: [],
    diaries: [],
  },
];

/** 검색 결과용 공개 여행 mock */
export const publicTravels: PublicTravel[] = [
  {
    id: 'kyoto-pub',
    title: '교토 벚꽃 여행',
    imageUrl: KYOTO_COVER,
    country: 'Japan',
    durationDays: 3,
    tags: ['벚꽃', '기모노'],
    places: [
      { name: '기요미즈데라', timeLabel: '09:00 AM' },
      { name: '아라시야마 대나무숲', timeLabel: '11:30 AM' },
      { name: '금각사', timeLabel: '02:00 PM' },
    ],
  },
  {
    id: 'tokyo-pub',
    title: '도쿄 미식 기행',
    imageUrl: TOKYO_COVER,
    country: 'Japan',
    durationDays: 4,
    tags: ['미식', '스시'],
    places: [
      { name: '츠키지 시장', timeLabel: '08:00 AM' },
      { name: '센소지', timeLabel: '10:30 AM' },
      { name: '시부야 스카이', timeLabel: '06:00 PM' },
    ],
  },
  {
    id: 'fukuoka-pub',
    title: '후쿠오카 힐링',
    imageUrl: FUKUOKA_COVER,
    country: 'Japan',
    durationDays: 2,
    tags: ['힐링'],
    places: [
      { name: '다자이후 텐만구', timeLabel: '09:30 AM' },
      { name: '오호리 공원', timeLabel: '02:00 PM' },
    ],
  },
  {
    id: 'sapporo-pub',
    title: '삿포로 눈꽃 축제',
    imageUrl: SEOUL_COVER,
    country: 'Japan',
    durationDays: 3,
    tags: ['겨울', '축제'],
    places: [
      { name: '오도리 공원', timeLabel: '10:00 AM' },
      { name: '삿포로 시계탑', timeLabel: '12:00 PM' },
      { name: '노보리베츠', timeLabel: '03:00 PM' },
    ],
  },
];
