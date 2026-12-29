import { tacticLabel } from "../../format.js";
import { CallSheetDraft, Habits } from "../CallSheet.jsx";
import { byName, PlayerPlans } from "../PlayerPlans.jsx";
import { Card, Check, Select } from "../ui.jsx";

/** Every change goes to the engine right away. */
export function TacticsPanel({ game, us, them, playbook, busy, onCall }) {
  const { tactics } = game;
  const sheet = { calls: tactics.calls ?? {}, looks: tactics.looks ?? {}, covers: tactics.covers ?? {} };
  const called = Object.values(sheet).some((x) => Object.keys(x).length);
  return (
    <Card title="Tactics">
      <div className="row">
        {Object.entries(game.choices).map(([key, choices]) => (
          <Select key={key} label={tacticLabel(key)} value={tactics[key]} options={choices} disabled={busy}
            hint={playbook.help[key]?.[tactics[key]]} onChange={(v) => onCall({ [key]: v })} />
        ))}
        <Select label="Go-to player" value={tactics.go_to} options={byName(us.players, "Nobody")} disabled={busy}
          onChange={(v) => onCall({ go_to: v })} />
        {game.player_plans && (
          <Select label="Attack a defender" value={tactics.attack} options={byName(them.players, "Nobody")} disabled={busy}
            onChange={(v) => onCall({ attack: v })} />
        )}
        <Check label="Foul on purpose" value={tactics.foul} disabled={busy} onChange={(foul) => onCall({ foul })} />
      </div>
      {game.opponent_tactics.play && (
        <p className="quiet">{them.name}: offense {game.opponent_plays.join(", ") || game.opponent_tactics.play.toLowerCase()}; defense {game.opponent_defenses.join(", ") || game.opponent_tactics.defense.toLowerCase()}.</p>
      )}
      {game.habits && (
        <div className="halves">
          <Habits title={`What ${them.name} has seen from you`} rows={game.habits.us} />
          <Habits title={`What you have seen from ${them.name}`} rows={game.habits.them} theirs />
        </div>
      )}
      {game.player_plans && (
        <details open={called || undefined}>
          <summary>{game.calling === "advanced" ? "Call sheet: your plays and defenses" : "Call sheet: mix plays and defenses"}</summary>
          <CallSheetDraft key={JSON.stringify(sheet)} value={sheet} playbook={playbook} drawn={game.drawn} defenses={game.defenses} only={game.calling === "advanced"} disabled={busy} label="Call it" onSave={onCall} />
        </details>
      )}
      {game.player_plans && (
        <details>
          <summary>Guard their players</summary>
          <PlayerPlans players={them.players.filter((p) => !p.out)} ours={us.players} plans={tactics.players} playbook={playbook} busy={busy}
            onChange={(players) => onCall({ players })} />
        </details>
      )}
    </Card>
  );
}
