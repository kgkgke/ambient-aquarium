package com.kgkgke.ambientaquarium;

import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * APK 내부 assets/www/ 디렉터리를 https://appassets.androidplatform.net/ 가상 호스트로 제공하는 WebViewClient.
 * 외부 API(일기예보 Open-Meteo 등) 요청은 가로채지 않고 정상 통과시킨다.
 */
public class LocalAssetsWebViewClient extends WebViewClient {
    public static final String APP_HOST = "appassets.androidplatform.net";
    public static final String BASE_ORIGIN = "https://" + APP_HOST;

    private final AssetManager assetManager;
    private final Runnable onPageFinishedCallback;
    private final boolean blockAudio;

    public LocalAssetsWebViewClient(AssetManager assetManager, Runnable onPageFinishedCallback) {
        this(assetManager, onPageFinishedCallback, false);
    }

    public LocalAssetsWebViewClient(
            AssetManager assetManager,
            Runnable onPageFinishedCallback,
            boolean blockAudio
    ) {
        this.assetManager = assetManager;
        this.onPageFinishedCallback = onPageFinishedCallback;
        this.blockAudio = blockAudio;
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (uri == null || !APP_HOST.equalsIgnoreCase(uri.getHost())) {
            return null;
        }

        String rawPath = uri.getPath();
        if (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath)) {
            rawPath = "index.html";
        }
        String cleanPath = rawPath.startsWith("/") ? rawPath.substring(1) : rawPath;
        if (cleanPath.isEmpty()) {
            cleanPath = "index.html";
        }
        if (cleanPath.contains("..")) {
            return null;
        }

        if (blockAudio && (cleanPath.startsWith("audio/") || cleanPath.toLowerCase(Locale.US).endsWith(".mp3"))) {
            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-store");
            return new WebResourceResponse(
                    "audio/mpeg",
                    null,
                    403,
                    "Forbidden",
                    headers,
                    new ByteArrayInputStream(new byte[0])
            );
        }

        String assetPath = "www/" + cleanPath;
        try {
            InputStream stream = assetManager.open(assetPath);
            String mimeType = guessMimeType(cleanPath);
            String encoding = isTextMime(mimeType) ? "utf-8" : null;

            Map<String, String> headers = new HashMap<>();
            headers.put("Access-Control-Allow-Origin", "*");
            headers.put("Cache-Control", "no-cache");

            return new WebResourceResponse(mimeType, encoding, 200, "OK", headers, stream);
        } catch (IOException ignored) {
            return null;
        }
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        Uri uri = request.getUrl();
        if (uri == null) return false;
        if (APP_HOST.equalsIgnoreCase(uri.getHost())) {
            return false;
        }
        String scheme = uri.getScheme();
        if ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                view.getContext().startActivity(intent);
            } catch (Exception ignored) {
            }
            return true;
        }
        return false;
    }

    @Override
    public void onPageFinished(WebView view, String url) {
        super.onPageFinished(view, url);
        if (onPageFinishedCallback != null) {
            onPageFinishedCallback.run();
        }
    }

    private static String guessMimeType(String path) {
        String lower = path.toLowerCase(Locale.US);
        if (lower.endsWith(".html") || lower.endsWith(".htm")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    private static boolean isTextMime(String mimeType) {
        return mimeType.startsWith("text/")
                || "application/javascript".equals(mimeType)
                || "application/json".equals(mimeType)
                || "application/manifest+json".equals(mimeType)
                || "image/svg+xml".equals(mimeType);
    }
}
