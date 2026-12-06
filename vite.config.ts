import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// GitHub Pages 배포 경로를 반영한 Vite 설정
export default defineConfig({
  base: '/ambient-aquarium/',
  plugins: [react()],
});
