/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep teal/forest - trust, civic, NGO association. Primary brand color.
        forest: {
          50: '#f1f6f4',
          100: '#dceae3',
          200: '#b8d4c7',
          300: '#8fb9a6',
          400: '#5f9682',
          500: '#3d7561',
          600: '#2c5c4b',
          700: '#23493c',
          800: '#1c3a30',
          900: '#152d25',
          950: '#0d1c18',
        },
        // Warm amber - used sparingly for urgency, critical priority, risk flags
        amber: {
          50: '#fdf8ed',
          100: '#faedc9',
          200: '#f4d889',
          300: '#edc04f',
          400: '#e2a52a',
          500: '#c8841d',
          600: '#a36417',
          700: '#7e4c17',
          800: '#673f18',
          900: '#573518',
        },
        // Soft paper background, not stark white
        paper: {
          50: '#fdfcfa',
          100: '#f8f6f1',
          200: '#f0ece3',
        },
        // Muted clay/terracotta for rejected/critical states
        clay: {
          400: '#d97757',
          500: '#bf5f42',
          600: '#a04a31',
        },
      },
      fontFamily: {
        display: ['"Lora"', 'serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(21, 45, 37, 0.06), 0 1px 6px -1px rgba(21, 45, 37, 0.08)',
      },
    },
  },
  plugins: [],
}
