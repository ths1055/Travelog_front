import { useLocation, useNavigate } from 'react-router-dom';

interface NavItem {
  label: string;
  path: string;
}

// SRS 1.3.3 - 여행 리스트 이동 / 1.3.1 - 계정(Profile) 이동
const NAV_ITEMS: NavItem[] = [
  { label: 'Home', path: '/' },
  { label: 'Travels', path: '/travels' },
  { label: 'Profile', path: '/profile' },
];

/** 하단 고정 내비게이션. safe-area 대응 포함 */
export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="flex items-center justify-around rounded-t-[2.5rem] bg-white px-8 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">
      {NAV_ITEMS.map((item) => {
        const active = pathname === item.path;
        return (
          <button
            key={item.path}
            type="button"
            onClick={() => navigate(item.path)}
            className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-1"
          >
            <span className={`mb-1 h-1 w-1 rounded-full ${active ? 'bg-black' : 'bg-transparent'}`} />
            <span
              className={`text-[11px] font-black tracking-widest text-black uppercase ${active ? '' : 'opacity-40'}`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
