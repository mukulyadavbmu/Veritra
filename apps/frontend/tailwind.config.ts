import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17201c",
        line: "#d8ddd7",
        surface: "#f7f8f5",
        brand: "#236456",
        accent: "#b84a3f"
      }
    }
  },
  plugins: []
} satisfies Config;
