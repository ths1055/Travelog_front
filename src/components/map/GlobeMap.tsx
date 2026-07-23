import { useEffect, useRef } from 'react';
import { MAP, MARKER } from '../../constants';
import { useGoogleMaps } from '../../hooks/useGoogleMaps';
import type { MapMarkerData } from '../../types';

interface GlobeMapProps {
  markers: MapMarkerData[];
  /** 마커 탭 시 호출 (SRS 1.2.4 - 방문 상태 토글 데모 트리거) */
  onMarkerClick?: (markerId: string) => void;
}

/**
 * SRS 1.1 - 홈 지구본 지도.
 * - 1.1.1 핀치/휠 줌 확대·축소, 임계 줌 이상 확대 시 2D(roadmap) 전환
 * - 1.2.1 방문 완료 = 빨간 마커 / 1.2.2 미방문 = 회색 마커
 * - 1.2.3 방문 순서(order)대로 회색 점선 경로 연결
 * - 1.2.4 markers prop 변경 시 마커/경로 즉시 재렌더
 */
export default function GlobeMap({ markers, onMarkerClick }: GlobeMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerInstancesRef = useRef<google.maps.Marker[]>([]);
  const routeRef = useRef<google.maps.Polyline | null>(null);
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
    routeRef.current?.setMap(null);

    // 예외 처리: 마커가 없으면 그리지 않음
    if (markers.length === 0) return;

    const ordered = [...markers].sort((a, b) => a.order - b.order);

    // SRS 1.2.3 - 방문 순서에 따른 회색 점선 경로
    const dashSymbol: google.maps.Symbol = { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 2 };
    routeRef.current = new google.maps.Polyline({
      path: ordered.map((p) => ({ lat: p.latitude, lng: p.longitude })),
      geodesic: true,
      strokeColor: MARKER.ROUTE_COLOR,
      strokeOpacity: 0,
      icons: [{ icon: dashSymbol, offset: '0', repeat: MARKER.ROUTE_DASH_REPEAT }],
      map,
    });

    markerInstancesRef.current = ordered.map((place) => {
      const marker = new google.maps.Marker({
        position: { lat: place.latitude, lng: place.longitude },
        map,
        title: place.name,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          // SRS 1.2.1 / 1.2.2 - 방문 여부에 따른 색 구분
          fillColor: place.visited ? MARKER.VISITED_COLOR : MARKER.UNVISITED_COLOR,
          fillOpacity: 1,
          strokeWeight: MARKER.MARKER_STROKE_WEIGHT,
          strokeColor: MARKER.MARKER_STROKE_COLOR,
          scale: MARKER.MARKER_SCALE,
        },
      });
      if (onMarkerClick) {
        marker.addListener('click', () => onMarkerClick(place.id));
      }
      return marker;
    });
  }, [mapsState, markers, onMarkerClick]);

  if (mapsState === 'error') {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-zinc-900">
        <p className="text-sm font-bold text-zinc-400">지도를 불러오지 못했어요</p>
      </div>
    );
  }

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}
