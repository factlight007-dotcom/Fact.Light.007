/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'game-bg': '#0f172a', // dark blue-gray
        'panel-bg': '#1e293b',
        'panel-border': '#334155',
      }
    },
  },
  plugins: [],
}
