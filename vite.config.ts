import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dev: the browser only talks to the Vite server, which forwards /mcode to the API.
// API calls stay same-origin, so the SameSite=Strict cookies work exactly as they will
// in production behind nginx.
//   Local WildFly (default):  http://localhost:8080
//   Local demo backend:       set MCODE_API_TARGET=http://localhost:8090 (see .env.demo)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: {
        "/mcode": {
          target: env.MCODE_API_TARGET || "http://localhost:8080",
          changeOrigin: false,
        },
      },
    },
    build: {
      sourcemap: false,
    },
  };
});
