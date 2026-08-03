import type { ReactNode } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AppLayout from './layouts/AppLayout';
import FindEmailPage from './pages/FindEmailPage';
import FindPasswordPage from './pages/FindPasswordPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import PlaceDetailPage from './pages/PlaceDetailPage';
import ProfilePage from './pages/ProfilePage';
import SearchDetailPage from './pages/SearchDetailPage';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/SettingsPage';
import SignupPage from './pages/SignupPage';
import TravelDetailPage from './pages/TravelDetailPage';
import TravelsPage from './pages/TravelsPage';

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}

/** 로그인/게스트가 아니면 로그인 화면으로 보낸다 */
function RequireAuth() {
  const { status } = useAuth();
  if (status === 'anonymous') return <Navigate to="/login" replace />;
  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <FullScreen>
            <LoginPage />
          </FullScreen>
        }
      />
      <Route
        path="/signup"
        element={
          <FullScreen>
            <SignupPage />
          </FullScreen>
        }
      />
      <Route
        path="/find-email"
        element={
          <FullScreen>
            <FindEmailPage />
          </FullScreen>
        }
      />
      <Route
        path="/find-password"
        element={
          <FullScreen>
            <FindPasswordPage />
          </FullScreen>
        }
      />
      {/* 로그인/게스트만 접근 가능한 화면들 */}
      <Route element={<RequireAuth />}>
      {/* BottomNav가 있는 메인 탭 화면들 */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/travels" element={<TravelsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      {/* 전체 화면 페이지 (BottomNav 없음) */}
      <Route
        path="/search"
        element={
          <FullScreen>
            <SearchPage />
          </FullScreen>
        }
      />
      <Route
        path="/search/:publicId"
        element={
          <FullScreen>
            <SearchDetailPage />
          </FullScreen>
        }
      />
      <Route
        path="/travels/:travelId"
        element={
          <FullScreen>
            <TravelDetailPage />
          </FullScreen>
        }
      />
      <Route
        path="/travels/:travelId/places/:placeId"
        element={
          <FullScreen>
            <PlaceDetailPage />
          </FullScreen>
        }
      />
      <Route
        path="/settings"
        element={
          <FullScreen>
            <SettingsPage />
          </FullScreen>
        }
      />
      </Route>
    </Routes>
  );
}

/** BottomNav 없는 전체 화면 컨테이너 (모바일 430px 규칙 동일 적용) */
function FullScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh justify-center bg-[#141712]">
      <div className="relative h-dvh w-full max-w-[430px] min-w-[320px] overflow-hidden bg-white">
        {children}
      </div>
    </div>
  );
}
