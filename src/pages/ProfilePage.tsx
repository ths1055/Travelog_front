import { Pencil, Settings } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Toast from '../components/common/Toast';
import { COUNTRY_FLAGS, DEFAULT_COUNTRY_FLAG } from '../constants/countryFlags';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';
import ProfileEditSheet from '../components/profile/ProfileEditSheet';
import { fetchTravels } from '../services/travelService';
import { fetchProfile } from '../services/userService';
import type { Travel, UserProfile } from '../types';

interface CountryStat {
  country: string;
  tripCount: number;
}

/**
 * SRS 1.3.1 - 계정(프로필).
 * 통계(국가/여행/사진 수)와 방문 국가 목록은 실제 여행 데이터에서 집계한다.
 */
export default function ProfilePage() {
  const navigate = useNavigate();
  const { isGuest, logout } = useAuth();
  const { toastMessage, showToast } = useToast();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [travels, setTravels] = useState<Travel[]>([]);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchProfile(), fetchTravels()])
      .then(([profileData, travelData]) => {
        if (cancelled) return;
        setProfile(profileData);
        setTravels(travelData);
      })
      .catch((err) => console.error('[ProfilePage] 조회 실패', err));
    return () => {
      cancelled = true;
    };
  }, []);

  const photoCount = travels.reduce((sum, t) => sum + t.photos.length, 0);
  const countryStats: CountryStat[] = [];
  for (const travel of travels) {
    const existing = countryStats.find((c) => c.country === travel.country);
    if (existing) existing.tripCount += 1;
    else countryStats.push({ country: travel.country, tripCount: 1 });
  }

  if (!profile) return <div className="h-full bg-white" />;

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-white pb-32">
      {/* 프로필 헤더 - SRS 2.1: 탭 또는 연필 아이콘으로 편집 (게스트는 편집 불가) */}
      <button
        type="button"
        disabled={isGuest}
        onClick={() => setEditOpen(true)}
        className="flex items-center gap-4 px-6 pt-12 pb-4 text-left disabled:pointer-events-none"
      >
        <div className="relative h-16 w-16 shrink-0">
          <div className="h-16 w-16 overflow-hidden rounded-full bg-zinc-200">
            <img
              src={profile.avatarUrl}
              alt={profile.nickname}
              className="h-full w-full object-cover"
            />
          </div>
          {!isGuest && (
            <span className="absolute right-0 bottom-0 flex h-6 w-6 items-center justify-center rounded-full bg-black text-white">
              <Pencil className="h-3 w-3" />
            </span>
          )}
        </div>
        <div>
          <h2 className="text-xl font-black text-black">{profile.nickname}</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            {profile.country ? `${profile.country} · ${profile.bio}` : profile.bio}
          </p>
        </div>
      </button>

      {/* 통계 (실데이터 집계). TRIPS는 홈 전체보기로 이동하는 보조 진입점 */}
      <div className="grid grid-cols-3 gap-4 px-6 py-6">
        <StatItem value={countryStats.length} label="COUNTRIES" />
        <StatItem
          value={travels.length}
          label="TRIPS"
          onClick={() => navigate('/', { state: { mapView: 'all' } })}
        />
        <StatItem value={photoCount} label="PHOTOS" />
      </div>

      <div className="px-6">
        {/* 게스트 모드 안내 — 탭하면 로그인 화면으로 */}
        {isGuest && (
          <button
            type="button"
            className="mb-4 w-full rounded-2xl bg-zinc-100 p-4 text-left"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            <p className="text-xs font-bold text-zinc-500">
              게스트 모드입니다. 로그인하고 기록을 저장하세요.
            </p>
          </button>
        )}

        <h3 className="mb-3 text-sm font-bold tracking-wider text-zinc-400 uppercase">
          Visited Countries
        </h3>
        {/* 예외 처리: 방문 국가가 없는 경우 */}
        {countryStats.length === 0 ? (
          <p className="py-6 text-center text-sm font-bold text-zinc-400">
            아직 방문한 국가가 없어요
          </p>
        ) : (
          countryStats.map((stat) => (
            <div
              key={stat.country}
              className="flex items-center justify-between border-b border-zinc-100 py-4"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">
                  {COUNTRY_FLAGS[stat.country] ?? DEFAULT_COUNTRY_FLAG}
                </span>
                <span className="font-bold text-black">{stat.country}</span>
              </div>
              <span className="text-xs font-bold text-zinc-400">
                {stat.tripCount} {stat.tripCount === 1 ? 'trip' : 'trips'}
              </span>
            </div>
          ))
        )}

        <div className="mt-8 flex justify-center">
          <button
            type="button"
            aria-label="설정"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500"
            onClick={() => navigate('/settings')}
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      <ProfileEditSheet
        profile={profile}
        travels={travels}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={setProfile}
        showToast={showToast}
      />
      <Toast message={toastMessage} />
    </div>
  );
}

function StatItem({
  value,
  label,
  onClick,
}: {
  value: number;
  label: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="text-2xl font-black text-black">{value}</div>
      <div className="mt-1 text-xs font-bold text-zinc-400">{label}</div>
    </>
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="text-center">
        {content}
      </button>
    );
  }
  return <div className="text-center">{content}</div>;
}
