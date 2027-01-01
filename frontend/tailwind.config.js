/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        nt: {
          purple: '#6D28D9',
          'purple-bright': '#7C3AED',
          'purple-dark': '#4C1D95',
          yellow: '#FACC15',
          gold: '#F5B818',
          dark: '#0D0A16',
          'dark-card': '#160F29',
          'admin-sidebar': '#11101D',
          'admin-header': '#161426',
          bg: '#F6F5FA',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(22, 15, 41, 0.06)',
        'card-hover': '0 12px 28px -4px rgba(109, 40, 217, 0.14)',
      },
    },
  },
  plugins: [],
};
