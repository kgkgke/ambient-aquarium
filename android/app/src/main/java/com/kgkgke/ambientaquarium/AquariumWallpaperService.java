package com.kgkgke.ambientaquarium;

import android.annotation.SuppressLint;
import android.app.Presentation;
import android.content.Context;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.service.wallpaper.WallpaperService;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.MotionEvent;
import android.view.Surface;
import android.view.SurfaceHolder;
import android.view.ViewConfiguration;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;

import java.util.Locale;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * Chromium 공식 권장 VirtualDisplay + Presentation + 하드웨어 가속 WebView 아키텍처 기반
 * 안드로이드 라이브 배경화면 서비스.
 * 화면이 가려질 때 렌더링을 자동 일시정지해 배터리를 절약하고, 홈화면 빈 공간 짧은 탭만 유리 두드리기로 전달한다.
 */
public class AquariumWallpaperService extends WallpaperService {
    private static final CopyOnWriteArraySet<AquariumWallpaperEngine> ENGINES =
            new CopyOnWriteArraySet<>();

    public static void notifySettingsChanged() {
        for (AquariumWallpaperEngine engine : ENGINES) {
            engine.postReloadSettings();
        }
    }

    @Override
    public Engine onCreateEngine() {
        return new AquariumWallpaperEngine();
    }

    private static final class WallpaperPresentation extends Presentation {
        private final WebView contentView;

        WallpaperPresentation(Context outerContext, Display display, WebView contentView) {
            super(outerContext, display, android.R.style.Theme_NoTitleBar_Fullscreen);
            this.contentView = contentView;
        }

