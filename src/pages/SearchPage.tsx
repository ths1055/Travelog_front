import { ArrowLeft, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { fetchPublicTravels } from '../services/travelService';
import type { PublicTravel } from '../types';

/** 검색어 추천 칩 */
const SUGGESTED_KEYWORDS = ['일본', '오사카', '도쿄', '제주', '벚꽃'] as const;
/** 입력 후 검색 실행까지 디바운스 (ms) */
const SEARCH_DEBOUNCE_MS = 250;

/**
 * 여행 검색 — 추천 태그 → 키워드 입력 → 공개 여행 결과 리스트.
 * 검색어는 URL 쿼리(?q=)에 보관해 상세에서 뒤로가기 시 결과가 복원된다.
 *
 * 입력값은 로컬 state로만 제어한다. 키 입력마다 URL을 갱신하면
 * 라우터 왕복 중에 한글 IME 조합이 끊겨 글자가 깨지기 때문에,
 * URL 동기화는 디바운스된 검색 시점에만 수행한다.
 */
export default function SearchPage() {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  // 상세에서 뒤로가기로 재진입하면 URL(?q=)에서 검색어 복원
  const [keyword, setKeyword] = useState(() => searchParams.get('q') ?? '');
  const [results, setResults] = useState<PublicTravel[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // 디바운스 검색 + URL 동기화. 이전 요청 결과가 늦게 도착해도 무시 (cancelled)
  useEffect(() => {
    const trimmed = keyword.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      setSearchParams({}, { replace: true });
      return;
    }
    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      // 타이핑마다 히스토리가 쌓이지 않도록 replace로 URL만 갱신
      setSearchParams({ q: trimmed }, { replace: true });
      fetchPublicTravels(trimmed)
        .then((data) => {
          if (!cancelled) setResults(data);
        })
        .catch((err) => console.error('[SearchPage] 검색 실패', err))
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [keyword, setSearchParams]);

  const hasKeyword = keyword.trim().length > 0;

  return (
    <div className="flex h-full flex-col bg-white">
      {/* 검색 헤더 */}
      <div className="flex shrink-0 items-center gap-3 px-6 pt-12 pb-4">
        <button
          type="button"
          aria-label="뒤로 가기"
          onClick={() => navigate('/')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-black"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="국가 또는 도시를 검색하세요"
            className="h-11 w-full rounded-full bg-zinc-100 px-4 pr-10 text-sm font-bold text-black placeholder-zinc-400"
          />
          {hasKeyword && (
            <button
              type="button"
              aria-label="검색어 지우기"
              onClick={() => setKeyword('')}
              className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 추천 키워드 (입력 전) */}
      {!hasKeyword && (
        <div className="flex-1 overflow-y-auto px-6 pt-8">
          <p className="mb-6 text-xl font-black text-black">어디로 떠나고 싶으세요?</p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_KEYWORDS.map((term) => (
              <button
                key={term}
                type="button"
                className="rounded-full bg-zinc-100 px-4 py-2 text-sm font-bold text-black"
                onClick={() => setKeyword(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 검색 결과 */}
      {hasKeyword && (
        <div className="flex-1 space-y-4 overflow-y-auto px-6 pt-4 pb-8">
          {/* 예외 처리: 결과 없음 */}
          {!searching && results.length === 0 && (
            <p className="pt-16 text-center text-sm font-bold text-zinc-400">
              '{keyword.trim()}'에 대한 검색 결과가 없어요
            </p>
          )}
          {results.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(`/search/${item.id}`)}
              className="w-full cursor-pointer overflow-hidden rounded-[2rem] border border-zinc-100 bg-white text-left shadow-lg"
            >
              <div className="h-40 bg-zinc-200">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-5">
                <h3 className="text-lg font-black text-black">{item.title}</h3>
                <p className="mt-1 text-xs font-bold text-zinc-400">
                  {item.country} · {item.durationDays}일 ·{' '}
                  {item.tags.map((tag) => `#${tag}`).join(' ')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
