import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything goes into one index.html, so the game works offline and is easy
// to wrap as a phone app in Phase 5.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { minify: false },
});
