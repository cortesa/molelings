import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const root = process.cwd();
  if (loadEnv(mode, root).VITE_ENABLE_AMIGA_SPRITES !== '1') return {};

  return {
    plugins: [{
      name: 'private-test-sprites',
      apply: 'build',
      async generateBundle() {
        for (const name of ['amiga.png', 'CREDITS.txt']) {
          try {
            const source = await readFile(join(root, '.private-sprites', name));
            this.emitFile({ type: 'asset', source, fileName: `private-sprites/${name}` });
          } catch (error) {
            if (error.code !== 'ENOENT') throw error;
          }
        }
      },
    }],
  };
});
