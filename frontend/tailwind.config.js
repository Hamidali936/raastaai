/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Surfaces & ink (flat, light-only civic tool)
        canvas: "#f6f7f9",
        surface: "#ffffff",
        "surface-muted": "#f8fafc",
        ink: "#0f172a",
        "ink-soft": "#334155",
        muted: "#64748b",
        line: "#e6e9ef",
        "line-strong": "#d3d9e2",
        // Brand accent (single accent, teal)
        brand: {
          50: "#f0fdfa",
          100: "#ccfbf1",
          200: "#99f6e4",
          500: "#14b8a6",
          600: "#0d9488",
          700: "#0f766e",
          800: "#115e59",
          900: "#134e4a",
        },
        // Kept for existing references
        navy: { 900: "#0b1f3a", 800: "#12305a", 700: "#1b4175" },
        teal: { 50: "#f0fdfa", 100: "#ccfbf1", 500: "#14b8a6", 600: "#0d9488", 700: "#0f766e" },
        // Semantic status
        warn: "#ea580c",
        critical: "#dc2626",
        resolved: "#15803d",
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.25rem",
      },
      boxShadow: {
        popover: "0 10px 15px -3px rgb(15 23 42 / 0.08), 0 4px 6px -4px rgb(15 23 42 / 0.08)",
        drawer: "0 20px 25px -5px rgb(15 23 42 / 0.15), 0 8px 10px -6px rgb(15 23 42 / 0.1)",
      },
    },
  },
  plugins: [],
};
