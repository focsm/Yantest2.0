/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 50: '#EEF3FF', 100: '#DCE6FF', 200: '#B9CCFF', 600: '#1E3A8A', 700: '#172E6E', 800: '#0F2152', 900: '#0B1F4B', 950: '#050B1F' },
        brand: { 400: '#38BDF8', 500: '#1D9BF0', 600: '#1D6FE8', 700: '#1A56C9' }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace']
      },
      boxShadow: { card: '0 1px 2px rgba(11,31,75,.06), 0 8px 24px -12px rgba(11,31,75,.18)' },
      keyframes: { fadeUp: { '0%': { opacity: 0, transform: 'translateY(6px)' }, '100%': { opacity: 1, transform: 'none' } } },
      animation: { 'fade-up': 'fadeUp .35s ease-out both' }
    }
  },
  plugins: []
};
