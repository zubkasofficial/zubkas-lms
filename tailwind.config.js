/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf3f3',
          100: '#fbe3e3',
          200: '#f6caca',
          300: '#eda4a4',
          400: '#e07070',
          500: '#d04545',
          600: '#9f0f0f',
          700: '#890d0d',
          800: '#6f0e0e',
          900: '#5c1212',
          950: '#320606',
        },
      },
      fontFamily: {
        sans: ['Noto Serif Ethiopic', 'serif'],
      },
    },
  },
  plugins: [],
};
