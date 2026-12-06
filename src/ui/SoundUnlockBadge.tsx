interface SoundUnlockBadgeProps {
  onEnableSound: () => void;
}

/**
 * 첫 실행 시 자동재생 정책 안내를 위해 화면 좌상단 안전 영역에 띄우는 비차단 배지.
 */
export function SoundUnlockBadge({ onEnableSound }: SoundUnlockBadgeProps) {
  return (
    <button
      id="sound-unlock-badge"
      type="button"
      className="sound-unlock-badge"
      onClick={onEnableSound}
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      </svg>
      <span>화면을 탭해 물소리 켜기</span>
    </button>
  );
}
