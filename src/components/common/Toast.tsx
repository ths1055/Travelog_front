interface ToastProps {
  message: string | null;
}

/** 상단 중앙 토스트. message가 null이면 투명 처리 */
export default function Toast({ message }: ToastProps) {
  return (
    <div
      className={`pointer-events-none fixed top-20 left-1/2 z-60 -translate-x-1/2 rounded-full bg-black px-6 py-3 text-sm font-bold whitespace-nowrap text-white transition-opacity duration-300 ${
        message ? 'opacity-100' : 'opacity-0'
      }`}
      role="status"
    >
      {message}
    </div>
  );
}
