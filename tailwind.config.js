/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#F7F3EA',
          50: '#FCFAF6',
          100: '#F7F3EA',
          200: '#EFE8DA',
          300: '#E4DACA',
        },
        forest: {
          DEFAULT: '#1D4634',
          50: '#F0F5F1',
          100: '#DCE8DF',
          200: '#BBD1C1',
          300: '#91B09D',
          400: '#65896F',
          500: '#456C52',
          600: '#305641',
          700: '#244635',
          800: '#1D382C',
          900: '#172D24',
          950: '#0E1C16',
        },
        clay: {
          DEFAULT: '#BC6745',
          light: '#D98E6B',
          dark: '#9B4F33',
        },
        moss: '#647A65',
        sage: '#AABAA0',
        sand: '#EAE1D0',
        sun: '#DFB35F',
        ink: '#18221B',
        night: {
          DEFAULT: '#0C1511',
          card: '#111D16',
          raised: '#18261D',
          border: '#28382D',
        },
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Georgia', 'serif'],
        sans: ['"Manrope Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(24,34,27,0.04), 0 8px 30px rgba(24,34,27,0.06)',
        card: '0 2px 4px rgba(24,34,27,0.03), 0 18px 40px -12px rgba(24,34,27,0.14)',
        lift: '0 24px 60px -20px rgba(23,45,36,0.35)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.4s ease both',
        shimmer: 'shimmer 1.8s infinite',
        float: 'float 5s ease-in-out infinite',
        'sheet-up': 'sheet-up 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        'scale-in': 'scale-in 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
