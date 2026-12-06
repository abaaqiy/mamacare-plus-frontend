/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        mamacare: {
          dark: '#006B5B',
          light: '#19B394',
          bg: '#F0F8F6',
          gray: '#4B5563',
        }
      },
      keyframes: {
        'slide-in': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        }
      },
      animation: {
        'slide-in': 'slide-in 0.3s ease-out forwards',
      }
    },
  },
  plugins: [],
}
