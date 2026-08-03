interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** 파괴적 동작이면 확인 버튼을 강조 색으로 표시 */
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** 범용 확인/취소 모달 (로그아웃 등 단순 yes/no 확인용) */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = '취소',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-[2rem] bg-white p-6">
        <h3 className="mb-2 text-lg font-black text-black">{title}</h3>
        {message && <p className="mb-6 text-sm text-zinc-500">{message}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            className="flex-1 rounded-2xl bg-zinc-100 py-4 font-bold text-black"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`flex-1 rounded-2xl py-4 font-bold text-white ${
              destructive ? 'bg-red-500' : 'bg-black'
            }`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
