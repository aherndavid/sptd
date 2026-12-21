/** @type {import('tailwindcss').Config} */
// v1.3.0 (18 Dec 2026): Carbonography-style look. Black background, dark greys, off-white text, orange accents,
// v1.33.0: Barlow, with upright Barlow Condensed for headings and buttons. Only the logo is slanted (Anton is only used to draw
// the logo on posters). The colour names are kept from v1 (slate, neon-blue …) so the classes in index.html
// didn't have to change: only what they mean.
module.exports = {
  content: ['./index.html', './src/**/*.{html,js}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Barlow', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Barlow Condensed', 'Arial Narrow', 'sans-serif'],
      },
      colors: {
        white: '#EFEBE3',            // off-white
        slate: {                     // black and warm dark greys
          50: '#FBFAF7',
          100: '#EFECE6',
          200: '#E2DED6',
          300: '#CFCBC3',
          400: '#A3A09A',
          500: '#76736E',
          600: '#4A4845',
          700: '#2E2D2B',
          800: '#1C1C1B',
          900: '#111111',
          950: '#0A0A0A',
        },
        neon: {
          blue: '#EFEBE3',           // v1.34.0: main accent is off-white (was orange #FF6A13). Only the logo has colour
          green: '#CFCAC0',          // second accent: light grey for points, Live and gradients (was amber #FFB347)
          pink: '#B5B0A7',           // admin: mid grey (was red-orange #FF3B30)
        },
      },
      animation: {
        scan: 'scan 2s linear infinite',
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(400%)' },
        },
      },
    },
  },
  plugins: [],
};
