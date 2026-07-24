// 페이지에서 직접 API를 호출하지 않고 이 서비스 계층을 통한다.
// 현재는 mock in-memory 구현이며, 이후 apis/ 계층(FastAPI)으로 교체한다.
import type {
  MapMarkerData,
  Photo,
  PublicTravel,
  Travel,
  TravelStatus,
  WeatherType,
} from '../types';
import type { NewPhotoMeta } from './uploadService';
import { initialMarkers, initialTravels, publicTravels } from './mockData';

/** 네트워크 지연 모사 */
const simulateLatency = (ms = 150) => new Promise((r) => setTimeout(r, ms));

let markers: MapMarkerData[] = [...initialMarkers];
let travels: Travel[] = initialTravels.map((t) => ({ ...t }));

export async function fetchMapMarkers(): Promise<MapMarkerData[]> {
  await simulateLatency();
  return markers.map((m) => ({ ...m }));
}

/**
 * SRS 1.2.4 - 방문 상태 변경.
 * 호출 측(Context)이 반환값으로 상태를 갱신해 마커/경로가 즉시 다시 그려진다.
 */
export async function togglePlaceVisited(markerId: string): Promise<MapMarkerData[]> {
  await simulateLatency(0);
  // 예외 처리: 존재하지 않는 id면 변경 없이 현재 상태 반환
  const exists = markers.some((m) => m.id === markerId);
  if (!exists) {
    console.warn(`[travelService] unknown marker id: ${markerId}`);
    return markers.map((m) => ({ ...m }));
  }
  markers = markers.map((m) => (m.id === markerId ? { ...m, visited: !m.visited } : m));
  return markers.map((m) => ({ ...m }));
}

export async function fetchTravels(): Promise<Travel[]> {
  await simulateLatency();
  return travels.map((t) => ({ ...t }));
}

export async function fetchTravelById(travelId: string): Promise<Travel | null> {
  await simulateLatency();
  return travels.find((t) => t.id === travelId) ?? null;
}

export async function fetchPublicTravels(keyword: string): Promise<PublicTravel[]> {
  await simulateLatency();
  // 예외 처리: 빈 키워드는 빈 결과
  const trimmed = keyword.trim().toLowerCase();
  if (!trimmed) return [];
  return publicTravels.filter((t) => {
    const haystack = [t.title, t.country, ...t.tags, ...t.keywords].map((s) =>
      s.toLowerCase(),
    );
    return haystack.some((s) => s.includes(trimmed));
  });
}

export async function fetchPublicTravelById(publicId: string): Promise<PublicTravel | null> {
  await simulateLatency();
  return publicTravels.find((t) => t.id === publicId) ?? null;
}

/**
 * "내 여행으로 가져오기" - 다른 사용자의 공개 여행을 내 Travel로 복사한다.
 * 사진은 없으므로 커버는 공개 여행 이미지를 쓰고,
 * 아직 가보지 않은 계획이므로 홈 지구본에는 미방문(회색) 마커로 추가한다 (SRS 1.2.2).
 */
export async function importPublicTravel(publicId: string): Promise<Travel> {
  await simulateLatency(0);
  const source = publicTravels.find((t) => t.id === publicId);
  // 예외 처리: 존재하지 않는 공개 여행
  if (!source) throw new Error('여행을 찾을 수 없어요');

  const travelId = `imported-${publicId}-${Date.now()}`;
  const today = new Date().toISOString().slice(0, 10);
  const travel: Travel = {
    id: travelId,
    title: source.title,
    aiTitle: source.title,
    coverPhotoId: null,
    coverImageUrl: source.imageUrl,
    country: source.country,
    startDate: today,
    endDate: today,
    createdAt: new Date().toISOString(),
    // 사진이 없어 자동 판정이 endDate(오늘) 기준 ON TRIP으로 잘못 뜨는 것을 막기 위해
    // 수동 COMPLETED로 시작. 실제 떠나면 상태 변경 시트에서 바꿀 수 있다 (확정사항 #1)
    manualStatus: 'COMPLETED',
    places: source.places.map((p, i) => ({
      id: `${travelId}-place-${i + 1}`,
      travelId,
      name: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      order: i + 1,
      timeLabel: p.timeLabel,
    })),
    photos: [],
    diaries: [],
  };
  return addTravel(travel, { visited: false });
}

/** 내부 store 직접 갱신용 (이후 단계에서 upload/edit 서비스가 사용) */
export function replaceTravels(next: Travel[]): void {
  travels = next.map((t) => ({ ...t }));
}

/** 여행 수정 바텀시트에서 저장 가능한 필드 (제목/기간/상태/대표사진) */
export interface TravelPatch {
  title?: string;
  startDate?: string;
  endDate?: string;
  /** null = 수동 설정 해제 → 자동 판정으로 복귀 (확정사항 #1) */
  manualStatus?: TravelStatus | null;
  coverPhotoId?: string;
}

/**
 * 여행 정보 수정. 검증 실패 시 Error를 던진다 (UI에서 토스트로 안내).
 */
