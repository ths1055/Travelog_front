// 페이지에서 직접 API를 호출하지 않고 이 서비스 계층을 통한다.
// 현재는 mock in-memory 구현이며, 이후 apis/ 계층(FastAPI)으로 교체한다.
import type { MapMarkerData, PublicTravel, Travel } from '../types';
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
  const trimmed = keyword.trim();
  if (!trimmed) return [];
  return publicTravels;
}

/** 내부 store 직접 갱신용 (이후 단계에서 upload/edit 서비스가 사용) */
export function replaceTravels(next: Travel[]): void {
  travels = next.map((t) => ({ ...t }));
}
