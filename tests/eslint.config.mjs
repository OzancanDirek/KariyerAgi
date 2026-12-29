// Beyaz ekrana yol açan hataları yakalar: tanımsız ad, eksik import, yanlış hook kullanımı.
import globals from 'globals';
import react from 'eslint-plugin-react';
import hooks from 'eslint-plugin-react-hooks';
export default [{
  files: ['apps/web/src/**/*.{js,jsx}'],
  linterOptions: { reportUnusedDisableDirectives: 'off' },
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { react, 'react-hooks': hooks },
  rules: { 'no-undef': 'error', 'react/jsx-no-undef': 'error', 'react-hooks/rules-of-hooks': 'error', 'no-const-assign': 'error', 'no-unreachable': 'error', 'no-dupe-keys': 'error', 'no-use-before-define': ['error', { functions: false, classes: false, variables: false }] },
}];
