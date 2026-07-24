import { useEffect, useRef } from 'react';
import { MAP, MARKER } from '../../constants';
import { useGoogleMaps } from '../../hooks/useGoogleMaps';
import type { Place } from '../../types';

interface MiniRouteMapProps {
  places: Place[];
}

const NUMBER_LABEL_MARKER_SCALE = 10;

/**
 * Travel Detail 미니 지도.
 * 방문지들을 번호 마커로 표시하고 순서대로 점선 경로 연결 (SRS 1.2.3 스타일 공유)
 */
export default function MiniRouteMap({ places }: MiniRouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<Array<google.maps.Marker | google.maps.Polyline>>([]);
  const mapsState = useGoogleMaps();

  useEffect(() => {
    if (mapsState !== 'ready' || !containerRef.current) return;
    // 예외 처리: 방문지가 없으면 지도 생성 생략
    if (places.length === 0) return;

    if (!mapRef.current) {
      mapRef.current = new google.maps.Map(containerRef.current, {
        mapTypeId: 'roadmap',
        disableDefaultUI: true,
        gestureHandling: 'none',
        clickableIcons: false,
      });
    }
    const map = mapRef.current;

    overlaysRef.current.forEach((o) => o.setMap(null));
    overlaysRef.current = [];

    const ordered = [...places].sort((a, b) => a.order - b.order);
    const bounds = new google.maps.LatLngBounds();
    ordered.forEach((p) => bounds.extend({ lat: p.latitude, lng: p.longitude }));
    map.fitBounds(bounds, MAP.MINI_MAP_BOUNDS_PADDING);

    const dashSymbol: google.maps.Symbol = { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 2 };
    overlaysRef.current.push(
      new google.maps.Polyline({
        path: ordered.map((p) => ({ lat: p.latitude, lng: p.longitude })),
        geodesic: true,
        strokeColor: MARKER.ROUTE_COLOR,
        strokeOpacity: 0,
        icons: [{ icon: dashSymbol, offset: '0', repeat: MARKER.ROUTE_DASH_REPEAT }],
        map,
      }),
    );

    ordered.forEach((place) => {
      overlaysRef.current.push(
        new google.maps.Marker({
          position: { lat: place.latitude, lng: place.longitude },
          map,
          title: place.name,
          label: {
            text: String(place.order),
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: 'bold',
          },
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            fillColor: MARKER.VISITED_COLOR,
            fillOpacity: 1,
            strokeWeight: MARKER.MARKER_STROKE_WEIGHT,
            strokeColor: MARKER.MARKER_STROKE_COLOR,
            scale: NUMBER_LABEL_MARKER_SCALE,
          },
        }),
      );
    });
  }, [mapsState, places]);

  if (places.length === 0) {
    return (
      <div className="flex h-full items-center justify-center bg-zinc-100">
        <p className="text-xs font-bold text-zinc-400">표시할 방문지가 없어요</p>
      </div>
    );
  }
  return <div ref={containerRef} className="h-full w-full" />;
}
