module.exports = {
  env: { browser: true, node: true, serviceworker: true, es2022: true },
  overrides: [{ files: ['*.mjs'], parser: 'espree', parserOptions: { ecmaVersion: 2022, sourceType: 'module' } }],
};
