interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  const el = document.documentElement as FullscreenElement | null;
  if (!el) return false;
  if (typeof el.requestFullscreen === 'function') {
    return doc.fullscreenEnabled !== false;
  }
  if (typeof el.webkitRequestFullscreen === 'function') {
    return doc.webkitFullscreenEnabled !== false;
  }
  return false;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterFullscreen(
  target?: HTMLElement
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = (target ?? document.documentElement) as FullscreenElement | null;
  if (!el) return false;
  try {
    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        await el.requestFullscreen();
      }
      return true;
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function exitFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  try {
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
      return true;
    }
    if (
      doc.webkitFullscreenElement &&
      typeof doc.webkitExitFullscreen === 'function'
    ) {
      await doc.webkitExitFullscreen();
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function toggleFullscreen(
  target?: HTMLElement
): Promise<boolean> {
  if (isFullscreenActive()) {
    return exitFullscreen();
  }
  return enterFullscreen(target);
}

export function subscribeFullscreenChange(
  onChange: (active: boolean) => void
): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }
  const handler = () => {
    onChange(isFullscreenActive());
  };
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
