import reactHooks from 'eslint-plugin-react-hooks';

/**
 * The one rule that matters here: hooks must be called in the same order on every render.
 *
 * A `useState` added below an early return crashed the offer detail page for every user
 * (React error #310) and no build step noticed, because a build does not run the component.
 * Both rules are warnings for now, so a violation is printed on every build without stopping a
 * deploy; they are tightened to errors once the existing ones are fixed.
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
      'react-hooks/rules-of-hooks': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
];
