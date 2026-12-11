import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Relative base: GitHub Pages serves the site from /<repository>/.
export default defineConfig({ base: "./", plugins: [react()] });
