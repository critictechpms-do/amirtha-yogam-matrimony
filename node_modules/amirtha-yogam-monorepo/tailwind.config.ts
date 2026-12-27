import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#FBF9F6",
        burgundy: {
          DEFAULT: "#7A1C24",
          dark: "#5B131A",
          light: "#F9ECEE",
        },
        gold: {
          DEFAULT: "#B88A36",
          dark: "#8A631D",
          light: "#FAF4E8",
        },
        charcoal: "#1A1A1D",
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans Tamil", "sans-serif"],
        serif: ["Playfair Display", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
