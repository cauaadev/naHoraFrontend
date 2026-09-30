/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#111111",
          soft: "#525252",
          muted: "#6B6B6B",
        },
        surface: {
          DEFAULT: "#F7F7F6",
          card: "#FFFFFF",
          sunken: "#F1F1EF",
        },
        line: {
          DEFAULT: "#E7E7E4",
          strong: "#D6D6D2",
        },
        brand: {
          50: "#EEF5F1",
          100: "#D7E9DF",
          200: "#B0D3C0",
          300: "#80B79B",
          400: "#4F9676",
          500: "#2E7A5A",
          600: "#236247",
          700: "#1C4F3A",
          800: "#163E2E",
          900: "#0F2A1F",
        },
      },
      fontFamily: {
        sans: ["\"Inter\"", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["11px", "16px"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
        xl: "10px",
        "2xl": "12px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(17, 17, 17, 0.05)",
        popover: "0 1px 2px rgba(17, 17, 17, 0.04), 0 8px 24px -6px rgba(17, 17, 17, 0.14)",
        frame: "0 1px 1px rgba(17, 17, 17, 0.03), 0 24px 48px -16px rgba(17, 17, 17, 0.16)",
      },
    },
  },
  plugins: [],
};
