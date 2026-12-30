import { useState } from "react";
import { Notice } from "../components/Notice.jsx";
import { Card } from "../components/ui.jsx";
import { login, useLogin } from "../login.js";

/** Runs what a form does, and keeps what came of it. */
function useForm(run) {
  const [state, setState] = useState({ error: null, working: false });
  async function submit(event) {
    event.preventDefault();
    setState({ error: null, working: true });
    try {
      await run();
      setState({ error: null, working: false });
    } catch (e) {
      setState({ error: e.message, working: false });
    }
  }
  return [submit, state];
}

const Email = ({ value, onChange }) => (
  <label className="field"><span>E-mail</span>
    <input type="email" name="email" autoComplete="username" required value={value} onChange={(e) => onChange(e.target.value)} /></label>
);
const Password = ({ value, onChange, fresh }) => (
  <label className="field"><span>{fresh ? "New password" : "Password"}</span>
    <input type="password" name="password" autoComplete={fresh ? "new-password" : "current-password"} minLength={fresh ? 8 : undefined} required value={value}
      onChange={(e) => onChange(e.target.value)} />
    {fresh && <small>At least 8 characters</small>}</label>
);

const KINDS = {
  in: { title: "Log in", button: "Log in" },
  up: { title: "Create an account", button: "Create account" },
  forgot: { title: "Forgot your password?", button: "Send me a link" },
};

export default function Login() {
  const { problem } = useLogin();
  const [kind, setKind] = useState("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(null);
  const [submit, { error, working }] = useForm(async () => {
    if (kind === "in") return login.in(email, password);
    if (kind === "forgot") {
      await login.forgot(email);
      return setSent(`If ${email} has an account, a link to choose a new password is on its way.`);
    }
    if (!(await login.signUp(email, password))) setSent(`Open the link we sent to ${email} to finish. No e-mail? You may already have an account: log in, or choose a new password.`);
  });
  const show = (next) => { setKind(next); setSent(null); setPassword(""); };
  const link = (to, text) => <button type="button" className="link" onClick={() => show(to)}>{text}</button>;
  return (
    <div className="login">
      <h1>College basketball coach</h1>
      <p>Take over any program in the country and run it season after season.</p>
      <Card title={KINDS[kind].title}>
        {!sent && <Notice error={problem && `${problem}. Ask for a new link.`} />}
        {sent ? <p role="status">{sent}</p> : (
          <form onSubmit={submit} key={kind}>
            <Notice error={error} />
            <Email value={email} onChange={setEmail} />
            {kind !== "forgot" && <Password value={password} onChange={setPassword} fresh={kind === "up"} />}
            <button type="submit" className="main" disabled={working}>{KINDS[kind].button}</button>
          </form>
        )}
        <p className="links">
          {kind !== "in" && link("in", "Log in")}
          {kind !== "up" && link("up", "Create an account")}
          {kind !== "forgot" && link("forgot", "Forgot your password?")}
        </p>
      </Card>
    </div>
  );
}

function PasswordForm({ onDone }) {
  const [password, setPassword] = useState("");
  const [submit, { error, working }] = useForm(async () => { await login.password(password); setPassword(""); onDone?.(); });
  return (
    <form onSubmit={submit}>
      <Notice error={error} />
      <Password value={password} onChange={setPassword} fresh />
      <button type="submit" className="main" disabled={working}>Save password</button>
    </form>
  );
}

/** After the link in the e-mail about a forgotten password. */
export function NewPassword() {
  return (
    <div className="login">
      <Card title="Choose a new password">
        <PasswordForm />
        <p className="links"><button type="button" className="link" onClick={login.later}>Not now</button></p>
      </Card>
    </div>
  );
}

export function Account() {
  const { user } = useLogin();
  const [saved, setSaved] = useState(false);
  if (!user) return null;
  return (
    <div className="login">
      <h1>Account</h1>
      <Card title={user.email}><button type="button" onClick={login.out}>Log out</button></Card>
      <Card title="Change your password">
        {saved && <p role="status">Your password is changed.</p>}
        <PasswordForm onDone={() => setSaved(true)} />
      </Card>
    </div>
  );
}
