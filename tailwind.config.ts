import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/ui/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f3f6ff",
          100: "#e1e8ff",
          200: "#c1d0ff",
          300: "#92aeff",
          400: "#5b7dff",
          500: "#3653f5",
          600: "#283fdd",
          700: "#2133b0",
          800: "#1f2f8d",
          900: "#1e2b72"
        }
      }
    }
  },
  plugins: []
};

export default config;

