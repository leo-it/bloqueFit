import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0c1117",
        surface: "#151c25",
        raised: "#1d2632",
        line: "#2c3848",
        text: "#f3f6fa",
        muted: "#b7c2d0",
        accent: "#3ecf8e",
        accentText: "#062016",
        warn: "#f5c451",
        danger: "#ff7a7a",
        info: "#7eb6ff",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      minHeight: {
        touch: "44px",
      },
      minWidth: {
        touch: "44px",
      },
    },
  },
  plugins: [],
};

export default config;
