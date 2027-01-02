// Placeholders: the real texts still have to be written, and checked by somebody who knows the law.
import { Link } from "react-router-dom";
import { Card } from "../components/ui.jsx";

const Placeholder = () => <p className="notice" role="note"><strong>Placeholder.</strong> This text isn't final and isn't an agreement yet.</p>;
const TERMS = [
  ["Using the game", "Who may use the game, and what it may be used for."],
  ["Your account", "Who can have an account, keeping the password safe, and how to close the account."],
  ["What you upload", "Who owns uploaded names and lab data, and what may not be uploaded."],
  ["Names and likeness", "How the game's teams and players relate to real schools and people."],
  ["Saved careers", "What happens to saves when the game changes or stops."],
  ["Responsibility", "What we do and don't promise about the game."],
  ["Changes and contact", "How changes to these terms are announced, and how to reach us."],
];

export function Terms() {
  return (
    <div className="legal">
      <h1>Terms and conditions</h1>
      <Placeholder />
      {TERMS.map(([title, text]) => <Card key={title} title={title}><p>To be written: {text[0].toLowerCase() + text.slice(1)}</p></Card>)}
    </div>
  );
}

export function Tracking() {
  return (
    <div className="legal">
      <h1>Tracking</h1>
      <Placeholder />
      <Card title="Visitor statistics"><p>Off. This app doesn't count visits or send statistics to anybody.</p></Card>
      <Card title="Kept in your browser"><p>Your <Link to="/preferences">preferences</Link>, which tips you have seen, and your login if you have one. The game needs these to work the way you left it.</p></Card>
      <Card title="If this changes"><p>To be written: what is counted, which service does it, how long it is kept, and how to say no.</p></Card>
    </div>
  );
}

export const Footer = () => (
  <footer className="bottom"><nav aria-label="Legal"><Link to="/terms">Terms and conditions</Link><Link to="/tracking">Tracking</Link></nav></footer>
);
