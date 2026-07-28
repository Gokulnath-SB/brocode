/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          indigo: '#6366f1',
          cyan: '#06b6d4',
          violet: '#8b5cf6',
          emerald: '#10b981',
        },
        surface: {
          base: '#080c14',
          card: 'rgba(255,255,255,0.04)',
          elevated: '#0d1117',
        }
      },
      animation: {
        'spin-slow': 'spin 1.5s linear infinite',
      }
    },
  },
  plugins: [],
}
