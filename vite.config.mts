import { cp, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  publicDir: command === 'serve' ? 'public' : false,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'legacy-canvas-reader',
      async writeBundle({ dir }) {
        const output = resolve(dir ?? 'dist');
        await cp('public', output, {
          recursive: true,
          filter: (source) => {
            const resolvedSource = resolve(source);
            const relative = resolvedSource.slice(resolve('public').length + 1);
            return resolvedSource !== resolve('public/index.html') &&
              !/\.bak\.[^\\/]+$/i.test(relative) &&
              !/\.(?:log|tmp|mp3|wav)$/i.test(relative);
          },
        });
        const html = await readFile('public/index.html', 'utf8');
        await writeFile(resolve(output, 'legacy-reader.html'), html.replace('href="#/library"', 'href="/#/library"'));
      },
    },
  ],
}));
