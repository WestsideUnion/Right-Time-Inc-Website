/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './shop/**/*.html',
    './customization/**/*.html',
    './exchange-policy/**/*.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Helvetica Neue', 'sans-serif']
      },
      colors: {
        alabaster: '#F5F4F0',
        obsidian: '#05080D',
        ink: '#121316',
        lume: '#39FF5A'
      }
    }
  },
  plugins: []
};
