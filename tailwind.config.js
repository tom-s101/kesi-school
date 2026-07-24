/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#2A2B24",
          soft: "#54564A",
          faint: "#6E705E",
        },
        paper: {
          DEFAULT: "#F7F6F0",
          card: "#FFFFFF",
          sunk: "#EFEDE3",
        },
        moss: {
          50: "#F1F5EA",
          100: "#DEE8CC",
          200: "#BDD19C",
          300: "#9BBB6E",
          400: "#83AB50",
          500: "#6A8E44",
          600: "#547236",
          700: "#3F5A28",
          800: "#2E421D",
          900: "#1F2E13",
        },
        brass: {
          50: "#FBF4E4",
          100: "#F3E1B6",
          200: "#E7C87D",
          300: "#D4A952",
          400: "#C79A3E",
          500: "#B8863B",
          600: "#966D2F",
          700: "#6F5122",
        },
        line: "#E4E1D6",
        rose: {
          500: "#B3403A",
          50: "#FBEDEC",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        sans: ["'Public Sans'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "monospace"],
      },
      borderRadius: {
        xl: "14px",
        "2xl": "20px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(42,43,36,0.06), 0 8px 24px -12px rgba(42,43,36,0.12)",
        lift: "0 4px 10px rgba(42,43,36,0.08), 0 16px 40px -16px rgba(42,43,36,0.18)",
      },
    },
  },
  plugins: [],
};