export async function updateTravel(travelId: string, patch: TravelPatch): Promise<Travel> {
  await simulateLatency(0);
  const target = travels.find((t) => t.id === travelId);
  // 예외 처리: 존재하지 않는 여행
  if (!target) throw new Error('여행을 찾을 수 없어요');

  // 예외 처리: 빈 제목
  if (patch.title !== undefined && patch.title.trim().length === 0) {
    throw new Error('제목을 입력해주세요');
  }

  // 예외 처리: 시작일이 종료일보다 늦은 기간
  const nextStart = patch.startDate ?? target.startDate;
  const nextEnd = patch.endDate ?? target.endDate;
  if (new Date(nextStart) > new Date(nextEnd)) {
    throw new Error('시작일이 종료일보다 늦을 수 없어요');
  }

  // 예외 처리: 이 여행의 사진이 아닌 대표사진 지정
  let coverImageUrl = target.coverImageUrl;
  if (patch.coverPhotoId !== undefined) {
    const photo = target.photos.find((p) => p.id === patch.coverPhotoId);
    if (!photo) throw new Error('이 여행의 사진만 대표사진으로 지정할 수 있어요');
    coverImageUrl = photo.imageUrl;
  }

  const updated: Travel = {
    ...target,
    ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
    startDate: nextStart,
    endDate: nextEnd,
    ...(patch.manualStatus !== undefined ? { manualStatus: patch.manualStatus } : {}),
    ...(patch.coverPhotoId !== undefined ? { coverPhotoId: patch.coverPhotoId } : {}),
    coverImageUrl,
  };
  travels = travels.map((t) => (t.id === travelId ? updated : t));
  return { ...updated };
}

/**
 * SRS 5.1 - 방문지에 사진 추가 (EXIF 메타는 uploadService.parsePhotoMeta로 추출).
 */
export async function addPhotosToPlace(
  travelId: string,
  placeId: string,
  metas: NewPhotoMeta[],
): Promise<Travel> {
  await simulateLatency(0);
  const target = travels.find((t) => t.id === travelId);
  if (!target) throw new Error('여행을 찾을 수 없어요');
  if (!target.places.some((p) => p.id === placeId)) {
    throw new Error('방문지를 찾을 수 없어요');
  }
  // 예외 처리: 추가할 사진이 없으면 그대로 반환
  if (metas.length === 0) return { ...target };

  const baseIndex = target.photos.length;
  const newPhotos: Photo[] = metas.map((meta, i) => ({
    id: `${travelId}-photo-${baseIndex + i + 1}-${Date.now()}`,
    travelId,
    placeId,
    imageUrl: meta.imageUrl,
    exifDate: meta.exifDate,
    latitude: meta.latitude,
    longitude: meta.longitude,
  }));

  const updated: Travel = { ...target, photos: [...target.photos, ...newPhotos] };
  travels = travels.map((t) => (t.id === travelId ? updated : t));
  return { ...updated };
}

/**
 * SRS 5.2 / 5.3 - 방문지 일기(내용 + 날씨) 저장. 기존 일기가 있으면 덮어쓴다.
 */
export async function savePlaceDiary(
  travelId: string,
  placeId: string,
  content: string,
  weather: WeatherType | null,
): Promise<Travel> {
  await simulateLatency(0);
  const target = travels.find((t) => t.id === travelId);
  if (!target) throw new Error('여행을 찾을 수 없어요');
  if (!target.places.some((p) => p.id === placeId)) {
    throw new Error('방문지를 찾을 수 없어요');
  }
  const trimmed = content.trim();
  // 예외 처리: 내용도 날씨도 없는 저장 요청
  if (trimmed.length === 0 && weather === null) {
    throw new Error('기록할 내용을 입력해주세요');
  }

  const existing = target.diaries.find((d) => d.placeId === placeId);
  const diaries = existing
    ? target.diaries.map((d) =>
        d.placeId === placeId ? { ...d, content: trimmed, weather } : d,
      )
    : [
        ...target.diaries,
        {
          id: `${travelId}-diary-${placeId}`,
          travelId,
          placeId,
          content: trimmed,
          weather,
          aiGenerated: false,
        },
      ];

  const updated: Travel = { ...target, diaries };
  travels = travels.map((t) => (t.id === travelId ? updated : t));
  return { ...updated };
}

/**
 * 업로드 분석으로 생성된 여행을 저장한다 (확정사항 #2).
 * 홈 지구본에도 새 여행지 마커(방문 완료)를 추가해 즉시 반영한다.
 */
export async function addTravel(
  travel: Travel,
  options: { visited: boolean } = { visited: true },
): Promise<Travel> {
  await simulateLatency(0);
  travels = [travel, ...travels];

  const firstPlace = travel.places[0];
  if (firstPlace && !markers.some((m) => m.id === travel.id)) {
    const nextOrder = markers.reduce((max, m) => Math.max(max, m.order), 0) + 1;
    markers = [
      ...markers,
      {
        id: travel.id,
        name: travel.title,
        latitude: firstPlace.latitude,
        longitude: firstPlace.longitude,
        // SRS 1.2.1 - 사진 업로드 여행은 방문 완료(빨강),
        // SRS 1.2.2 - 가져온 계획 여행은 미방문(회색)
        visited: options.visited,
        order: nextOrder,
      },
    ];
  }
  return { ...travel };
}
