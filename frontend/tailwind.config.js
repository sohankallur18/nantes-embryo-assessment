/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Medical background surfaces
        canvas: "#F7FAFD",
        surface: {
          DEFAULT: "#FFFFFF",
          secondary: "#F0F5FA",
          blue: "#EDF5FD",
          coral: "#FFF1EF",
        },
        // Medical Blue
        medblue: {
          DEFAULT: "#397FC5",
          dark: "#255C91",
          light: "#DCEBFA",
          border: "#D3E3F4",
        },
        // Medical Coral
        coral: {
          DEFAULT: "#F07870",
          dark: "#DB625A",
          light: "#FFF0ED",
          border: "#F6D4CF",
        },
        // Functional / Alert
        status: {
          success: "#20A77A",
          warning: "#E7A84A",
          danger: "#D9535D",
        },
        // Text Palette
        content: {
          primary: "#243348",
          secondary: "#697A90",
          muted: "#94A2B3",
          border: "#E4EBF2",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
      boxShadow: {
        subtle: "0 1px 3px 0 rgba(36, 51, 72, 0.05), 0 1px 2px -1px rgba(36, 51, 72, 0.05)",
        card: "0 4px 6px -1px rgba(36, 51, 72, 0.04), 0 2px 4px -2px rgba(36, 51, 72, 0.04)",
        dropdown: "0 10px 15px -3px rgba(36, 51, 72, 0.08), 0 4px 6px -4px rgba(36, 51, 72, 0.03)",
        coral: "0 4px 14px 0 rgba(240, 120, 112, 0.25)",
        blue: "0 4px 14px 0 rgba(57, 127, 197, 0.20)",
      },
    },
  },
  plugins: [],
}
