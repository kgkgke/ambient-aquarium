package com.kgkgke.ambientaquarium;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.WallpaperManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;

/**
 * 일반 실행 및 어항 설정용 전체화면 WebView 액티비티.
 * 설정 화면에서 바로 안드로이드 라이브 배경화면 선택기를 열 수 있도록 AndroidAquarium 브리지를 제공한다.
 */
public class MainActivity extends Activity {
    private static final int REQUEST_LOCATION = 1001;

    private WebView webView;
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;
    private boolean activityResumed = false;
    private boolean webViewPaused = false;

    protected String getInitialUrl() {
        return LocalAssetsWebViewClient.BASE_ORIGIN + "/index.html";
    }

    protected boolean isSilentActivity() {
        return false;
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF071923);

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(isSilentActivity());
        ws.setUseWideViewPort(true);
        ws.setLoadWithOverviewMode(true);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidAquarium");
        webView.setWebViewClient(new LocalAssetsWebViewClient(getAssets(), null, isSilentActivity()));
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(
                    String origin,
                    GeolocationPermissions.Callback callback
            ) {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                        == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false);
                    return;
                }
                resolvePendingGeolocation(false);
                pendingGeoOrigin = origin;
                pendingGeoCallback = callback;
                requestPermissions(
                        new String[]{Manifest.permission.ACCESS_COARSE_LOCATION},
                        REQUEST_LOCATION
                );
            }

            @Override
            public void onGeolocationPermissionsHidePrompt() {
                pendingGeoOrigin = null;
                pendingGeoCallback = null;
            }
        });

        setContentView(webView);
        applyImmersiveFullscreen();
        webView.loadUrl(getInitialUrl());
    }

    /** 대기 중인 WebView 위치 요청에 안드로이드 권한 결과를 전달한다. */
    private void resolvePendingGeolocation(boolean granted) {
        GeolocationPermissions.Callback callback = pendingGeoCallback;
        String origin = pendingGeoOrigin;
        pendingGeoCallback = null;
        pendingGeoOrigin = null;
        if (callback != null) {
            callback.invoke(origin, granted, false);
        }
    }

    @Override
    public void onRequestPermissionsResult(
            int requestCode,
            String[] permissions,
            int[] grantResults
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_LOCATION) {
            resolvePendingGeolocation(
                    grantResults.length > 0
                            && grantResults[0] == PackageManager.PERMISSION_GRANTED
            );
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        activityResumed = true;
        applyImmersiveFullscreen();
        if (webView != null) {
            if (webViewPaused) {
                webView.onResume();
                webViewPaused = false;
            }
            webView.evaluateJavascript("window.__AQUARIUM__?.setAppForeground?.(true);", null);
        }
    }

    @Override
    protected void onPause() {
        activityResumed = false;
        if (webView != null) {
            webView.evaluateJavascript("window.__AQUARIUM__?.setAppForeground?.(false);", value -> {
                if (!activityResumed && webView != null && !webViewPaused) {
                    webView.onPause();
                    webViewPaused = true;
                }
            });
        }
        super.onPause();
    }

    @Override
    protected void onStop() {
        activityResumed = false;
        if (webView != null && !webViewPaused) {
            webView.evaluateJavascript("window.__AQUARIUM__?.setAppForeground?.(false);", null);
            webView.onPause();
            webViewPaused = true;
        }
        super.onStop();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveFullscreen();
        }
    }

    @Override
    protected void onDestroy() {
        pendingGeoOrigin = null;
        pendingGeoCallback = null;
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidAquarium");
            webView.loadUrl("about:blank");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    @SuppressWarnings("deprecation")
    private void applyImmersiveFullscreen() {
        Window window = getWindow();
        if (window == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController controller = window.getInsetsController();
            if (controller != null) {
                controller.hide(
                        WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars()
                );
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                );
            }
        } else {
            View decorView = window.getDecorView();
            if (decorView != null) {
                decorView.setSystemUiVisibility(
                        View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                                | View.SYSTEM_UI_FLAG_FULLSCREEN
                );
            }
        }
    }

    private final class AndroidBridge {
        @JavascriptInterface
        public void openLiveWallpaperPicker() {
            runOnUiThread(() -> {
                if (webView != null) {
                    webView.evaluateJavascript("window.__AQUARIUM__?.setAppForeground?.(false);", null);
                }
                try {
                    Intent intent = new Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER);
                    intent.putExtra(
                            WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                            new ComponentName(MainActivity.this, AquariumWallpaperService.class)
                    );
                    startActivity(intent);
                } catch (Exception primaryFailure) {
                    try {
                        Intent fallback = new Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER);
                        startActivity(fallback);
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public void notifySettingsChanged() {
            AquariumWallpaperService.notifySettingsChanged();
        }
    }
}
