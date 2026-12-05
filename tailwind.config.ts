import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F6F1E9",
        sand: "#E9DDCB",
        sage: "#8FA27E",
        forest: "#1F3A2A",
        ink: "#1A1A1A",
      },
      fontFamily: { sans: ["var(--font-inter)"], serif: ["var(--font-cormorant)"] },
    },
  },
  plugins: [],
};

export default config;
