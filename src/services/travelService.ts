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
import { initialTravels, publicTravels } from './mockData';

/** 네트워크 지연 모사 */
const simulateLatency = (ms = 150) => new Promise((r) => setTimeout(r, ms));

let travels: Travel[] = initialTravels.map((t) => ({ ...t }));
/** SRS 1.2.4 - 마커 탭으로 수동 변경한 방문 상태 (placeId → visited). 파생값보다 우선 */
let visitedOverrides: Record<string, boolean> = {};

/**
 * 확정사항 #8 - 홈 지도 마커를 여행 데이터에서 파생한다.
 * 방문지에 사진이 1장 이상 있으면 방문(빨강), 없으면 예정(회색).
 * 수동 토글(visitedOverrides)이 있으면 그 값이 우선.
 */
function deriveMarkers(): MapMarkerData[] {
  return travels.flatMap((travel) =>
    travel.places.map((place) => ({
      id: place.id,
      travelId: travel.id,
      name: place.name,
      latitude: place.latitude,
      longitude: place.longitude,
      visited:
        visitedOverrides[place.id] ??
        travel.photos.some((photo) => photo.placeId === place.id),
      order: place.order,
    })),
  );
}

export async function fetchMapMarkers(): Promise<MapMarkerData[]> {
  await simulateLatency();
  return deriveMarkers();
}

/**
 * SRS 1.2.4 - 방문 상태 변경.
 * 호출 측이 반환값으로 상태를 갱신해 마커/경로가 즉시 다시 그려진다.
 */
export async function togglePlaceVisited(placeId: string): Promise<MapMarkerData[]> {
  await simulateLatency(0);
  const current = deriveMarkers().find((m) => m.id === placeId);
  // 예외 처리: 존재하지 않는 id면 변경 없이 현재 상태 반환
  if (!current) {
    console.warn(`[travelService] unknown place id: ${placeId}`);
    return deriveMarkers();
  }
  visitedOverrides = { ...visitedOverrides, [placeId]: !current.visited };
  return deriveMarkers();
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
  // 사진이 없으므로 확정사항 #8에 따라 자동으로 예정(회색) 마커가 된다
  return addTravel(travel);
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
 * SRS 4.1 - 방문지 수동 추가 (장소 검색 또는 지도 탭으로 위치 지정).
 * 리스트 맨 끝(order = 마지막 + 1)에 추가되며, 사진이 없으므로
 * 확정사항 #8에 따라 지도에는 예정(회색) 마커로 표시된다.
 */
export async function addPlaceToTravel(
  travelId: string,
  input: { name: string; latitude: number; longitude: number },
): Promise<Travel> {
  await simulateLatency(0);
  const target = travels.find((t) => t.id === travelId);
  if (!target) throw new Error('여행을 찾을 수 없어요');

  // 예외 처리: 장소명 누락
  const name = input.name.trim();
  if (name.length === 0) throw new Error('장소명을 입력해주세요');
  // 예외 처리: 좌표 누락/비정상 (위치 미지정 저장 시도)
  if (!Number.isFinite(input.latitude) || !Number.isFinite(input.longitude)) {
    throw new Error('위치를 지정해주세요');
  }

  const nextOrder = target.places.reduce((max, p) => Math.max(max, p.order), 0) + 1;
  const updated: Travel = {
    ...target,
    places: [
      ...target.places,
      {
        id: `${travelId}-place-manual-${Date.now()}`,
        travelId,
        name,
        latitude: input.latitude,
        longitude: input.longitude,
        order: nextOrder,
        timeLabel: '시간 미정',
      },
    ],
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
 * 홈 마커는 여행 데이터에서 파생되므로(확정사항 #8) 별도 등록이 필요 없다.
 */
export async function addTravel(travel: Travel): Promise<Travel> {
  await simulateLatency(0);
  travels = [travel, ...travels];
  return { ...travel };
}
