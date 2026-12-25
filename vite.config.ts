import { readFileSync } from 'node:fs';
import { configDefaults, defineConfig } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(version) },
  server: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 2000 },
  // Other sessions keep whole copies of the project in here.
  test: { exclude: [...configDefaults.exclude, '.claude/**'] },
});
