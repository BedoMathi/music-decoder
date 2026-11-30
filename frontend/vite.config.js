import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    proxy: {
      "/upload": "http://localhost:8001",
      "/status": "http://localhost:8001",
      "/audio": "http://localhost:8001",
      "/download": "http://localhost:8001",
    },
  },
});