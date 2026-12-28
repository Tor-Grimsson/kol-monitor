import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', '_local', '_tmp', 'api/.wrangler']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
      /* ARCHITECTURE §4: signals travel as refs on the hot path, and a face is handed the ref
         it draws from. Reading and handing on a ref while rendering is the module pattern. */
      'react-hooks/refs': 'off',
      /* These four prepare code for the React Compiler, which this app does not run. They flag the
         same pattern as above: a ref-like value written during render or in an effect. */
      'react-hooks/immutability': 'off',
      'react-hooks/globals': 'off',
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      /* A provider and its hook are exported from one file here (src/hooks/*.jsx). */
      'react-refresh/only-export-components': 'off',
    },
  },
  {
    /* node, not the browser: the check and capture scripts */
    files: ['scripts/**/*.{js,mjs}', '**/*.check.mjs', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
])
