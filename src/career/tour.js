// The walkthrough of a career: its steps, and which one the user is on. The place is kept in the browser, not in the save.
const key = (slug) => `tour:${slug}`;

export function getTour(slug) {
  try { return localStorage.getItem(key(slug)); } catch { return null; }
}

/** id: a step, or null when it is over. */
export function setTour(slug, id) {
  try {
    if (id) localStorage.setItem(key(slug), id);
    else localStorage.removeItem(key(slug));
  } catch { /* no storage: the walkthrough only lasts as long as the page */ }
}

/** The steps for this career: {id, page, title, text, list}. shell: career_views.shell. A casual coach skips the pages under More. */
export function tourSteps(shell) {
  const { options, mode, plays, nil } = shell;
  const casual = mode === "Casual";
  const passes = ["mine", "all"].includes(options.engine);
  return [
    { id: "home", page: "", title: "Welcome, coach", text: "Home is where the season moves forward. You see where you stand, what happened and who is next.",
      list: ["Coach next game: you make the calls while it is played.", "Play next game: your assistants run it, and you get the result.", "Sim rest of regular season: skip ahead."] },
    { id: "roster", page: "roster", title: "Your team", text: "These are your players. Minutes and starters are set for you, so you can leave them alone until you want a say. Strategy sets how fast you play and how many threes you take." },
    !casual && options.development !== "simple" && { id: "development", page: "development", title: "Making players better", text: options.development === "manual"
      ? "Pick what everybody works on, and who gets extra time with the staff. Players improve during the season, so set this early."
      : "Your staff runs training. Come here to see who is getting better." },
    !casual && plays && { id: "playbook", page: "playbook", title: "Your playbook", text: options.play_calling === "advanced"
      ? "Your team only runs what is in here. Your assistants filled it to start with. The call sheet says how often each play and defense is used."
      : "Add plays and defenses from the library, or draw your own. The call sheet says how often each one is used. Leave it empty and you play your base offense and defense.",
      list: ["Mix your calls. Opponents get used to what they see too often."] },
    !casual && plays && { id: "gameplan", page: "gameplan", title: "Preparing for an opponent", text: "Set up something special for one team: who to double, who guards whom, and what to run. Ask the assistants writes a plan for you to start from.",
      list: ["How much other teams do this against you is the Gameplanning slider in Settings."] },
    { id: "recruiting", page: "recruiting", title: "Next year's players", text: options.auto_recruiting
      ? "Players graduate and leave, so you need new ones every year. Your assistants do the recruiting. Look in here to see who they are after."
      : "Players graduate and leave, so you need new ones every year. Spend your weekly hours on the recruits you want, and offer them scholarships. Stuck? Let the assistants scout for you." },
    !casual && nil && { id: "nil", page: "nil", title: "NIL money", text: options.nil === "manual"
      ? "You have a budget to sign recruits and to keep your own players. The deals are yours to make, and rival programs pay too."
      : "Your staff spends this budget to sign recruits and keep your players. You can follow the money here." },
    { id: "standings", page: "standings", title: "Where you stand", text: "Win your conference tournament or impress the committee, and you play for the national title in March. The Postseason page has the bracket when it is time." },
    !casual && { id: "lab", page: "lab", title: "The analytics lab", text: `The lab explains why you win and lose. ${shell.has_games ? "Try the tabs below." : "It is empty until you have played a game, so come back after your first one."}`,
      list: ["Possessions: how they end, and what each kind of shot is worth.", "Advanced stats: the numbers behind the box score, for the team and every player.", "Lineups: which groups of players work together."] },
    !casual && { id: "lab-more", page: "lab", title: "Using the lab to win", text: "Three more tabs help you decide what to do next.",
      list: ["Playbook: which of your plays and defenses work.", "Opponent prep: how the next team plays, with your gameplan next to it.",
        passes ? "Floor maps: where the ball goes, who passes to whom and where shots come from." : "Matchups: how you do against different kinds of teams."] },
    { id: "settings", page: "settings", title: "Make it yours", text: casual
      ? "That's all you need. When you want more to do, switch to Standard, Advanced or Full coach here, at any time. The pages under More are there to explore too."
      : "That's the tour. You can change your mode and the difficulty here at any time, and Advanced settings has every detail." },
  ].filter(Boolean);
}
