import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const page = (name) => fileURLToPath(new URL(`./${name}.html`, import.meta.url))

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        home: page('index'),
        roadmap: page('roadmap'),
        guide: page('guide'),
        library: page('library'),
      },
    },
  },
  server: { port: 5178 },
})
