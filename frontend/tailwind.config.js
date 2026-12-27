import { COLORS, FONT_MONO, FONT_SANS } from './src/theme.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: COLORS,
      fontFamily: {
        sans: [`"${FONT_SANS}"`, 'system-ui', '"Segoe UI"', 'sans-serif'],
        mono: [`"${FONT_MONO}"`, 'ui-monospace', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
}
