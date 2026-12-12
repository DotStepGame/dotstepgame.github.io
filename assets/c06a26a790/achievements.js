import { puzzles, tableProgress, tutorials } from "./campaign.js";
import { dailyStats } from "./daily.js";
import { achievementStorageKey, progressGeneration, readDailyHistory } from "./engine.js";
import { mechanicTypes } from "./mechanics.js";

const badge = (id, icon, tone, fr, en, earns) => ({ id, icon, tone, fr, en, earns });
const has = (levels, key) => levels.some(level => level[key]?.flat().length);

export const achievementTints = {
  violet: "#c5afff",
  mint: "#8bf1bf",
  rose: "#ffa3b9",
  gold: "#ffdf85",
  blue: "#a1d9ff",
  silver: "#d0deef",
  copper: "#f6ba9b",
  orange: "#ffab7b",
  bronze: "#d9b786",
  amber: "#ffc46b",
  brightGold: "#ffe89a",
  ice: "#bdf2f7",
};

const dailyMilestones = [
  {
    fr: "Séries consécutives", en: "Daily streaks",
    layout: "streaks",
    badges: [
      [3, "bronze", "Jamais deux sans trois", "Good Things Come in Threes"],
      [7, "copper", "Les sept merveilles", "The Seven Wonders"],
      [14, "orange", "Une affaire de routine", "Creature of Habit"],
      [30, "amber", "Le mois de la logique", "A Month of Logic"],
      [50, "gold", "Le feu sacré", "The Fire Within"],
      [100, "brightGold", "DotAddict", "DotAddict"],
    ].map(([count, tone, fr, en]) => ({
      ...badge(`daily-streak-${count}`, "streakFlame", tone,
        [fr, `Résoudre le défi du jour ${count} jours de suite.`],
        [en, `Solve the daily challenge on ${count} consecutive days.`],
        state => state.daily.best >= count),
      streak: count,
    })),
  },
  {
    fr: "Nombre total de défis résolus", en: "Total challenges solved",
    badges: [
      [10, "On prend date", "Save the Date"],
      [25, "Métro, boulot, DotStep", "Eat, Sleep, DotStep"],
      [50, "Un habitué", "A Regular"],
      [100, "La centaine", "A Century"],
      [200, "On ne compte plus", "Who’s Counting?"],
      [365, "Une année bien remplie", "A Year Well Spent"],
    ].map(([count, fr, en]) => ({
      ...badge(`daily-total-${count}`, count === 365 ? "calendarCheck" : "calendar", count === 365 ? "gold" : "blue",
        [fr, `Résoudre ${count} défis quotidiens différents.`],
        [en, `Solve ${count} different daily challenges.`],
        state => state.daily.total >= count),
      dailyTotal: count,
    })),
  },
];

