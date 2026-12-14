import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        volte: {
          green: "#3B4E32",
          "green-dark": "#2A3824",
          "green-deep": "#263322",
          gold: "#D59A30",
          "gold-light": "#EDC36E",
          brown: "#2B221A",
          cream: "#F3EFE6",
          "cream-dark": "#E5E0D5",
          offwhite: "#FAF8F4",
          sempre: "#FF9F0A",
          "sempre-bright": "#FFD60A",
        },
      },
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "-apple-system", "Arial", "sans-serif"],
      },
      boxShadow: {
        volte: "0 12px 32px rgba(43, 34, 26, 0.08)",
        "volte-lg": "0 24px 60px rgba(43, 34, 26, 0.14)",
      },
    },
  },
  plugins: [],
};

export default config;
