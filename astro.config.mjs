import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { projectMvpData } from './src/lib/mvpData.mjs';

const source = fileURLToPath(new URL('./src/data/plants.json', import.meta.url));
const id = 'virtual:native-matrix-plants';
const resolvedId = '\0' + id;
const mvpData = {
  name: 'native-matrix-mvp-data',
  resolveId(name) { if (name === id) return resolvedId; },
  load(name) {
    if (name !== resolvedId) return;
    this.addWatchFile(source);
    return 'export default ' + JSON.stringify(projectMvpData(JSON.parse(readFileSync(source, 'utf8'))));
  },
  handleHotUpdate({ file, server }) {
    if (file !== source) return;
    const module = server.moduleGraph.getModuleById(resolvedId);
    if (module) server.moduleGraph.invalidateModule(module);
    server.ws.send({ type: 'full-reload' });
    return [];
  },
};

export default defineConfig({
  site: 'https://antigrl.github.io',
  base: '/native-matrix',
  output: 'static',
  integrations: [preact()],
  vite: { plugins: [mvpData] },
});
