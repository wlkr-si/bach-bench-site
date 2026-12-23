import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import stylex from '@stylexjs/unplugin';

export default defineConfig({
  output: 'server',
  build: { inlineStylesheets: 'never' },
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  vite: {
    resolve: {
      alias: {
        'react/jsx-runtime': 'preact/jsx-runtime',
        'react-dom/client': 'preact/compat/client',
        react: 'preact/compat',
      },
    },
    plugins: [
      tailwindcss(),
      stylex.vite({
        unstable_moduleResolution: { type: 'commonJS', rootDir: process.cwd() },
        cssInjectionTarget: (name) => name.includes('shared-bars.'),
      }),
    ],
  },
});
