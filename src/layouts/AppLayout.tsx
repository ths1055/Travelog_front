import { Outlet } from 'react-router-dom';
import BottomNav from '../components/navigation/BottomNav';

/**
 * 모바일 앱 형식 웹앱 컨테이너 (Layout & Viewport 규칙)
 * - 최대 430px 중앙 정렬, 100dvh, 바깥은 중립 배경
 * - Bottom Nav 고정, 지도/콘텐츠는 나머지 전체를 채움
 */
export default function AppLayout() {
  return (
    <div className="flex min-h-dvh justify-center bg-[#141712]">
      <div className="relative flex h-dvh w-full max-w-[430px] min-w-[320px] flex-col overflow-hidden">
        <main className="relative h-full flex-1">
          <Outlet />
        </main>
        <div className="absolute bottom-0 left-0 right-0 z-50">
          <BottomNav />
        </div>
      </div>
    </div>
  );
}
