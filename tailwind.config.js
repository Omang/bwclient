/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        botswana: {
          blue: '#0033A0',
          light: '#00A2E8'
        }
      }
    },
  },
  plugins: [],
}
