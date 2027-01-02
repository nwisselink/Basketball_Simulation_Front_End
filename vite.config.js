import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/** Everything here ends up in the app, where everybody can read it. */
function checkLogin(url, key) {
  if (Boolean(url) !== Boolean(key)) throw new Error("The login needs both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY. See README.md.");
  let role = null;
  try {
    role = JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role; // the older kind of key
  } catch { /* the newer kind */ }
  if (key.startsWith("sb_secret_") || role === "service_role") {
    throw new Error("VITE_SUPABASE_PUBLISHABLE_KEY is a secret key, which opens the whole database to everybody. Use the publishable key, and make a new secret key.");
  }
}

// The API runs next to it, from its own repository: python -m uvicorn backend.main:app
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const server = (env.VITE_API_URL ?? "").trim();
  checkLogin((env.VITE_SUPABASE_URL ?? "").trim(), (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim());
  // On Vercel there is no backend next to the app. Without an address the app still builds, and says that it has no backend
  const onVercel = command === "build" && Boolean(process.env.VERCEL);
  if (onVercel && !server) {
    console.warn("VITE_API_URL is not set: this build has no backend, so only the pages themselves will work. See README.md.");
  } else if (onVercel && !/^https:\/\/[^/]/.test(server)) {
    throw new Error("VITE_API_URL has to be the backend's https address. Correct it in the Vercel project's environment variables, then deploy again. See README.md.");
  }
  return {
    plugins: [react()],
    worker: { format: "es" },
    define: { __NO_BACKEND__: JSON.stringify(onVercel && !server) },
    server: { proxy: { "/api": process.env.API_URL || "http://127.0.0.1:8000" } },
  };
});
