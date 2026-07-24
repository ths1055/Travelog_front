import { useEffect, useRef } from 'react';
import { MAP, MARKER } from '../../constants';
import { useGoogleMaps } from '../../hooks/useGoogleMaps';
import type { Place } from '../../types';

interface PlaceMapProps {
  place: Place;
}

const SINGLE_MARKER_SCALE = 8;

/** Place Detail 하단 미니 지도 — 방문지 위치 1곳 표시 */
export default function PlaceMap({ place }: PlaceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markerRef = useRef<google.maps.Marker | null>(null);
  const mapsState = useGoogleMaps();

  useEffect(() => {
    if (mapsState !== 'ready' || !containerRef.current) return;

    const position = { lat: place.latitude, lng: place.longitude };
    if (!mapRef.current) {
      mapRef.current = new google.maps.Map(containerRef.current, {
        center: position,
        zoom: MAP.PLACE_MAP_ZOOM,
        mapTypeId: 'roadmap',
        disableDefaultUI: true,
        gestureHandling: 'none',
        clickableIcons: false,
      });
    } else {
      mapRef.current.setCenter(position);
    }

    markerRef.current?.setMap(null);
    markerRef.current = new google.maps.Marker({
      position,
      map: mapRef.current,
      title: place.name,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        fillColor: MARKER.VISITED_COLOR,
        fillOpacity: 1,
        strokeWeight: MARKER.MARKER_STROKE_WEIGHT,
        strokeColor: MARKER.MARKER_STROKE_COLOR,
        scale: SINGLE_MARKER_SCALE,
      },
    });
  }, [mapsState, place]);

  return <div ref={containerRef} className="h-full w-full" />;
}
