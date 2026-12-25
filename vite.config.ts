import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    target: ['es2022', 'safari17'],
    license: { fileName: 'licenses.md' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'geometry', test: /three\.core\.js$/ },
            { name: 'renderer', test: /three\.module\.js$/, includeDependenciesRecursively: false },
          ],
        },
      },
    },
  },
})
