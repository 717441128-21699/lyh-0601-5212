/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: "#E6F0FF",
          100: "#B8D4FF",
          200: "#8AB8FF",
          300: "#5C9CFF",
          400: "#2E80FF",
          500: "#1E6FFF",
          600: "#1558CC",
          700: "#0D4199",
          800: "#062A66",
          900: "#031A3D",
        },
        dark: {
          50: "#E4E8EF",
          100: "#BFC8D6",
          200: "#95A3BC",
          300: "#6B7FA2",
          400: "#475C82",
          500: "#2A3F66",
          600: "#1A2B4C",
          700: "#0F1E38",
          800: "#0A1628",
          900: "#060E1A",
          950: "#030810",
        },
        warning: {
          400: "#FF9A3D",
          500: "#FF7A00",
          600: "#CC6200",
        },
        danger: {
          400: "#F06262",
          500: "#E53935",
          600: "#C62828",
        },
        success: {
          400: "#33D69F",
          500: "#00C48C",
          600: "#00A074",
        },
        accent: {
          cyan: "#00B8D9",
          purple: "#7B61FF",
          gold: "#FFAB00",
        },
      },
      fontFamily: {
        sans: [
          "Noto Sans SC",
          "Source Han Sans CN",
          "PingFang SC",
          "Microsoft YaHei",
          "system-ui",
          "sans-serif",
        ],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 0 16px rgba(30, 111, 255, 0.35)",
        "glow-sm": "0 0 8px rgba(30, 111, 255, 0.25)",
        card: "0 4px 24px rgba(0, 0, 0, 0.35)",
      },
      backdropBlur: {
        xs: "2px",
      },
      animation: {
        "fade-in-up": "fadeInUp 0.6s ease-out forwards",
        "pulse-ring": "pulseRing 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "slide-in-right": "slideInRight 0.4s ease-out forwards",
        shimmer: "shimmer 2s linear infinite",
      },
      keyframes: {
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseRing: {
          "0%": { boxShadow: "0 0 0 0 rgba(229, 57, 53, 0.6)" },
          "70%": { boxShadow: "0 0 0 12px rgba(229, 57, 53, 0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(229, 57, 53, 0)" },
        },
        slideInRight: {
          "0%": { transform: "translateX(100%)", opacity: "0" },
          "100%": { transform: "translateX(0)", opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
      },
    },
  },
  plugins: [],
};
