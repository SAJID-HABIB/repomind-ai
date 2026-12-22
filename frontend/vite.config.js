
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    proxy: {
      "/api": {
        target: "API_URL",
        changeOrigin: true,
      },
      "/socket.io": {
        target: "API_URL",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
