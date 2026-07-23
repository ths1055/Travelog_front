import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/** 여행 검색. 다음 단계에서 구현 예정 (stub) */
export default function SearchPage() {
  const navigate = useNavigate();
  return (
    <div className="flex h-full flex-col bg-white px-6 pt-12">
      <button
        type="button"
        aria-label="뒤로 가기"
        onClick={() => navigate(-1)}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-black"
      >
        <ArrowLeft className="h-5 w-5" />
      </button>
      <p className="mt-6 text-sm font-bold text-zinc-400">검색은 다음 단계에서 구현됩니다.</p>
    </div>
  );
}
