import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    allowedHosts: [
      "mindful-nurturing-production.up.railway.app", // 👈 Railway frontend domain
      "market-muse-main-production.up.railway.app",  // 👈 Railway backend domain (optional, if frontend proxies to backend)
      "pcinvests.it.com",                             // 👈 your custom domain
    ],
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
