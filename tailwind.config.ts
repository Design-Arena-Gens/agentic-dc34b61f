import type { Config } from 'tailwindcss';

export default {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef5ff',
          100: '#d9e9ff',
          200: '#b3d3ff',
          300: '#85b6ff',
          400: '#5b93ff',
          500: '#3a6dff',
          600: '#2a50db',
          700: '#203bb0',
          800: '#1e348b',
          900: '#1c2e72',
        }
      }
    }
  },
  plugins: []
} satisfies Config;
