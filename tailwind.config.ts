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
        ink: "#070707",
        panel: "#111012",
        violet: {
          300: "#e2a7ff",
          400: "#cf72ff",
          500: "#b73cff",
          600: "#8f22dc",
        },
      },
      boxShadow: {
        glow: "0 0 80px rgba(183, 60, 255, 0.42)",
        "glow-strong": "0 0 110px rgba(207, 114, 255, 0.58)",
      },
      animation: {
        float: "float 3.2s ease-in-out infinite",
        "pulse-soft": "pulseSoft 2s ease-in-out infinite",
        "sound-wave": "soundWave 1.1s ease-in-out infinite",
        "fade-up": "fadeUp 0.6s ease-out both",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.45", transform: "scale(0.95)" },
          "50%": { opacity: "1", transform: "scale(1.05)" },
        },
        soundWave: {
          "0%, 100%": { transform: "scaleY(0.35)", opacity: "0.55" },
          "50%": { transform: "scaleY(1)", opacity: "1" },
        },
        fadeUp: {
          from: { opacity: "0", transform: "translateY(18px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
