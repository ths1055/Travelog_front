import { useEffect, useState } from 'react';
import { GOOGLE_MAPS_API_KEY } from '../constants';

const SCRIPT_ID = 'google-maps-script';

type LoadState = 'loading' | 'ready' | 'error';

/**
 * Google Maps JS API 스크립트를 1회만 로드하는 훅.
 * 예외 처리: API 키 누락 / 스크립트 로드 실패 시 'error' 상태 반환.
 */
export function useGoogleMaps(): LoadState {
  const [state, setState] = useState<LoadState>(() =>
    window.google?.maps ? 'ready' : 'loading',
  );

  useEffect(() => {
    if (window.google?.maps) return;

    if (!GOOGLE_MAPS_API_KEY) {
      console.error('[useGoogleMaps] VITE_GOOGLE_MAPS_API_KEY가 설정되지 않았습니다.');
      setState('error');
      return;
    }

    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    const script = existing ?? document.createElement('script');

    const handleLoad = () => setState('ready');
    const handleError = () => setState('error');

    if (!existing) {
      script.id = SCRIPT_ID;
      // language=ko: 지오코딩 결과(방문지 이름)를 브라우저 언어와 무관하게 한국어로 고정
      // libraries=places: 방문지 추가의 장소 검색 자동완성 (SRS: Places API)
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&language=ko&region=KR&libraries=places`;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    return () => {
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
    };
  }, []);

  return state;
}
