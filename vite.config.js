import { createHash } from "node:crypto";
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

const SECRETS = [/sb_secret_[\w-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /postgres(ql)?:\/\/[^\s:"'`]+:[^\s@"'`]+@/];
const TOKEN = /eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g;

/** Stops a build with a secret in it, whatever way it got there. */
const noSecrets = {
  name: "no-secrets",
  apply: "build",
  generateBundle(_, files) {
    for (const [name, file] of Object.entries(files)) {
      const text = file.type === "chunk" ? file.code : typeof file.source === "string" ? file.source : Buffer.from(file.source).toString("latin1");
      const service = [...text.matchAll(TOKEN)].some(([, body]) => Buffer.from(body, "base64url").toString().includes("service_role"));
      if (service || SECRETS.some((s) => s.test(text))) this.error(`There is a secret key or password in ${name}, where everybody could read it.`);
    }
  },
};

/** What the built page may load and talk to: itself, the backend and the login, and nothing else. The other headers are in vercel.json. */
const policy = (...servers) => ({
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler(html) {
      const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash("sha256").update(code.replace(/\r\n/g, "\n")).digest("base64")}'`);
      const connect = [...new Set(servers.filter(Boolean).map((s) => new URL(s).origin))];
      const content = [
        "default-src 'self'", ["script-src 'self'", ...own].join(" "), "style-src 'self'", "img-src 'self' data:", "font-src 'self' data:",
        ["connect-src 'self'", ...connect].join(" "), "worker-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'",
      ].join("; ");
      return html.replace(/(<meta charset=[^>]*>)/i, `$1\n    <meta http-equiv="Content-Security-Policy" content="${content}" />`);
    },
  },
});

// The API runs next to it, from its own repository: python -m uvicorn backend.main:app
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const server = (env.VITE_API_URL ?? "").trim();
  const login = (env.VITE_SUPABASE_URL ?? "").trim();
  checkLogin(login, (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim());
  // On Vercel there is no backend next to the app. Without an address the app still builds, and says that it has no backend
  const onVercel = command === "build" && Boolean(process.env.VERCEL);
  if (onVercel && !server) {
    console.warn("VITE_API_URL is not set: this build has no backend, so only the pages themselves will work. See README.md.");
  } else if (onVercel && !/^https:\/\/[^/]/.test(server)) {
    throw new Error("VITE_API_URL has to be the backend's https address. Correct it in the Vercel project's environment variables, then deploy again. See README.md.");
  }
  return {
    plugins: [react(), noSecrets, policy(server, login)],
    worker: { format: "es" },
    define: { __NO_BACKEND__: JSON.stringify(onVercel && !server) },
    server: { proxy: { "/api": process.env.API_URL || "http://127.0.0.1:8000" } },
  };
});
