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
        neon: {
          green: '#22c55e',
          glow: '#10b981',
          lime: '#84cc16',
          bright: '#00ff66'
        },
        dark: {
          base: '#090a0f',
          surface: '#12141c',
          card: 'rgba(18, 20, 28, 0.82)',
          border: 'rgba(255, 255, 255, 0.08)'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Montserrat', 'sans-serif']
      },
      boxShadow: {
        'neon': '0 0 20px -3px rgba(34, 197, 94, 0.4)',
        'neon-lg': '0 0 35px -5px rgba(34, 197, 94, 0.55)',
        'card-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.45)'
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}

