export default [{
  ignores: ['node_modules/**', 'company-files/**', 'out/**', 'bin/**'],
}, {
  files: ['**/*.js'],
  languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
  rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }], eqeqeq: 'error' },
}];
