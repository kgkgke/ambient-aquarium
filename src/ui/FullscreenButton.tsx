interface FullscreenButtonProps {
  isFullscreen: boolean;
  onClick: () => void;
}

/**
 * 우측 상단 안전 영역 내부 설정 아이콘 왼쪽에 배치되는 반투명 전체화면 토글 버튼.
 */
export function FullscreenButton({ isFullscreen, onClick }: FullscreenButtonProps) {
  const label = isFullscreen ? '전체화면 나가기' : '전체화면으로 보기';

  return (
    <button
      id="fullscreen-trigger-button"
      type="button"
      className={`settings-trigger-btn ${isFullscreen ? 'is-active' : ''}`}
      aria-label={label}
      aria-pressed={isFullscreen}
      title={`${label} (F)`}
      onClick={onClick}
    >
      {isFullscreen ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8 3v3a2 2 0 0 1-2 2H3" />
          <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
          <path d="M3 16h3a2 2 0 0 1 2 2v3" />
          <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 8V5a2 2 0 0 1 2-2h3" />
          <path d="M16 3h3a2 2 0 0 1 2 2v3" />
          <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
          <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
        </svg>
      )}
    </button>
  );
}
