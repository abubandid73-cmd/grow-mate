/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['class', '.dark-mode'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          2: 'var(--surface-2)',
          3: 'var(--surface-3)',
        },
        line: {
          DEFAULT: 'var(--line)',
          strong: 'var(--line-strong)',
        },
        ink: 'var(--ink)',
        muted: 'var(--muted)',
        dim: 'var(--dim)',
        accent: {
          DEFAULT: 'var(--accent)',
          strong: 'var(--accent-strong)',
          soft: 'var(--accent-soft)',
          ink: 'var(--accent-ink)',
        },
        invert: {
          DEFAULT: 'var(--invert)',
          ink: 'var(--invert-ink)',
        },
        hero: {
          ink: 'var(--hero-ink)',
          muted: 'var(--hero-muted)',
        },
        blue: { DEFAULT: 'var(--blue)', soft: 'var(--blue-soft)' },
        amber: { DEFAULT: 'var(--amber)', soft: 'var(--amber-soft)' },
        coral: { DEFAULT: 'var(--coral)', soft: 'var(--coral-soft)' },
      },
      // Text gets its own green (--accent-text) so it stays readable in the light theme;
      // fills, borders and rings keep --accent.
      textColor: {
        accent: {
          DEFAULT: 'var(--accent-text)',
          strong: 'var(--accent-strong)',
          soft: 'var(--accent-soft)',
          ink: 'var(--accent-ink)',
        },
      },
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
