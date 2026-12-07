package com.kgkgke.ambientaquarium;

/**
 * 갤럭시 라이브 배경화면 미리보기 화면의 '설정' 버튼에서 열리며,
 * 수조 설정 패널을 자동으로 열어주는 액티비티.
 */
public class WallpaperSettingsActivity extends MainActivity {
    @Override
    protected String getInitialUrl() {
        return LocalAssetsWebViewClient.BASE_ORIGIN + "/index.html?openSettings=1&silent=1";
    }

    @Override
    protected boolean isSilentActivity() {
        return true;
    }
}