export const achievementGroups = [
  {
    fr: "Les premiers pas", en: "First Steps",
    badges: [
      badge("tutorial", "graduation", "violet",
        ["Vous avez les bases !", "Terminer le tutoriel."],
        ["You've Got the Basics!", "Finish the tutorial."], state => state.tutorialDone),
      badge("first-step", "footprints", "mint",
        ["Premier pas", "Résoudre un premier niveau hors tutoriel."],
        ["First Step", "Solve your first puzzle outside the tutorial."], state => state.campaign.length > 0),
      badge("expert", "paw", "violet",
        ["La patte de l’expert", "Résoudre un premier niveau Expert."],
        ["Expert Touch", "Solve your first Expert puzzle."], state => state.solved.some(level => level.difficulty === "Expert")),
      badge("hardcore", "biceps", "rose",
        ["Même pas mal !", "Résoudre un premier niveau Hardcore."],
        ["Didn't Even Hurt!", "Solve your first Hardcore puzzle."], state => state.solved.some(level => level.difficulty === "Hardcore")),
      badge("chronology", "hourglass", "gold",
        ["Retour vers le futur", "Résoudre un premier niveau avec des clichés désordonnés."],
        ["Back to the Future", "Solve your first puzzle with shuffled photos."], state => state.solved.some(level => level.mode === "chronology")),
      badge("deja-vu", "repeat", "copper",
        ["Un air de déjà-vu", "Rejouer et terminer un niveau déjà complété."],
        ["A Sense of Déjà Vu", "Replay and finish a puzzle you’ve already solved."], state => state.hasFeat("replayed")),
      badge("daily-appointment", "calendarCheck", "blue",
        ["Le rendez-vous", "Résoudre un premier défi quotidien."],
        ["It’s a Date", "Solve your first daily challenge."], state => state.daily.total > 0),
      badge("daily-weekend", "coffee", "blue",
        ["Week-end cérébral", "Résoudre le défi du jour un samedi ou un dimanche."],
        ["Weekend Brainwork", "Solve a Saturday or Sunday challenge on its release day."], state => state.daily.weekend),
      badge("daily-catch-up", "restore", "violet",
        ["Mieux vaut tard que jamais", "Rattraper un ancien défi quotidien."],
        ["Better Late Than Never", "Catch up on a past daily challenge."], state => state.daily.late),
    ],
  },
  {
    fr: "Les mécaniques", en: "Mechanics",
    badges: [
      badge("right-trail", "pennant", "mint",
        ["Jeu de piste", "Résoudre un premier niveau avec des mécaniques avancées."],
        ["Follow the Trail", "Solve your first puzzle with advanced mechanics."],
        state => state.campaign.some(level => mechanicTypes.some(mechanic => mechanic.has(level)))),
      badge("detective", "search", "blue",
        ["Enquêteur", "Résoudre un premier niveau avec quatre photos, dont une illisible."],
        ["Detective", "Solve your first four-photo puzzle with an unreadable photo."], state => state.solved.some(level => level.clues.length === 4 && level.missingPhoto !== undefined)),
      badge("portal", "stargate", "violet",
        ["Stargate", "Résoudre un premier niveau avec un portail."],
        ["Stargate", "Solve your first puzzle with a portal."], state => has(state.solved, "portals")),
      badge("anchor", "anchor", "mint",
        ["Ancré à ton port", "Résoudre un premier niveau avec une ancre."],
        ["Dropping Anchor", "Solve your first puzzle with an anchor."], state => has(state.solved, "anchors")),
      badge("fire", "flame", "rose",
        ["Ça sent le roussi", "Résoudre un premier niveau avec des cases en feu et des cases fragiles."],
        ["Playing with Fire", "Solve your first puzzle with both burning and fragile squares."],
        state => state.solved.some(level => level.burns?.some(frame => frame.length) && level.fragile?.length)),
      badge("jump", "kangaroo", "gold",
        ["Kangourou", "Résoudre un premier niveau avec un saut."],
        ["Kangaroo", "Solve your first puzzle with a jump."], state => state.solved.some(level => level.jumps || level.jumpTotal > 0)),
      badge("pas-de-deux", "musicNote", "violet",
        ["Pas de danse", "Résoudre un premier niveau avec un lien entre jetons."],
        ["Dance Step", "Solve your first puzzle with linked tokens."], state => has(state.solved, "links")),
      badge("my-precious", "diamond", "blue",
        ["Qui trouve garde !", "Résoudre un premier niveau comportant la mécanique de Collecte."],
        ["Finders Keepers!", "Solve your first puzzle with the Collection mechanic."],
        state => state.solved.some(level => level.collection?.cells?.length)),
    ],
  },
  {
    fr: "L’exploration", en: "Exploration",
    badges: [
      badge("no-sweat", "leaf", "mint",
        ["Sans pression", "Terminer un tableau Zen."],
        ["No Sweat", "Finish a Zen set."], state => state.sets.some(set => set.done && set.mode === "zen")),
      badge("classic", "star", "violet",
        ["Classique, mais classe", "Terminer un tableau Classique."],
        ["Classic with Class", "Finish a Classic set."], state => state.sets.some(set => set.done && set.mode === "classic")),
      badge("six-for-six", "grid", "gold",
        ["Six sur six", "Terminer un tableau de six niveaux."],
        ["Six for Six", "Finish a set with six puzzles."], state => state.sets.some(set => set.done && set.size === 6)),
      badge("steel-nerves", "brain", "rose",
        ["Nerfs d’acier", "Terminer un premier tableau Hardcore."],
        ["Nerves of Steel", "Finish your first Hardcore set."], state => state.sets.some(set => set.done && set.mode === "hardcore")),
      badge("power-of-ten", "ten", "copper",
        ["Puissance 10", "Résoudre un niveau avec 10 jetons."],
        ["Power of Ten", "Solve a puzzle with 10 tokens."], state => state.solved.some(level => level.colors.length === 10)),
      badge("cartographer", "map", "blue",
        ["Cartographe", "Résoudre au moins un niveau dans chaque tableau."],
        ["Cartographer", "Solve at least one puzzle in each set."], state => state.sets.every(set => set.solved > 0)),
    ],
  },
  {
    fr: "La persévérance", en: "Perseverance",
    badges: [
      badge("clean-slate", "eraser", "silver",
        ["On efface tout !", "Recommencer un niveau puis le résoudre."],
        ["Clean Slate", "Restart a puzzle and then solve it."], state => state.restarted),
      badge("fresh-eyes", "coffee", "copper",
        ["À tête reposée", "Résoudre un niveau que tu viens de reprendre."],
        ["Fresh Eyes", "Solve a puzzle you just resumed."], state => state.resumed),
      badge("brute-force", "unlocked", "rose",
        ["Force brute", "Échouer cinq fois à la vérification sans quitter le niveau."],
        ["Brute Force", "Fail five checks without leaving the puzzle."], state => state.hasFeat("bruteForce")),
      badge("crossed-out", "crosses", "blue",
        ["Grille criblée", "Placer au moins 25 croix dans un même niveau, tous clichés confondus."],
        ["Crossed Out", "Mark at least 25 crosses across the photos of one puzzle."], state => state.hasFeat("gridOfCrosses")),
      badge("meticulous", "broom", "mint",
        ["Maniaque", "Résoudre un niveau en marquant d’une croix chaque case sans jeton."],
        ["Meticulous", "Solve a puzzle with every empty square marked with a cross."], state => state.hasFeat("meticulous")),
      badge("undo-streak", "undo", "violet",
        ["Marche arrière", "Annuler dix actions de suite dans un même niveau."],
        ["Reverse Gear", "Undo ten actions in a row in one puzzle."], state => state.hasFeat("undoStreak")),
      badge("working-memory", "memory", "blue",
        ["Mémoire vive", "Restaurer pour la première fois des annotations mémorisées."],
        ["Working Memory", "Restore saved annotations for the first time."], state => state.hasFeat("checkpointRestored")),
      badge("daily-early-bird", "sunrise", "gold",
        ["L’avenir appartient…", "Résoudre un défi quotidien entre 5 h et 8 h, heure de Paris."],
        ["The Early Bird…", "Solve a daily challenge from 5 a.m. until 8 a.m. Paris time."], state => state.daily.earlyBird),
      badge("daily-night-owl", "moon", "violet",
        ["Oiseau de nuit", "Résoudre un défi quotidien entre 23 h et 4 h du matin, heure de Paris."],
        ["Night Owl", "Solve a daily challenge from 11 p.m. until 4 a.m. Paris time."], state => state.daily.nightOwl),
      badge("daily-christmas", "gift", "rose",
        ["Petit papa Noël", "Résoudre le défi quotidien du 25 décembre le jour même."],
        ["Dear Santa", "Solve the December 25 daily challenge on its release day."], state => state.daily.christmas),
      badge("daily-new-years-eve", "clock", "gold",
        ["À l’année prochaine !", "Résoudre le défi du 31 décembre le jour même."],
        ["See You Next Year!", "Solve the December 31 challenge on its release day."], state => state.daily.newYearsEve),
      badge("daily-new-years-day", "partyPopper", "blue",
        ["Bonané !", "Résoudre le défi du 1er janvier le jour même."],
        ["Happy New Puzzle!", "Solve the January 1 challenge on its release day."], state => state.daily.newYearsDay),
    ],
  },
  {
    fr: "Les paliers de progression", en: "Milestones",
    layout: "levels",
    badges: [
      [10, "silver", "Sur la bonne voie", "On the Right Track"],
      [20, "mint", "Ça roule !", "On a Roll"],
      [30, "blue", "La logique dans la peau", "Wired for Logic"],
      [40, "violet", "Rien ne m’arrête", "Unstoppable"],
      [50, "gold", "Un point, c’est tout", "Dot and Done"],
      [60, "copper", "L’œil aiguisé", "Sharp Eye"],
      [70, "rose", "Au-delà du cadre", "Beyond the Frame"],
      [80, "ice", "L’as de la logique", "Logic Ace"],
      [90, "violet", "Tout s’aligne", "Everything Lines Up"],
      [100, "amber", "Le centième cliché", "The Hundredth Shot"],
      [150, "gold", "Logique grand format", "Logic in Wide Format"],
      [200, "brightGold", "Maître des clichés", "Master of Snapshots"],
    ].map(([count, tone, fr, en]) => ({
      ...badge(`milestone-${count}`, null, tone,
        [fr, `Résoudre ${count} niveaux différents.`],
        [en, `Solve ${count} different puzzles.`], state => state.solved.length >= count),
      milestone: count,
    })),
    subgroups: dailyMilestones,
  },
  {
    fr: "Les grands succès", en: "Mastery",
    badges: [
      badge("nirvana", "lotus", "mint",
        ["Le Nirvana", "Terminer tous les tableaux Zen."],
        ["Nirvana", "Finish all Zen sets."], state => state.allSets("zen")),
      badge("instant-classic", "medal", "violet",
        ["Un grand classique", "Terminer tous les tableaux Classique."],
        ["An Instant Classic", "Finish all Classic sets."], state => state.allSets("classic")),
      badge("off-path", "star", "gold",
        ["Hors programme", "Terminer tous les tableaux Bonus."],
        ["Off the Beaten Path", "Finish all Bonus sets."], state => state.allSets("bonus")),
      badge("still-alive", "skull", "rose",
        ["Même pas mort", "Terminer tous les tableaux Hardcore."],
        ["Still Alive", "Finish all Hardcore sets."], state => state.allSets("hardcore")),
      badge("daily-cross-year", "rockingHorse", "gold",
        ["À cheval", "Maintenir une série de défis quotidiens du 31 décembre au 1er janvier."],
        ["Rocking into the New Year", "Keep a daily challenge streak going from December 31 to January 1."], state => state.daily.crossedYear),
      badge("dot-master", "crown", "gold",
        ["DotMaster", "Terminer tous les tableaux du jeu."],
        ["DotMaster", "Finish every set in the game."], state => state.allSets()),
    ],
  },
];

