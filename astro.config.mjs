import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';

export default defineConfig({
  site: 'https://antigrl.github.io',
  base: '/native-matrix',
  output: 'static',
  integrations: [preact()],
});
