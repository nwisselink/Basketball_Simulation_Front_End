// Logging in with Supabase. Without its two settings (.env.example) there is no login, and the backend must not ask for one either.
import { createClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

const URL_ = (import.meta.env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "").trim();

// A link from an e-mail that doesn't work any more comes back with the reason after the #. Read before Supabase looks at it
const problem = new URLSearchParams(window.location.hash.slice(1)).get("error_description");
if (problem) window.history.replaceState(null, "", window.location.pathname);

const auth = URL_ && KEY ? createClient(URL_, KEY).auth : null;

/** Whether this app has a login at all. */
export const hasLogin = auth !== null;

// ready: whether we know yet. recovering: came from the e-mail about a forgotten password
let state = { ready: !auth, user: null, recovering: false, problem };
const listeners = new Set();
function change(x) {
  state = { ...state, ...x };
  listeners.forEach((tell) => tell());
}

auth?.onAuthStateChange((event, session) => {
  const user = session ? { id: session.user.id, email: session.user.email } : null;
  if (event === "PASSWORD_RECOVERY") change({ ready: true, user, recovering: true });
  // A new token for the same user is no reason to draw everything again
  else if (!state.ready || user?.id !== state.user?.id || user?.email !== state.user?.email) {
    change({ ready: true, user, recovering: user ? state.recovering : false });
  }
});

/** {ready, user: {id, email} or null, recovering, problem} */
export const useLogin = () => useSyncExternalStore((tell) => { listeners.add(tell); return () => listeners.delete(tell); }, () => state);

const AWAY = "The login server can't be reached. Try again in a minute.";
const MESSAGES = {
  invalid_credentials: "That e-mail address and password don't go together.",
  email_not_confirmed: "Confirm your e-mail address first, with the link we sent you.",
  email_address_invalid: "That e-mail address doesn't work.",
  email_address_not_authorized: "No e-mail can be sent to that address yet. The owner of this app has to set up an e-mail server first.",
  over_email_send_rate_limit: "Too many e-mails were sent. Try again in an hour.",
  over_request_rate_limit: "Too many tries. Wait a few minutes.",
  same_password: "That is the password you already have.",
  signup_disabled: "New accounts are closed at the moment.",
};

async function ask(request) {
  const { data, error } = await request;
  if (!error) return data;
  const away = error.name === "AuthRetryableFetchError";
  throw new Error(MESSAGES[error.code] ?? (away ? AWAY : error.message));
}

/** The token for the backend, a new one if the old one is about to end. null: not logged in. */
export async function token() {
  return auth ? (await ask(auth.getSession())).session?.access_token ?? null : null;
}

/** The backend refused the token: get another one. null: there is none, and the login page shows by itself. */
export async function newToken() {
  if (!auth) return null;
  const { data, error } = await auth.refreshSession();
  if (error?.name === "AuthRetryableFetchError") throw new Error(AWAY);
  return data.session?.access_token ?? null;
}

const back = () => window.location.origin; // has to be among the project's redirect URLs

export const login = {
  in: (email, password) => ask(auth.signInWithPassword({ email, password })),
  /** true: logged in at once. false: an e-mail is on its way, or there already is an account, which Supabase doesn't tell. */
  signUp: async (email, password) => Boolean((await ask(auth.signUp({ email, password, options: { emailRedirectTo: back() } }))).session),
  forgot: (email) => ask(auth.resetPasswordForEmail(email, { redirectTo: back() })),
  async password(password) {
    await ask(auth.updateUser({ password }));
    change({ recovering: false });
  },
  later: () => change({ recovering: false }),
  /** Only in this browser. */
  out: () => auth.signOut({ scope: "local" }),
};
