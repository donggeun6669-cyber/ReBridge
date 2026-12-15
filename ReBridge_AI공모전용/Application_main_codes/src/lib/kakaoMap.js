// 카카오맵 SDK 로더 + 지도 초기화 훅 — MapScreen/DreamdriveScreen 공용.
// (예전엔 두 화면에 같은 로딩 코드가 복사돼 있었음. 마커 그리기는 화면별로 다르므로 각자 유지)
import { useCallback, useEffect, useRef } from 'react';

// 지도는 허용 도메인을 확인할 때까지 꺼 둔다. 키는 소스에 저장하지 않는다.
// 다시 켤 때는 브라우저에 공개되는 JavaScript 키만 배포 환경에 설정한다.
const KAKAO_KEY = (import.meta.env.VITE_KAKAO_MAP_JS_KEY || '').trim();
const MAP_SWITCH = false;
export const MAP_ENABLED = MAP_SWITCH && Boolean(KAKAO_KEY);

const SCRIPT_ID = 'kakao-map-sdk';

// 반환: { containerRef(지도 div에 연결), mapRef, runWhenReady(지도 준비 후 실행) }
export function useKakaoMap({ lat, lng, level }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const readyRef = useRef(false);
  const pendingRef = useRef(null);

  // 꺼져 있으면 runWhenReady 로 넘어온 작업을 그냥 버린다(마커 그리기 등이 대기 상태로 남지 않게).
  const runWhenReady = useCallback((fn) => {
    if (!MAP_ENABLED) return;
    if (readyRef.current) fn();
    else pendingRef.current = fn;
  }, []);

  useEffect(() => {
    if (!MAP_ENABLED) return undefined;   // SDK 스크립트를 주입하지 않음 = 카카오 호출 0
    let cancelled = false;
    const initMap = () => {
      if (cancelled || !containerRef.current) return;
      window.kakao.maps.load(() => {
        if (cancelled || !containerRef.current) return;
        mapRef.current = new window.kakao.maps.Map(containerRef.current, {
          center: new window.kakao.maps.LatLng(lat, lng),
          level,
        });
        readyRef.current = true;
        if (pendingRef.current) { pendingRef.current(); pendingRef.current = null; }
      });
    };

    if (window.kakao?.maps) {
      initMap();
    } else {
      const existing = document.getElementById(SCRIPT_ID);
      if (existing) {
        existing.addEventListener('load', initMap);
      } else {
        const script = document.createElement('script');
        script.id = SCRIPT_ID;
        script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(KAKAO_KEY)}&autoload=false`;
        script.onload = initMap;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      mapRef.current = null;
      readyRef.current = false;
    };
    // 초기 중심/레벨은 마운트 시 한 번만 사용.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { containerRef, mapRef, runWhenReady };
}
