import type { Place, Travel } from '../../types';

interface PlaceListItemProps {
  travel: Travel;
  place: Place;
  onOpen: (placeId: string) => void;
}

const DIARY_PREVIEW_MAX_LENGTH = 20;

/**
 * Travel Detail 방문지 카드 (확정사항 #3 - 리스트일 뿐, 일기 작성은 Place Detail에서)
 */
export default function PlaceListItem({ travel, place, onOpen }: PlaceListItemProps) {
  const diary = travel.diaries.find((d) => d.placeId === place.id);
  const placePhoto = travel.photos.find((p) => p.placeId === place.id);
  // 확정사항 #8 - 사진 유무 = 방문/예정. 예정 방문지는 배지로 구분
  const isPlanned = placePhoto === undefined;
  const thumbnail = placePhoto?.imageUrl ?? travel.coverImageUrl;

  const preview =
    diary && diary.content.length > DIARY_PREVIEW_MAX_LENGTH
      ? `${diary.content.slice(0, DIARY_PREVIEW_MAX_LENGTH)}...`
      : diary?.content;

  return (
    <button
      type="button"
      onClick={() => onOpen(place.id)}
      className="w-full cursor-pointer rounded-[1.5rem] border border-zinc-100 bg-white p-4 text-left shadow-sm"
    >
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-black">
          {place.order}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-bold text-black">{place.name}</p>
            {isPlanned && (
              <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
                예정
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400">{place.timeLabel}</p>
        </div>
        <img
          src={thumbnail}
          alt={place.name}
          className="h-12 w-12 shrink-0 rounded-xl object-cover"
        />
      </div>
      <p
        className={`mt-2 ml-[52px] text-xs ${preview ? 'text-zinc-500' : 'text-zinc-400 italic'}`}
      >
        {preview ?? '아직 일기가 없어요 ✏️'}
      </p>
    </button>
  );
}
