// SRS 핵심 플로우: 업로드 → EXIF 추출(날짜/GPS) → 시간순 정렬 → Place 자동 생성
// 브라우저에서 exifr로 실제 EXIF를 파싱한다. (백엔드 연동 시 서버 파싱으로 교체 가능)
import exifr from 'exifr';
import { UPLOAD } from '../constants';
import type { Photo, Place, Travel } from '../types';
import { toIsoDate, toTimeLabel } from '../utils/formatTime';
import { distanceMeters } from '../utils/geo';

interface ParsedPhoto {
  file: File;
  objectUrl: string;
  /** EXIF 촬영일시. 없으면 파일 수정일로 fallback */
  shotAt: Date;
  hasExifDate: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface UploadAnalysisResult {
  /** GPS 있는 사진이 한 장도 없으면 null (여행 생성 불가) */
  travel: Travel | null;
  /** SRS 4.1 예외 - 위치를 알 수 없는 사진 수 (확정사항 #6) */
  missingLocationCount: number;
  totalCount: number;
}

/** 파일 1장의 EXIF 파싱. 실패해도 전체 플로우가 죽지 않도록 개별 try/catch */
async function parsePhoto(file: File): Promise<ParsedPhoto> {
  let shotAt = new Date(file.lastModified);
  let hasExifDate = false;
  let latitude: number | null = null;
  let longitude: number | null = null;

  try {
    const exif = await exifr.parse(file, {
      pick: ['DateTimeOriginal', 'CreateDate'],
    });
    const dateValue: unknown = exif?.DateTimeOriginal ?? exif?.CreateDate;
    if (dateValue instanceof Date && !Number.isNaN(dateValue.getTime())) {
      shotAt = dateValue;
      hasExifDate = true;
    }
  } catch {
    // 예외 처리: EXIF 날짜 파싱 실패 → 파일 수정일 사용
  }

  try {
    const gps = await exifr.gps(file);
    if (
      gps &&
      Number.isFinite(gps.latitude) &&
      Number.isFinite(gps.longitude)
    ) {
      latitude = gps.latitude;
      longitude = gps.longitude;
    }
  } catch {
    // 예외 처리: GPS 파싱 실패 → 위치 미상으로 취급
  }

  return {
    file,
    objectUrl: URL.createObjectURL(file),
    shotAt,
    hasExifDate,
    latitude,
    longitude,
  };
}

/** 시간순으로 정렬된 GPS 사진들을 거리 임계값 기준으로 방문지 클러스터로 묶는다 */
function clusterByDistance(photos: ParsedPhoto[]): ParsedPhoto[][] {
  const clusters: ParsedPhoto[][] = [];
  for (const photo of photos) {
    const last = clusters[clusters.length - 1];
    if (last) {
      const anchor = last[0];
      const dist = distanceMeters(
        anchor.latitude!,
        anchor.longitude!,
        photo.latitude!,
        photo.longitude!,
      );
      if (dist <= UPLOAD.PLACE_CLUSTER_RADIUS_M) {
        last.push(photo);
        continue;
      }
    }
    clusters.push([photo]);
  }
  return clusters;
}

interface GeocodeInfo {
  placeName: string;
  locality: string | null;
  country: string | null;
}

/** Google Geocoding API로 역지오코딩. 실패/미로드 시 fallback 이름 사용 */
async function reverseGeocode(
  lat: number,
  lng: number,
  fallbackName: string,
): Promise<GeocodeInfo> {
  if (!window.google?.maps) {
    return { placeName: fallbackName, locality: null, country: null };
  }
  try {
    const geocoder = new google.maps.Geocoder();
    const { results } = await geocoder.geocode({ location: { lat, lng } });
    const first = results[0];
    if (!first) return { placeName: fallbackName, locality: null, country: null };

    const findComponent = (type: string) =>
      first.address_components.find((c) => c.types.includes(type))?.long_name ?? null;

    // 더 구체적인 지명 우선 (ex. 오사카성 구역 > 주오구 > 오사카시)
    const placeName =
      findComponent('point_of_interest') ??
      findComponent('sublocality_level_2') ??
      findComponent('neighborhood') ??
      findComponent('sublocality_level_1') ??
      findComponent('locality') ??
      fallbackName;

    return {
      placeName,
      locality: findComponent('locality'),
      country: findComponent('country'),
    };
  } catch {
    // 예외 처리: 지오코딩 실패(쿼터/네트워크) → fallback 이름
    return { placeName: fallbackName, locality: null, country: null };
  }
}

/** AI 제목 mock. 실제로는 백엔드 OpenAI GPT 연동으로 교체 예정 */
function generateAiTitle(locality: string | null, placeCount: number): string {
  if (!locality) return '새로운 여행';
  return placeCount >= 3 ? `${locality} 구석구석 여행` : `${locality} 여행`;
}

/** Place Detail 사진 추가용 메타데이터 (SRS 5.1 - EXIF 날짜/시간 자동 추출) */
export interface NewPhotoMeta {
  imageUrl: string;
  exifDate: string | null;
  latitude: number | null;
  longitude: number | null;
}

/** 파일들의 EXIF 메타만 추출 (방문지에 수동 배정할 사진 추가 플로우에서 사용) */
export async function parsePhotoMeta(files: File[]): Promise<NewPhotoMeta[]> {
  const parsed = await Promise.all(files.map(parsePhoto));
  parsed.sort((a, b) => a.shotAt.getTime() - b.shotAt.getTime());
  return parsed.map((p) => ({
    imageUrl: p.objectUrl,
    exifDate: p.hasExifDate ? p.shotAt.toISOString() : null,
    latitude: p.latitude,
    longitude: p.longitude,
  }));
}

/**
 * 업로드된 사진들을 분석해 Travel 초안을 생성한다.
 * - EXIF 날짜 기준 시간순 정렬 (SRS: 시간순 정렬 → Place 자동 생성)
 * - GPS 없는 사진 수를 함께 반환 (확정사항 #6 예외 플로우)
 */
export async function analyzePhotos(files: File[]): Promise<UploadAnalysisResult> {
  // 예외 처리: 파일이 없으면 즉시 반환
  if (files.length === 0) {
    return { travel: null, missingLocationCount: 0, totalCount: 0 };
  }

  const parsed = await Promise.all(files.map(parsePhoto));
  parsed.sort((a, b) => a.shotAt.getTime() - b.shotAt.getTime());

  const located = parsed.filter((p) => p.latitude !== null && p.longitude !== null);
  const missingLocationCount = parsed.length - located.length;

  // 예외 처리: GPS 있는 사진이 한 장도 없으면 여행 생성 불가
  if (located.length === 0) {
    return { travel: null, missingLocationCount, totalCount: parsed.length };
  }

  const travelId = `travel-${Date.now()}`;
  const clusters = clusterByDistance(located);

  const geocoded = await Promise.all(
    clusters.map((cluster, i) =>
      reverseGeocode(cluster[0].latitude!, cluster[0].longitude!, `방문지 ${i + 1}`),
    ),
  );

  const places: Place[] = clusters.map((cluster, i) => ({
    id: `${travelId}-place-${i + 1}`,
    travelId,
    name: geocoded[i].placeName,
    latitude: cluster[0].latitude!,
    longitude: cluster[0].longitude!,
    order: i + 1,
    timeLabel: toTimeLabel(cluster[0].shotAt),
  }));

  const photos: Photo[] = parsed.map((p, i) => {
    const clusterIndex = clusters.findIndex((c) => c.includes(p));
    return {
      id: `${travelId}-photo-${i + 1}`,
      travelId,
      placeId: clusterIndex >= 0 ? places[clusterIndex].id : null,
      imageUrl: p.objectUrl,
      exifDate: p.hasExifDate ? p.shotAt.toISOString() : null,
      latitude: p.latitude,
      longitude: p.longitude,
    };
  });

  const locality = geocoded.find((g) => g.locality)?.locality ?? null;
  const country = geocoded.find((g) => g.country)?.country ?? '어딘가';
  const firstDate = parsed[0].shotAt;
  const lastDate = parsed[parsed.length - 1].shotAt;

  const travel: Travel = {
    id: travelId,
    title: locality ? `${locality} 여행` : '새로운 여행',
    aiTitle: generateAiTitle(locality, places.length),
    coverPhotoId: photos[0].id,
    coverImageUrl: photos[0].imageUrl,
    country,
    startDate: toIsoDate(firstDate),
    endDate: toIsoDate(lastDate),
    createdAt: new Date().toISOString(),
    manualStatus: null,
    places,
    photos,
    diaries: [],
  };

  return { travel, missingLocationCount, totalCount: parsed.length };
}
