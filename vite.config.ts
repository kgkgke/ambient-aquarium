import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages 배포 경로 및 PWA 오프라인 앱 셸 캐싱 설정 (Android APK 번들 빌드 시 루트 상대 경로 사용)
export default defineConfig(() => {
  const isAndroidBuild = process.env.BUILD_TARGET === 'android';

  return {
    base: isAndroidBuild ? '/' : '/ambient-aquarium/',
    build: isAndroidBuild
      ? {
          outDir: 'dist-android',
          emptyOutDir: true,
        }
      : undefined,
    plugins: isAndroidBuild
      ? [react()]
      : [
          react(),
          VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            includeAssets: [
              'icons/icon-192.png',
              'icons/icon-512.png',
              'icons/icon-maskable-512.png',
            ],
            manifest: {
              name: '고요한 수조 — 힐링 가상 아쿠아리움',
              short_name: '고요한 수조',
              description: '삼성 갤럭시 탭용 힐링 가상 아쿠아리움 PWA',
              lang: 'ko',
              start_url: '/ambient-aquarium/',
              scope: '/ambient-aquarium/',
              display: 'fullscreen',
              display_override: ['fullscreen', 'standalone'],
              orientation: 'any',
              theme_color: '#071923',
              background_color: '#071923',
              icons: [
                {
                  src: 'icons/icon-192.png',
                  sizes: '192x192',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: 'icons/icon-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'any',
                },
                {
                  src: 'icons/icon-maskable-512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'maskable',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,mp3}'],
            },
          }),
        ],
  };
});
