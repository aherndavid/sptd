/** @type {import('tailwindcss').Config} */
// v1.3.0 (18 Dec 2026): Carbonography-style look. Black background, dark greys, off-white text, orange accents,
// Anton for headings and buttons. The colour names are kept from v1 (slate, neon-blue …) so the classes in index.html
// didn't have to change: only what they mean.
module.exports = {
  content: ['./index.html', './src/**/*.{html,js}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Anton', 'Impact', 'Arial Narrow', 'sans-serif'],
      },
      colors: {
        white: '#F7F5F0',            // off-white (Carbonography's --white)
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
          blue: '#FF6A13',           // main accent: orange
          green: '#FFB347',          // second accent: amber (points, Live, gradients)
          pink: '#FF3B30',           // admin: red-orange
        },
      },
      animation: {
        scan: 'scan 2s linear infinite',
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        marquee: 'marquee 14s linear infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(400%)' },
        },
        marquee: {                   // the login logo: slide left by one half, then start again
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
