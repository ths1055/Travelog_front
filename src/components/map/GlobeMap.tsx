import { useEffect, useRef } from 'react';
import { MAP, MARKER } from '../../constants';
import { useGoogleMaps } from '../../hooks/useGoogleMaps';
import type { MapMarkerData } from '../../types';

interface GlobeMapProps {
  markers: MapMarkerData[];
  /** 마커 탭 시 호출 (placeId). 모드에 따라 토글/루트 보기 등 상위에서 결정 */
  onMarkerClick?: (markerId: string) => void;
  /** 지정되면 해당 위치로 pan + 확대 (전체보기 마커 탭 인터랙션) */
  focus?: { latitude: number; longitude: number } | null;
}

/**
 * SRS 1.1 - 홈 지구본 지도.
 * - 1.1.1 핀치/휠 줌 확대·축소, 임계 줌 이상 확대 시 2D(roadmap) 전환
 * - 1.2.1 방문(사진 있음) = 빨간 마커 / 1.2.2 예정(사진 없음) = 회색 마커 (확정사항 #8)
 * - 1.2.3 여행(travelId) 단위로 방문 순서(order)대로 회색 점선 경로 연결
 * - 1.2.4 markers prop 변경 시 마커/경로 즉시 재렌더
 * - 표시 대상(마커 집합)이 바뀌면 해당 영역으로 자동 fitBounds
 */
export default function GlobeMap({ markers, onMarkerClick, focus }: GlobeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerInstancesRef = useRef<google.maps.Marker[]>([]);
  const routesRef = useRef<google.maps.Polyline[]>([]);
  /** fitBounds는 마커 "집합"이 바뀔 때만 (색상 토글로는 재조정하지 않음) */
  const boundsKeyRef = useRef<string>('');
  const mapsState = useGoogleMaps();

  // 지도 초기화 (1회)
  useEffect(() => {
    if (mapsState !== 'ready' || !containerRef.current || mapRef.current) return;

    const map = new google.maps.Map(containerRef.current, {
      center: MAP.DEFAULT_CENTER,
      zoom: MAP.DEFAULT_ZOOM,
      mapTypeId: 'hybrid',
      disableDefaultUI: true,
      backgroundColor: '#000000',
      gestureHandling: 'greedy', // SRS 1.1.1 - 핀치 제스처 줌
    });

    // SRS 1.1.1 - 줌 임계값 기준 지구본(hybrid) ↔ 2D(roadmap) 전환
    map.addListener('zoom_changed', () => {
      const zoom = map.getZoom();
      if (zoom === undefined) return;
      const next = zoom >= MAP.MAP_2D_ZOOM_THRESHOLD ? 'roadmap' : 'hybrid';
      if (map.getMapTypeId() !== next) map.setMapTypeId(next);
    });

    mapRef.current = map;
  }, [mapsState]);

  // SRS 1.2 - 마커/경로 렌더링. markers 변경 시마다 즉시 갱신 (1.2.4)
  useEffect(() => {
    const map = mapRef.current;
    if (mapsState !== 'ready' || !map) return;

    markerInstancesRef.current.forEach((m) => m.setMap(null));
    markerInstancesRef.current = [];
    routesRef.current.forEach((r) => r.setMap(null));
    routesRef.current = [];

    // 예외 처리: 마커가 없으면 그리지 않음 (안내 문구는 HomePage에서)
    if (markers.length === 0) return;

    // SRS 1.2.3 - 여행 단위로 묶어 각 여행의 방문 순서대로 점선 경로
    const byTravel = new Map<string, MapMarkerData[]>();
    for (const marker of markers) {
      const group = byTravel.get(marker.travelId) ?? [];
      group.push(marker);
      byTravel.set(marker.travelId, group);
    }

    const dashSymbol: google.maps.Symbol = { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 2 };
    byTravel.forEach((group) => {
      const ordered = [...group].sort((a, b) => a.order - b.order);
      if (ordered.length >= 2) {
        routesRef.current.push(
          new google.maps.Polyline({
            path: ordered.map((p) => ({ lat: p.latitude, lng: p.longitude })),
            geodesic: true,
            strokeColor: MARKER.ROUTE_COLOR,
            strokeOpacity: 0,
            icons: [{ icon: dashSymbol, offset: '0', repeat: MARKER.ROUTE_DASH_REPEAT }],
            map,
          }),
        );
      }

      ordered.forEach((place) => {
        const instance = new google.maps.Marker({
          position: { lat: place.latitude, lng: place.longitude },
          map,
          title: place.name,
          optimized: false, // 개별 DOM 요소로 렌더 (접근성/탭 타겟)
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            // SRS 1.2.1 / 1.2.2 - 방문(빨강) / 예정(회색) (확정사항 #8)
            fillColor: place.visited ? MARKER.VISITED_COLOR : MARKER.UNVISITED_COLOR,
            fillOpacity: 1,
            strokeWeight: MARKER.MARKER_STROKE_WEIGHT,
            strokeColor: MARKER.MARKER_STROKE_COLOR,
            scale: MARKER.MARKER_SCALE,
          },
        });
        if (onMarkerClick) {
          instance.addListener('click', () => onMarkerClick(place.id));
        }
        markerInstancesRef.current.push(instance);
      });
    });

    // 표시 대상이 바뀐 경우에만 화면을 해당 영역으로 이동
    const boundsKey = markers
      .map((m) => m.id)
      .sort()
      .join(',');
    if (boundsKey !== boundsKeyRef.current) {
      boundsKeyRef.current = boundsKey;
      if (markers.length === 1) {
        map.setCenter({ lat: markers[0].latitude, lng: markers[0].longitude });
        map.setZoom(MAP.SINGLE_MARKER_ZOOM);
      } else {
        const bounds = new google.maps.LatLngBounds();
        markers.forEach((m) => bounds.extend({ lat: m.latitude, lng: m.longitude }));
        map.fitBounds(bounds, MAP.HOME_FIT_BOUNDS_PADDING);
      }
    }
  }, [mapsState, markers, onMarkerClick]);

  // 전체보기 마커 탭 → 해당 위치로 pan + 확대
  useEffect(() => {
    const map = mapRef.current;
    if (mapsState !== 'ready' || !map || !focus) return;
    map.panTo({ lat: focus.latitude, lng: focus.longitude });
    map.setZoom(MAP.MARKER_FOCUS_ZOOM);
  }, [mapsState, focus]);

  if (mapsState === 'error') {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
        <p className="text-sm font-bold text-zinc-400">지도를 불러오지 못했어요</p>
      </div>
    );
  }

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}
