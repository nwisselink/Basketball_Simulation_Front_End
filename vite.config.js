import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The API runs next to it, from its own repository: python -m uvicorn backend.main:app
export default defineConfig(({ command, mode }) => {
  const server = (loadEnv(mode, process.cwd(), "VITE_").VITE_API_URL ?? "").trim();
  // On Vercel there is no backend next to the app. Without an address the app still builds, and says that it has no backend
  const onVercel = command === "build" && Boolean(process.env.VERCEL);
  if (onVercel && !server) {
    console.warn("VITE_API_URL is not set: this build has no backend, so only the pages themselves will work. See README.md.");
  } else if (onVercel && !/^https:\/\/[^/]/.test(server)) {
    throw new Error("VITE_API_URL has to be the backend's https address. Correct it in the Vercel project's environment variables, then deploy again. See README.md.");
  }
  return {
    plugins: [react()],
    define: { __NO_BACKEND__: JSON.stringify(onVercel && !server) },
    server: { proxy: { "/api": process.env.API_URL || "http://127.0.0.1:8000" } },
  };
});
