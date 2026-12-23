import type { Config } from "tailwindcss";

// The values live in app/globals.css, so every color is set in one place.
const color = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        deep: color("deep"),
        panel: color("panel"),
        foam: color("foam"),
        light: { DEFAULT: color("light"), bright: color("light-bright") },
        ink: color("ink"),
      },
    },
  },
  plugins: [],
};

export default config;
