import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

export default defineConfig({
  // All app code, including index.html, lives in src/.
  root: "src",
  publicDir: "../public",
  // Relative asset paths so the build works both locally and under
  // https://<user>.github.io/Algorithm-Visualizer/ on GitHub Pages.
  base: "./",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  plugins: [react()],
  // Tailwind + PostCSS configured inline instead of separate config files.
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          content: ["./src/**/*.{html,js,jsx}"],
          theme: {
            extend: {
              // Palette taken from algorithm textbooks: ink on white graph paper,
              // CLRS vertex colours (white / gray / black), a highlighter for the
              // current step and a red pen for the final answer. The values, light and
              // dark, are the CSS variables at the top of src/index.css.
              colors: {
                paper: "rgb(var(--paper) / <alpha-value>)",
                ink: "rgb(var(--ink) / <alpha-value>)",
                graphite: "rgb(var(--graphite) / <alpha-value>)",
                muted: "rgb(var(--muted) / <alpha-value>)",
                rule: "rgb(var(--rule) / <alpha-value>)",
                sheet: "rgb(var(--sheet) / <alpha-value>)",
                highlight: "#ffd84d",
                marked: "#1b1d22",
                redpen: "rgb(var(--redpen) / <alpha-value>)",
              },
              fontFamily: {
                sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
                math: ['"Source Serif 4"', "Georgia", "serif"],
              },
            },
          },
          plugins: [],
        }),
        autoprefixer(),
      ],
    },
  },
});
