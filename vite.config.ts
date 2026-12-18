import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const ANNA_SDK_ID = "/static/anna-apps/_sdk/latest/index.js";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "bundle",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      external: [ANNA_SDK_ID],
      output: {
        manualChunks: {
          pptxgenjs: ["pptxgenjs"],
        },
      },
    },
  },
  optimizeDeps: {
    exclude: [ANNA_SDK_ID],
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
