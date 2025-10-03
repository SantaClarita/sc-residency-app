module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true
  },
  parser: 'vue-eslint-parser',
  parserOptions: {
    parser: '@typescript-eslint/parser',
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  extends: [
    'eslint:recommended',
    'plugin:vue/vue3-recommended',
    '@vue/eslint-config-typescript',
    '@vue/eslint-config-prettier' // disables ESLint rules that conflict with Prettier
  ],
  rules: {
    // Formatting handled by Prettier
    'vue/html-quotes': ['error', 'double'],
    'vue/no-parsing-error': 'off'
  }
}
