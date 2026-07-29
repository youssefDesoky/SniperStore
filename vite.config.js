import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { inspectAttr } from "kimi-plugin-inspect-react";
import { tr } from "date-fns/locale/tr";

export default defineConfig({
  base: "/",
  plugins: [inspectAttr(), react()],
  server: {
    host: true,
    port: 3e3,
    allowedHosts: true
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src")
    }
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/setupTests.js"],
  }
});
