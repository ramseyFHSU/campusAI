export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope Variable"', 'Manrope', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        // CampusAI gold. Use `gold` for fills; text on white uses amber-700+ for contrast.
        gold: { DEFAULT: '#ffb300', soft: '#ffc533' },
        ink: '#0a0a0a',
      },
    },
  },
  plugins: [],
};
