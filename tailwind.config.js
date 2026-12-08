/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#4778F5',
          50: '#EAF0FF',
          100: '#D6E2FF',
          200: '#ADC6FF',
          300: '#85AAFF',
          400: '#5C8EFF',
          500: '#4778F5',
          600: '#315ED1',
          700: '#2347A8',
          800: '#17317A',
          900: '#0E1F4F',
          light: '#EAF0FF',
          dark: '#315ED1',
        },
        grow: {
          50: '#EAF0FF',
          100: '#D6E2FF',
          200: '#ADC6FF',
          300: '#85AAFF',
          400: '#5C8EFF',
          500: '#4778F5',
          600: '#315ED1',
          700: '#2347A8',
          800: '#17317A',
          900: '#0E1F4F',
          dark: '#0B1736',
        },
        neutral: {
          bg: '#FFFFFF',
          secondary: '#F7F8FA',
          surface: '#FFFFFF',
          text: '#17191F',
          muted: '#777E8B',
          border: '#E9EBF0',
        },
        semantic: {
          success: '#28A879',
          warning: '#EBAA45',
          error: '#E45D65',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          muted: '#F7F8FA',
          subtle: '#E9EBF0',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"SF Pro Text"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        'soft-sm': '0 2px 8px -2px rgba(23, 25, 31, 0.04), 0 1px 3px -1px rgba(23, 25, 31, 0.02)',
        'soft-md': '0 6px 18px -4px rgba(23, 25, 31, 0.06), 0 2px 6px -2px rgba(23, 25, 31, 0.03)',
        'soft-lg': '0 12px 28px -6px rgba(23, 25, 31, 0.08), 0 4px 10px -2px rgba(23, 25, 31, 0.04)',
        'glow-blue': '0 6px 20px -4px rgba(71, 120, 245, 0.38)',
        'glow-green': '0 6px 20px -4px rgba(40, 168, 121, 0.32)',
      },
      borderRadius: {
        'card': '18px',
        '2.5xl': '1.25rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
}
