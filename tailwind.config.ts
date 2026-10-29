import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
        text: ["var(--font-text)", "system-ui", "sans-serif"],
      },
      colors: {
        bark: {
          DEFAULT: "#3a2a1f",
          light: "#6b5234",
        },
        leaf: {
          DEFAULT: "#7a8a5c",
          dry: "#a89968",
        },
        soil: "#4a3424",
        sepia: {
          light: "#f0e6d2",
          DEFAULT: "#d9c79a",
          dark: "#c9b896",
        },
        ember: "#c75a3a",
        film: { bg: "#0c0a08", surface: "#181512", ink: "#f2ede6", muted: "#aaa39b", gold: "#c9a45a" },
      },
      backgroundImage: {
        "sepia-gradient": "linear-gradient(180deg, #f0e6d2 0%, #c9b896 100%)",
      },
      animation: {
        "fade-in": "fadeIn 0.6s ease-out",
        "slow-pulse": "slowPulse 4s ease-in-out infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slowPulse: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
