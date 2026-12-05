/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: { 900: "#0b1f3a", 800: "#12305a", 700: "#1b4175" },
        teal: { 500: "#14b8a6", 600: "#0d9488" },
        warn: "#f97316",
        critical: "#dc2626",
        resolved: "#16a34a",
      },
    },
  },
  plugins: [],
};
