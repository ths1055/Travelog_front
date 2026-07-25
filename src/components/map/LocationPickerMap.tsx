import { useEffect, useRef } from 'react';
import { MARKER } from '../../constants';
import { useGoogleMaps } from '../../hooks/useGoogleMaps';

interface LocationPickerMapProps {
  /** 초기 중심 (여행의 첫 방문지 등) */
  center: { latitude: number; longitude: number };
  /** 현재 선택된 위치 (없으면 마커 없음) */
  picked: { latitude: number; longitude: number } | null;
  /** 지도 탭으로 위치 선택 */
  onPick: (location: { latitude: number; longitude: number }) => void;
}

const PICKER_ZOOM = 12;
const PICKED_MARKER_SCALE = 8;

/** 지도를 탭해 위치를 직접 지정하는 선택용 지도 (GPS 누락 수동 지정과 동일 패턴) */
export default function LocationPickerMap({ center, picked, onPick }: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;
  const mapsState = useGoogleMaps();

  useEffect(() => {
    if (mapsState !== 'ready' || !containerRef.current || mapRef.current) return;
    const map = new google.maps.Map(containerRef.current, {
      center: { lat: center.latitude, lng: center.longitude },
      zoom: PICKER_ZOOM,
      mapTypeId: 'roadmap',
      disableDefaultUI: true,
      gestureHandling: 'greedy',
      clickableIcons: false,
    });
    map.addListener('click', (e: google.maps.MapMouseEvent) => {
      // 예외 처리: 좌표 없는 클릭 이벤트 무시
      if (!e.latLng) return;
      onPickRef.current({ latitude: e.latLng.lat(), longitude: e.latLng.lng() });
    });
    mapRef.current = map;
  }, [mapsState, center]);

  // 선택 위치 마커 갱신 (예정 방문지이므로 회색)
  useEffect(() => {
    const map = mapRef.current;
    if (mapsState !== 'ready' || !map) return;
    markerRef.current?.setMap(null);
    markerRef.current = null;
    if (!picked) return;
    markerRef.current = new google.maps.Marker({
      position: { lat: picked.latitude, lng: picked.longitude },
      map,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: MARKER.UNVISITED_COLOR,
        fillOpacity: 1,
        strokeWeight: MARKER.MARKER_STROKE_WEIGHT,
        strokeColor: MARKER.MARKER_STROKE_COLOR,
        scale: PICKED_MARKER_SCALE,
      },
    });
    map.panTo({ lat: picked.latitude, lng: picked.longitude });
  }, [mapsState, picked]);

  if (mapsState === 'error') {
    return (
      <div className="flex h-full items-center justify-center bg-zinc-100">
        <p className="text-xs font-bold text-zinc-400">지도를 불러오지 못했어요</p>
      </div>
    );
  }
  return <div ref={containerRef} className="h-full w-full" />;
}
