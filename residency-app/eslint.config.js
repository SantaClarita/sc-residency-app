// ESLint v9 flat config for Vue 3 + TypeScript + Prettier
import js from '@eslint/js';
import vue from 'eslint-plugin-vue';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import configPrettier from 'eslint-config-prettier';
import prettierPlugin from 'eslint-plugin-prettier';

export default [
  // Ignore build and config files
  { ignores: ['dist', 'node_modules', 'eslint.config.*', '.eslintrc.*', 'vite.config.*'] },

  // Base JS recommended rules
  js.configs.recommended,

  // Vue 3 recommended (flat) rules
  ...vue.configs['flat/recommended'],

  // Use TS parser for TS files
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2021,
        sourceType: 'module',
      },
    },
  },

  // In Vue SFCs, let vue-eslint-parser handle SFC and delegate to TS parser for <script lang="ts">
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tsParser,
        ecmaVersion: 2021,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
    },
  },

  // Project-specific rules and plugins
  {
    plugins: {
      '@typescript-eslint': tseslint,
      prettier: prettierPlugin,
    },
    rules: {
      // Align with previous .eslintrc.cjs
      'vue/multi-word-component-names': 'off',

      // Prettier integration: turn off conflicting rules + enforce formatting
      ...(configPrettier && configPrettier.rules ? configPrettier.rules : {}),
      'prettier/prettier': 'error',
    },
  },
];
