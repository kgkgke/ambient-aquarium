import type { FoodType } from '../types/aquarium';

interface FeedingBadgeProps {
  foodType: FoodType;
  onExitFeeding: () => void;
}

/**
 * 먹이 주기 모드가 켜져 있을 때만 현재 선택된 먹이 종류를 알려주는 은은한 상태 배지.
 */
export function FeedingBadge({ foodType, onExitFeeding }: FeedingBadgeProps) {
  const label = foodType === 'pellet' ? '알갱이 먹이 모드' : '벽면 태블릿 먹이 모드';

  return (
    <div id="feeding-mode-badge" className="feeding-badge" role="status" aria-live="polite">
      <span className="feeding-badge-dot" aria-hidden="true" />
      <span>{label}</span>
      <button
        id="feeding-badge-exit-button"
        type="button"
        className="feeding-badge-close"
        onClick={onExitFeeding}
      >
        끄기
      </button>
    </div>
  );
}
