import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The API runs next to it, from its own repository: python -m uvicorn backend.main:app
export default defineConfig(({ command, mode }) => {
  // On Vercel there is no backend next to the app, so a build that doesn't know where it is would only show errors
  const server = loadEnv(mode, process.cwd(), "VITE_").VITE_API_URL ?? "";
  if (command === "build" && process.env.VERCEL && !/^https:\/\/[^/]/.test(server.trim())) {
    throw new Error("Set VITE_API_URL to the backend's https address in the Vercel project's environment variables, then deploy again. See README.md.");
  }
  return config;
});

const config = {
  plugins: [react()],
  server: { proxy: { "/api": process.env.API_URL || "http://127.0.0.1:8000" } },
};
