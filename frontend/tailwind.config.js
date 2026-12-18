/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // Same palette as the home page: paper, ink and a small red accent.
      // Green and red also mark correct / incorrect.
      colors: {
        canvas: '#f7f6f2',
        surface: '#fffefb',
        wash: '#eeede8',
        line: '#e3e1da',
        ink: '#171614',
        muted: '#5e5c57',
        brand: { DEFAULT: '#171614', dark: '#000000', soft: '#eeede8' },
        accent: '#c8242f',
        ok: { DEFAULT: '#1d6b4a', soft: '#e6f1ea' },
        bad: { DEFAULT: '#a81f29', soft: '#f9e9e9' },
      },
      fontFamily: { sans: ['Manrope', '"Anek Malayalam"', 'Segoe UI', 'sans-serif'] },
      boxShadow: { soft: '0 1px 2px rgba(23,22,20,0.04), 0 12px 32px rgba(23,22,20,0.05)' },
    },
  },
  plugins: [],
};
