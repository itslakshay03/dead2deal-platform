import reactHooks from 'eslint-plugin-react-hooks';

/**
 * The one rule that matters here: hooks must be called in the same order on every render.
 *
 * A `useState` added below an early return crashed the offer detail page for every user
 * (React error #310) and no build step noticed, because a build does not run the component.
 * rules-of-hooks is an error so a build stops on it; exhaustive-deps is a warning, because it is
 * advice about closures rather than a broken page.
 */
export default [
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];
