import { Component, StrictMode } from 'react';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

interface ErrorBoundaryState {
  errorMessage: string | null;
}

/** 예상치 못한 렌더링 오류 발생 시 빈 화면 대신 한국어 안내를 표시한다. */
class AquariumErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { errorMessage: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { errorMessage: error.message || '알 수 없는 오류가 발생했습니다.' };
  }

  public render() {
    if (this.state.errorMessage) {
      return (
        <div
          id="aquarium-error-fallback"
          style={{
            padding: '24px',
            color: '#e8f3f4',
            fontFamily: 'sans-serif',
          }}
        >
          수조를 불러오는 중 문제가 발생했습니다: {this.state.errorMessage}
        </div>
      );
    }
    return this.props.children;
  }
}

// 고요한 수조 가상 아쿠아리움 앱 마운트
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AquariumErrorBoundary>
      <App />
    </AquariumErrorBoundary>
  </StrictMode>
);