        @Override
        protected void onCreate(Bundle savedInstanceState) {
            super.onCreate(savedInstanceState);
            requestWindowFeature(Window.FEATURE_NO_TITLE);
            Window window = getWindow();
            if (window != null) {
                window.addFlags(
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                                | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                );
            }
            FrameLayout root = new FrameLayout(getContext());
            root.setBackgroundColor(0xFF071923);
            root.addView(
                    contentView,
                    new FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT
                    )
            );
            setContentView(root);
        }
    }

    private final class AquariumWallpaperEngine extends Engine {
        private final Handler mainHandler = new Handler(Looper.getMainLooper());
        private int touchSlop;
        private float touchDownX;
        private float touchDownY;
        private long touchDownTime;
        private boolean touchMoved;

        private float currentDensity = 1.0f;
        private boolean isVisible = false;
        private boolean pageReady = false;
        private long lastHiddenAtMs = 0L;

        private VirtualDisplay virtualDisplay;
        private WallpaperPresentation presentation;
        private WebView webView;

        @Override
        public void onCreate(SurfaceHolder surfaceHolder) {
            super.onCreate(surfaceHolder);
            setTouchEventsEnabled(true);
            touchSlop = ViewConfiguration.get(AquariumWallpaperService.this).getScaledTouchSlop();
            ENGINES.add(this);
        }

        @Override
        public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            super.onSurfaceChanged(holder, format, width, height);
            if (width <= 0 || height <= 0) return;

            DisplayMetrics dm = getResources().getDisplayMetrics();
            int densityDpi = Math.max(120, dm.densityDpi);
            currentDensity = Math.max(0.5f, dm.density);
            Surface surface = holder.getSurface();
            if (surface == null || !surface.isValid()) return;

            if (virtualDisplay == null) {
                initVirtualWebView(surface, width, height, densityDpi);
            } else {
                try {
                    virtualDisplay.setSurface(surface);
                    virtualDisplay.resize(width, height, densityDpi);
                } catch (Exception ignored) {
                }
                if (webView != null) {
                    webView.requestLayout();
                }
            }
        }

        @SuppressLint("SetJavaScriptEnabled")
        private void initVirtualWebView(Surface surface, int width, int height, int densityDpi) {
            DisplayManager dm = (DisplayManager) getSystemService(DISPLAY_SERVICE);
            if (dm == null) return;

            int flags = DisplayManager.VIRTUAL_DISPLAY_FLAG_OWN_CONTENT_ONLY
                    | DisplayManager.VIRTUAL_DISPLAY_FLAG_PRESENTATION;
            virtualDisplay = dm.createVirtualDisplay(
                    "AquariumWallpaperDisplay",
                    width,
                    height,
                    densityDpi,
                    surface,
                    flags
            );
            if (virtualDisplay == null || virtualDisplay.getDisplay() == null) {
                return;
            }

            Context displayContext = AquariumWallpaperService.this.createDisplayContext(
                    virtualDisplay.getDisplay()
            );
            WebView wv = new WebView(displayContext);
            wv.setBackgroundColor(0xFF071923);

            WebSettings ws = wv.getSettings();
            ws.setJavaScriptEnabled(true);
            ws.setDomStorageEnabled(true);
            ws.setDatabaseEnabled(true);
            ws.setMediaPlaybackRequiresUserGesture(false);
            ws.setUseWideViewPort(true);
            ws.setLoadWithOverviewMode(true);
            ws.setAllowFileAccess(false);
            ws.setAllowContentAccess(false);

            wv.setWebViewClient(new LocalAssetsWebViewClient(getAssets(), () -> {
                pageReady = true;
                syncVisibilityState();
                reloadSettingsIfReady();
            }));

            this.webView = wv;
            this.presentation = new WallpaperPresentation(
                    AquariumWallpaperService.this,
                    virtualDisplay.getDisplay(),
                    wv
            );
            this.presentation.show();
            wv.loadUrl(LocalAssetsWebViewClient.BASE_ORIGIN + "/index.html?wallpaper=1");
        }

        @Override
        public void onVisibilityChanged(boolean visible) {
            super.onVisibilityChanged(visible);
            this.isVisible = visible;
            syncVisibilityState();
        }

        private void syncVisibilityState() {
            if (webView == null) return;
            if (isVisible) {
                boolean wasLongHidden = lastHiddenAtMs > 0L
                        && (System.currentTimeMillis() - lastHiddenAtMs) >= 3000L;
                lastHiddenAtMs = 0L;
                webView.onResume();
                if (pageReady) {
                    String js = "window.__AQUARIUM__?.reloadSettingsFromStorage?.();"
                            + "window.__AQUARIUM__?.setWallpaperPaused?.(false);";
                    if (wasLongHidden) {
                        js += "window.__AQUARIUM__?.onWallpaperWake?.();";
                    }
                    webView.evaluateJavascript(js, null);
                }
            } else {
                if (lastHiddenAtMs == 0L) {
                    lastHiddenAtMs = System.currentTimeMillis();
                }
                if (pageReady) {
                    webView.evaluateJavascript(
                            "window.__AQUARIUM__?.setWallpaperPaused?.(true);",
                            null
                    );
                }
                webView.onPause();
            }
        }

        void postReloadSettings() {
            mainHandler.removeCallbacks(reloadRunnable);
            mainHandler.postDelayed(reloadRunnable, 80L);
        }

        private final Runnable reloadRunnable = this::reloadSettingsIfReady;

        private void reloadSettingsIfReady() {
            if (webView != null && pageReady) {
                webView.evaluateJavascript(
                        "window.__AQUARIUM__?.reloadSettingsFromStorage?.();",
                        null
                );
            }
        }

        @Override
        public void onTouchEvent(MotionEvent event) {
            super.onTouchEvent(event);
            if (event == null || webView == null || !pageReady || !isVisible) return;

            switch (event.getActionMasked()) {
                case MotionEvent.ACTION_DOWN:
                    touchDownX = event.getX();
                    touchDownY = event.getY();
                    touchDownTime = SystemClock.uptimeMillis();
                    touchMoved = false;
                    break;
                case MotionEvent.ACTION_MOVE:
                    if (Math.hypot(event.getX() - touchDownX, event.getY() - touchDownY) > touchSlop) {
                        touchMoved = true;
                    }
                    break;
                case MotionEvent.ACTION_UP:
                    long elapsed = SystemClock.uptimeMillis() - touchDownTime;
                    if (!touchMoved && elapsed < 300L) {
                        float cssX = event.getX() / currentDensity;
                        float cssY = event.getY() / currentDensity;
                        String js = String.format(
                                Locale.US,
                                "window.__AQUARIUM__?.tapGlass?.(%.2f, %.2f);",
                                cssX,
                                cssY
                        );
                        webView.evaluateJavascript(js, null);
                    }
                    break;
                default:
                    break;
            }
        }

        @Override
        public void onSurfaceDestroyed(SurfaceHolder holder) {
            super.onSurfaceDestroyed(holder);
            cleanupResources();
        }

        @Override
        public void onDestroy() {
            ENGINES.remove(this);
            mainHandler.removeCallbacksAndMessages(null);
            cleanupResources();
            super.onDestroy();
        }

        private void cleanupResources() {
            pageReady = false;
            if (webView != null) {
                try {
                    webView.loadUrl("about:blank");
                    webView.destroy();
                } catch (Exception ignored) {
                }
                webView = null;
            }
            if (presentation != null) {
                try {
                    presentation.dismiss();
                } catch (Exception ignored) {
                }
                presentation = null;
            }
            if (virtualDisplay != null) {
                try {
                    virtualDisplay.release();
                } catch (Exception ignored) {
                }
                virtualDisplay = null;
            }
        }
    }
}