export const achievements = achievementGroups.flatMap(group =>
  [...group.badges, ...(group.subgroups ?? []).flatMap(subgroup => subgroup.badges)]);

export function achievementsForShare(earned, language) {
  const obtained = achievements.filter(item => earned.has(item.id));
  const highestTier = category => obtained.reduce((highest, item) =>
    (item[category] ?? 0) > (highest?.[category] ?? 0) ? item : highest, null);
  const levelTier = highestTier("milestone");
  const streakTier = highestTier("streak");
  const dailyTotalTier = highestTier("dailyTotal");
  const label = item => ({ name: item[language][0], tint: achievementTints[item.tone] });
  const featured = [];
  if (levelTier) {
    const levelTiers = achievements.filter(item => item.milestone);
    featured.push({
      ...label(levelTier), milestone: levelTier.milestone,
      tiers: levelTiers.length, filledTiers: levelTiers.indexOf(levelTier) + 1,
    });
  }
  if (streakTier) featured.push({ ...label(streakTier), streak: streakTier.streak });
  const badges = obtained.filter(item =>
    !item.milestone && !item.streak && (!item.dailyTotal || item === dailyTotalTier)).map(label);
  return { featured, badges, earnedBadges: obtained.length, totalBadges: achievements.length };
}

export function eligibleAchievements(progress, sets = tableProgress(progress), dailyHistory = {}) {
  const completed = puzzle => progress.get(puzzle.id)?.completed;
  const solved = puzzles.filter(completed);
  const state = {
    solved,
    campaign: solved.filter(level => !tutorials.includes(level)),
    sets,
    daily: dailyStats(dailyHistory),
    tutorialDone: tutorials.every(completed),
    restarted: solved.some(level => progress.get(level.id).feats?.restarted),
    resumed: solved.some(level => progress.get(level.id).feats?.resumed),
    hasFeat: name => puzzles.some(level => progress.get(level.id)?.feats?.[name] === true),
    allSets(mode) {
      const required = mode ? sets.filter(set => set.mode === mode) : sets;
      return required.length > 0 && required.every(set => set.done);
    },
  };
  return achievements.filter(item => item.earns(state));
}

export function collectAchievements(progress, sets) {
  const generation = progressGeneration();
  const key = achievementStorageKey(generation);
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    // The collection can still use the progress available on this page.
  }
  const previous = new Set(Array.isArray(saved) ? saved : []);
  const eligible = eligibleAchievements(progress, sets, readDailyHistory(generation));
  const earned = new Set(eligible.map(item => item.id));
  const added = eligible.filter(item => !previous.has(item.id));
  if ((added.length || previous.size !== earned.size) && generation === progressGeneration()) {
    try { localStorage.setItem(key, JSON.stringify([...earned])); } catch {}
  }
  return { earned, added };
}

export function trackPlayFeats(known) {
  const earned = {};
  let failures = 0;
  let consecutiveUndos = 0;
  function record(name) {
    if (known[name] || earned[name]) return false;
    earned[name] = true;
    return true;
  }
  return {
    earned,
    record,
    failedCheck() { return ++failures >= 5 && record("bruteForce"); },
    undone() { return ++consecutiveUndos >= 10 && record("undoStreak"); },
    changed() { consecutiveUndos = 0; },
    leave() { failures = 0; consecutiveUndos = 0; },
  };
}
