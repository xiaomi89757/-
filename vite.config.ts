import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 纯静态站：构建产物直接放到 dist，由 Cloudflare Pages 托管。
// 注意：public/usghgdfdra/ 下的 tvbox.json 与 live.txt 必须原样进入 dist，
// 不能被 SPA fallback 或任何构建步骤改写。
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
