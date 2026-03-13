import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;
// @ts-expect-error process is a nodejs global
const isWeb = process.env.BUILD_TARGET === "web";

// https://vite.dev/config/
export default defineConfig(async () => ({
  plugins: [
    react(),
    ...(isWeb
      ? [
          {
            name: "vite-plugin-wasm-content-type",
            configureServer(server: any) {
              server.middlewares.use((_req: any, res: any, next: any) => {
                const origSetHeader = res.setHeader.bind(res);
                res.setHeader = (name: string, value: string) => {
                  if (name === "Content-Type" && typeof value === "string" && value.includes("application/wasm")) {
                    return origSetHeader(name, "application/wasm");
                  }
                  return origSetHeader(name, value);
                };
                next();
              });
            },
          },
        ]
      : []),
  ],

  resolve: {
    alias: isWeb
      ? {
          "./hooks/useKlock": path.resolve(__dirname, "src/hooks/useKlockWeb.ts"),
        }
      : {},
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: isWeb ? 5173 : 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },

  build: isWeb
    ? {
        outDir: "dist-web",
        target: "esnext",
      }
    : {},
}));
