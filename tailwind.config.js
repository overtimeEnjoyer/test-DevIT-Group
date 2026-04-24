module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}", "./src/**/*.css"],
  theme: {
    extend: {
      keyframes: {
        "sidebar-fade-in": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "sidebar-fade-in": "sidebar-fade-in 0.35s ease-out forwards"
      }
    }
  },
  plugins: []
};
