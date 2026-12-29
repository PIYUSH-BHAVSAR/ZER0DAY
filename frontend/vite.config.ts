import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { env } from "node:process";
const target = env.API_PROXY_TARGET;
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { strictPort: true, proxy: target ? { "/api": target } : undefined },
});
