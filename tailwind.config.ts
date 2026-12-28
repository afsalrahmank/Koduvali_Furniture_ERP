/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // Keep your default font here
        sans: ['var(--font-dm-sans)'], // Sets the default font
        inter: ['var(--font-inter)'],
      },
    },
  },
  plugins: [],
};