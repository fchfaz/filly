/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#07080a',
        panel: '#0e1014',
        line: 'rgba(255, 255, 255, 0.09)',
        muted: '#8a93a3',
        accent: '#7df9e2',
      },
      fontFamily: {
        sans: ['"Space Grotesk Variable"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
