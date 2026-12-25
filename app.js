/* ==========================================================================
   Kristin's Christmas Card Trivia Vault — Core App Logic (v12)
   5 Unlocked Eras + 125-Q Hard Mode + Option 4 Transparent Chibi Multi-Actor Sprites
   ========================================================================== */

(() => {
  "use strict";

  // =========================================================================
  // 1. EASY CUSTOMIZATION — Edit Kristin's Christmas card note here
  // =========================================================================
  const CONFIG = {
    storageKey: "kristinXmasTrivia_v1",
    activeRunKey: "kristinXmasTrivia_activeRun_v1",
    questionsPerRun: 20,
    passScore: 14,

    // Card copy (playful Shane Gillis style)
    greeting: "Merry Christmas, Kristin!",
    messageParagraphs: [
      "Alright look, you already know I'm dead broke right now, so I wasn't exactly rolling into Target to buy you a bunch of stuff. You're the one sending me Amazon gift cards like a functional adult, and in return I spent an embarrassing amount of hours building you a custom sports trivia video game from scratch like an absolute psycho. Pretty fair trade if you ask me.",
      "I packed this thing with all your eras: Dungy and Gruden Bucs, Brady Bucs, Peyton's Colts, Mahomes's Chiefs, and the 2000s Lakers. Even threw in little chibi guys on the menu and sidelines. All five eras are unlocked right out of the gate, so you can jump straight to whichever team you think you actually know ball about.",
      "Seriously though, even with you all the way out in Arizona on the other side of the country, it's been really nice texting and catching up with you lately. Hope you're settled in after the big move and still recovering from Vegas. Have an awesome Christmas, crush a few rounds, and at least pretend it's sick so I don't feel like a total dork."
    ],
    signature: "- James",

    championNoteParagraphs: [
      "Alright, credit where credit is due. I genuinely did not think you'd clear all five AND survive Hard Mode, so hats off to you.",
      "You officially know your teams. Bucs, Colts, Chiefs, Lakers, all of it. Seriously though, thanks for actually playing this ridiculous thing I spent way too long coding. Merry Christmas out there in Arizona, Kristin. Hope the new place feels like home already."
    ],

    // Optional relative image path (e.g., "images/card-cover.webp"). Leave "" to use the built-in medallions.
    coverImagePath: ""
  };

  // =========================================================================
  // 2. MODE DEFINITIONS (5 Eras Unlocked Immediately + Mystery Hard Mode)
  // =========================================================================
  const MODES = [
    // Tampa Bay Buccaneers (2 Eras)
    {
      id: "TB-GRUDEN",
      team: "TB",
      decade: "Dungy/Gruden",
      pool: "standard",
      label: "Dungy / Gruden Bucs",
      subtitle: "Tampa 2 & Super Bowl XXXVII",
      difficulty: "medium",
      spriteClass: "sprite-tb-gruden",
      spriteLabel: "Warren Sapp #99 & Coach Gruden"
    },
    {
      id: "TB-BRADY",
      team: "TB",
      decade: "Brady",
      pool: "standard",
      label: "Brady Era Bucs",
      subtitle: "Boat Parade & Super Bowl LV",
      difficulty: "medium",
      spriteClass: "sprite-tb-brady",
      spriteLabel: "Tom Brady #12 & Coach Arians"
    },

    // Indianapolis Colts (1 Era)
    {
      id: "IND-MANNING",
      team: "IND",
      decade: "Manning",
      pool: "standard",
      label: "Manning Era Colts",
      subtitle: "Omaha & Super Bowl XLI",
      difficulty: "medium",
      spriteClass: "sprite-ind-manning",
      spriteLabel: "Peyton Manning #18 & Coach Dungy"
    },

    // Kansas City Chiefs (1 Era)
    {
      id: "KC-MAHOMES",
      team: "KC",
      decade: "Mahomes",
      pool: "standard",
      label: "Mahomes Era Chiefs",
      subtitle: "Chiefs Kingdom Dynasty",
      difficulty: "medium",
      spriteClass: "sprite-kc-mahomes",
      spriteLabel: "Patrick Mahomes #15 & Coach Reid"
    },

    // Los Angeles Lakers (1 Era — Accessible 2000s Dynasty Pool)
    {
      id: "LAL-2000S",
      team: "LAL",
      decade: "2000s",
      pool: "standard",
      label: "2000s Lakers",
      subtitle: "Three-Peat & Back-to-Back",
      difficulty: "easy",
      spriteClass: "sprite-lal-2000s",
      spriteLabel: "Kobe #8, Shaq #34 & Coach Phil"
    },

    // Hard Mode Dedicated Pool (125 Exclusive Questions across all 5 eras)
    {
      id: "HARD-MODE",
      team: "MIX",
      decade: "ALL",
      pool: "hard",
      label: "Hard Mode: All-Eras Mix",
      subtitle: "125 Exclusive Bucs, Colts, Chiefs & Lakers Questions",
      difficulty: "hard",
      spriteClass: "sprite-hard-mode",
      spriteLabel: "All-Eras Gauntlet"
    }
  ];

  const STANDARD_MODES = MODES.filter((m) => m.pool === "standard");
  const TB_MODES = STANDARD_MODES.filter((m) => m.team === "TB");
  const IND_MODES = STANDARD_MODES.filter((m) => m.team === "IND");
  const KC_MODES = STANDARD_MODES.filter((m) => m.team === "KC");
  const LAL_MODES = STANDARD_MODES.filter((m) => m.team === "LAL");

  const TEAM_NAMES = {
    TB: "Tampa Bay Buccaneers",
    IND: "Indianapolis Colts",
    KC: "Kansas City Chiefs",
    LAL: "LA Lakers"
  };

  const TEAM_THEME_MAP = {
    TB: "tb",
    IND: "ind",
    KC: "kc",
    LAL: "lal"
  };

  const CATEGORY_LABELS = {
    "stars-awards": "Stars & Awards",
    "games-playoffs": "Games & Playoffs",
    "front-office": "Front Office",
    "lore-identity": "Lore & Identity",
    "supporting-cast": "Supporting Cast"
  };

  const LETTERS = ["A", "B", "C", "D"];

  // =========================================================================
  // 3. STATE & STORAGE
  // =========================================================================
  function createDefaultSave() {
    return {
      version: 1,
      bestScores: {},
      seenByMode: {},
      totalCorrect: 0,
      totalAnswered: 0,
      bestStreak: 0,
      devUnlocked: false,
      soundEnabled: true,
      snowBaseIntensity: 1.0,
      onFire: false,
      onFireTeam: "MIX",
      seenOnFireTutorial: false
    };
  }

  function sanitizeSeenByMode(raw) {
    const clean = {};
    if (!raw || typeof raw !== "object") return clean;
    for (const [k, list] of Object.entries(raw)) {
      if (Array.isArray(list)) {
        clean[k] = list.filter((id) => typeof id === "string").slice(-150);
      }
    }
    return clean;
  }

  function loadSave() {
    try {
      const raw = window.localStorage.getItem(CONFIG.storageKey);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return createDefaultSave();
      const parsedSnow = Number(parsed.snowBaseIntensity);
      const parsedCorrect = Number(parsed.totalCorrect);
      const parsedAnswered = Number(parsed.totalAnswered);
      const parsedStreak = Number(parsed.bestStreak);
      const validTeams = new Set(["TB", "IND", "KC", "LAL", "MIX"]);
      return {
        version: 1,
        bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
        seenByMode: sanitizeSeenByMode(parsed.seenByMode),
        totalCorrect: Number.isFinite(parsedCorrect) && parsedCorrect >= 0 ? Math.floor(parsedCorrect) : 0,
        totalAnswered: Number.isFinite(parsedAnswered) && parsedAnswered >= 0 ? Math.floor(parsedAnswered) : 0,
        bestStreak: Number.isFinite(parsedStreak) && parsedStreak >= 0 ? Math.floor(parsedStreak) : 0,
        devUnlocked: Boolean(parsed.devUnlocked),
        soundEnabled: parsed.soundEnabled !== false,
        snowBaseIntensity: Number.isFinite(parsedSnow) && parsedSnow >= 1.0 ? parsedSnow : 1.0,
        onFire: Boolean(parsed.onFire),
        onFireTeam: validTeams.has(parsed.onFireTeam) ? parsed.onFireTeam : "MIX",
        seenOnFireTutorial: Boolean(parsed.seenOnFireTutorial)
      };
    } catch {
      return createDefaultSave();
    }
  }

  function persistSave() {
    try {
      window.localStorage.setItem(CONFIG.storageKey, JSON.stringify(save));
    } catch {
      // Storage unavailable (e.g., restricted private mode); app still runs in memory.
    }
  }

  let save = loadSave();

  // Check URL ?dev=1 shortcut for quick testing
  if (new URLSearchParams(window.location.search).get("dev") === "1") {
    save.devUnlocked = true;
    persistSave();
  }

  let activeRun = null;
  let titleTapCount = 0;
  let titleTapTimer = null;
  let toastTimer = null;
  let audioCtx = null;
  let cheatInfiniteLifelines = false;
  let cheatPatriotsSnow20x = false;
  let cheatForceChristmas = false;
  let isHeatingUp = false;
  let lightsShattered = false;
  let onFireModalLocked = false;
  let onFireModalTimer = null;
  let cheatKeyBuffer = "";
  let liveSnowIntensity = save.snowBaseIntensity;
  let cheatLockerUnlock = false;
  let cardOpening = false;
  let quipDebugCursor = 0;
  let lockerState = {
    eraId: "TB-GRUDEN",
    rows: [0, 0],
    firePreview: false
  };

  // =========================================================================
  // 4. DOM REFERENCES
  // =========================================================================
  const el = {
    screens: {
      card: document.getElementById("screen-card"),
      hub: document.getElementById("screen-hub"),
      game: document.getElementById("screen-game"),
      results: document.getElementById("screen-results")
    },
    // Card
    cardEnvelope: document.getElementById("card-envelope"),
    cardFront: document.querySelector(".card-front"),
    cardInside: document.getElementById("card-inside"),
    cardCoverImg: document.getElementById("card-cover-img"),
    cardTo: document.getElementById("card-to"),
    cardMessage: document.getElementById("card-message"),
    cardFrom: document.getElementById("card-from"),
    btnOpenCard: document.getElementById("btn-open-card"),
    btnEnterGame: document.getElementById("btn-enter-game"),

    // Hub
    hubTitle: document.getElementById("hub-title"),
    devBadge: document.getElementById("dev-badge"),
    cheatBadgeHub: document.getElementById("cheat-badge-hub"),
    cheatBadgeGame: document.getElementById("cheat-badge-game"),
    patriotsBadgeHub: document.getElementById("patriots-badge-hub"),
    patriotsBadgeGame: document.getElementById("patriots-badge-game"),
    fireBadgeHub: document.getElementById("fire-badge-hub"),
    fireBadgeGame: document.getElementById("fire-badge-game"),
    xmasBadgeHub: document.getElementById("xmas-badge-hub"),
    xmasBadgeGame: document.getElementById("xmas-badge-game"),
    progressPanel: document.getElementById("progress-panel"),
    overallProgressLabel: document.getElementById("overall-progress-label"),
    overallProgressText: document.getElementById("overall-progress-text"),
    overallProgressBar: document.getElementById("overall-progress-bar"),
    hubLifetimeStats: document.getElementById("hub-lifetime-stats"),
    hubStatCorrect: document.getElementById("hub-stat-correct"),
    hubStatStreak: document.getElementById("hub-stat-streak"),
    hubStatChampion: document.getElementById("hub-stat-champion"),
    btnChampionNote: document.getElementById("btn-champion-note"),
    resumeRunBanner: document.getElementById("resume-run-banner"),
    resumeRunTitle: document.getElementById("resume-run-title"),
    resumeRunMeta: document.getElementById("resume-run-meta"),
    btnResumeRun: document.getElementById("btn-resume-run"),
    btnDiscardRun: document.getElementById("btn-discard-run"),
    btnLockerRoom: document.getElementById("btn-locker-room"),
    tbTrack: document.getElementById("tb-track"),
    indTrack: document.getElementById("ind-track"),
    kcTrack: document.getElementById("kc-track"),
    lalTrack: document.getElementById("lal-track"),
    hardModeSlot: document.getElementById("hard-mode-slot"),
    btnSoundToggle: document.getElementById("btn-sound-toggle"),
    btnBackup: document.getElementById("btn-backup"),
    btnBackToCard: document.getElementById("btn-back-to-card"),
    btnResetProgress: document.getElementById("btn-reset-progress"),

    // Game
    btnQuitGame: document.getElementById("btn-quit-game"),
    btnGameSound: document.getElementById("btn-game-sound"),
    gameModeBadge: document.getElementById("game-mode-badge"),
    gameStreakPill: document.getElementById("game-streak-pill"),
    gameScoreBox: document.getElementById("game-score-box"),
    gameScoreText: document.getElementById("game-score-text"),
    gameProgressText: document.getElementById("game-progress-text"),
    gameClinchText: document.getElementById("game-clinch-text"),
    gameProgressBar: document.getElementById("game-progress-bar"),
    gameDotsStrip: document.getElementById("game-dots-strip"),
    llFifty: document.getElementById("ll-fifty"),
    llDouble: document.getElementById("ll-double"),
    llSwap: document.getElementById("ll-swap"),
    llHailMary: document.getElementById("ll-hailmary"),
    questionCard: document.getElementById("question-card"),
    qHailMaryBanner: document.getElementById("q-hailmary-banner"),
    qTeamBadge: document.getElementById("q-team-badge"),
    qCategoryBadge: document.getElementById("q-category-badge"),
    qSpriteStage: document.getElementById("q-sprite-stage"),
    qSpriteCrew: document.getElementById("q-sprite-crew"),
    qSpriteCaption: document.getElementById("q-sprite-caption"),
    qText: document.getElementById("q-text"),
    optionsGrid: document.getElementById("options-grid"),
    feedbackBanner: document.getElementById("feedback-banner"),
    btnNextQuestion: document.getElementById("btn-next-question"),

    // Results
    resultsSpriteCrew: document.getElementById("results-sprite-crew"),
    resultsTrophy: document.getElementById("results-trophy"),
    resultsHeading: document.getElementById("results-heading"),
    resultsSubtext: document.getElementById("results-subtext"),
    resultsUnlockBanner: document.getElementById("results-unlock-banner"),
    btnResultsChampionNote: document.getElementById("btn-results-champion-note"),
    resultsTeamBreakdown: document.getElementById("results-team-breakdown"),
    resultsTeamGrid: document.getElementById("results-team-grid"),
    resScore: document.getElementById("res-score"),
    resAccuracy: document.getElementById("res-accuracy"),
    resStreak: document.getElementById("res-streak"),
    resBest: document.getElementById("res-best"),
    btnNextDecade: document.getElementById("btn-next-decade"),
    btnPlayAgain: document.getElementById("btn-play-again"),
    btnShareScore: document.getElementById("btn-share-score"),
    btnResultsHub: document.getElementById("btn-results-hub"),
    missedSection: document.getElementById("missed-section"),
    missedList: document.getElementById("missed-list"),

    // Modal & Toast
    modalOnFire: document.getElementById("modal-on-fire"),
    btnCloseOnFire: document.getElementById("btn-close-on-fire"),
    modalLocker: document.getElementById("modal-locker"),
    btnCloseLocker: document.getElementById("btn-close-locker"),
    lockerEraTabs: document.getElementById("locker-era-tabs"),
    lockerLockedView: document.getElementById("locker-locked-view"),
    lockerLockedMsg: document.getElementById("locker-locked-msg"),
    lockerStageView: document.getElementById("locker-stage-view"),
    lockerStageEra: document.getElementById("locker-stage-era"),
    lockerRulePill: document.getElementById("locker-rule-pill"),
    btnLockerFire: document.getElementById("btn-locker-fire"),
    btnLockerRandom: document.getElementById("btn-locker-random"),
    lockerCrewStage: document.getElementById("locker-crew-stage"),
    lockerCaption: document.getElementById("locker-caption"),
    lockerControls: document.getElementById("locker-controls"),
    modalChampion: document.getElementById("modal-champion"),
    championNoteBody: document.getElementById("champion-note-body"),
    championNoteSig: document.getElementById("champion-note-sig"),
    btnCloseChampion: document.getElementById("btn-close-champion"),
    modalBackup: document.getElementById("modal-backup"),
    btnCloseBackup: document.getElementById("btn-close-backup"),
    backupExportInput: document.getElementById("backup-export-input"),
    btnCopyBackup: document.getElementById("btn-copy-backup"),
    backupImportInput: document.getElementById("backup-import-input"),
    btnImportBackup: document.getElementById("btn-import-backup"),
    backupStatus: document.getElementById("backup-status"),
    toast: document.getElementById("toast"),
    gameBgWatermark: document.getElementById("game-bg-watermark"),
    snowCanvas: document.getElementById("snow-canvas"),
    snowPileCanvas: document.getElementById("snow-pile-canvas"),
    confettiCanvas: document.getElementById("confetti-canvas"),
    shatterCanvas: document.getElementById("shatter-canvas")
  };

  // =========================================================================
  // 5. QUESTION BANK & SPRITE HELPERS
  // =========================================================================
  function getAllQuestions() {
    return Array.isArray(window.TRIVIA_BANK) ? window.TRIVIA_BANK : [];
  }

  function getPoolForMode(mode) {
    const all = getAllQuestions();
    if (mode.pool === "hard") {
      return all.filter((q) => q && q.pool === "hard");
    }
    return all.filter(
      (q) =>
        q &&
        q.pool === "standard" &&
        q.team === mode.team &&
        q.decade === mode.decade
    );
  }

  // =========================================================================
  // 5b. OPTION 4 CHIBI MULTI-ACTOR SPRITE ENGINE (11 SHEETS, 8x4 @ 120px)
  //     Includes strict Lakers No-Double-Ball logic (Kobe #8 + Shaq #34)
  // =========================================================================
  const SPRITE_ASSETS = [
    "images/sprites/tb-sapp.png",
    "images/sprites/tb-gruden.png",
    "images/sprites/tb-brady.png",
    "images/sprites/tb-arians.png",
    "images/sprites/ind-manning.png",
    "images/sprites/ind-dungy.png",
    "images/sprites/kc-mahomes.png",
    "images/sprites/kc-reid.png",
    "images/sprites/lal-kobe.png",
    "images/sprites/lal-shaq.png",
    "images/sprites/lal-phil.png"
  ];

  const SPRITE_CREWS = {
    "TB-GRUDEN": [
      {
        key: "tb-sapp",
        name: "Sapp #99",
        role: "player",
        anims: [
          { code: "1", title: "Pre-Snap Hype", hasBall: false, mood: "idle" },
          { code: "2", title: "Bulldozer Sack", hasBall: false, mood: "action" },
          { code: "3", title: "Sack Celebration", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Belly-Rub Dance", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "tb-gruden",
        name: "Gruden",
        role: "coach",
        anims: [
          { code: "A", title: "Clipboard Call", hasBall: false, mood: "idle" },
          { code: "B", title: "Chucky Blowup", hasBall: false, mood: "mad" },
          { code: "C", title: "Clipboard Flail", hasBall: false, mood: "mad" },
          { code: "D", title: "Victory Leap", hasBall: false, mood: "celebrate" }
        ]
      }
    ],
    "TB-BRADY": [
      {
        key: "tb-brady",
        name: "Brady #12",
        role: "player",
        anims: [
          { code: "1", title: "Pocket Bounce", hasBall: true, mood: "idle" },
          { code: "2", title: "Deep Spiral", hasBall: true, mood: "action" },
          { code: "3", title: "LFG Fist Pump", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Boat Trophy Toss", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "tb-arians",
        name: "Arians",
        role: "coach",
        anims: [
          { code: "A", title: "Kangol Scowl", hasBall: false, mood: "idle" },
          { code: "B", title: "Headset Call", hasBall: false, mood: "action" },
          { code: "C", title: "Hands-Up Disbelief", hasBall: false, mood: "mad" },
          { code: "D", title: "Biscuit Dance", hasBall: false, mood: "celebrate" }
        ]
      }
    ],
    "IND-MANNING": [
      {
        key: "ind-manning",
        name: "Manning #18",
        role: "player",
        anims: [
          { code: "1", title: "Omaha Audible", hasBall: false, mood: "idle" },
          { code: "2", title: "Laser Pass", hasBall: true, mood: "action" },
          { code: "3", title: "Double Fist Pump", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Lombardi Hoist", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "ind-dungy",
        name: "Dungy",
        role: "coach",
        anims: [
          { code: "A", title: "Composed Stance", hasBall: false, mood: "idle" },
          { code: "B", title: "Headset Call", hasBall: false, mood: "action" },
          { code: "C", title: "Sideline Applause", hasBall: false, mood: "celebrate" },
          { code: "D", title: "Trophy Celebration", hasBall: false, mood: "celebrate" }
        ]
      }
    ],
    "KC-MAHOMES": [
      {
        key: "kc-mahomes",
        name: "Mahomes #15",
        role: "player",
        anims: [
          { code: "1", title: "Pocket Scramble", hasBall: true, mood: "idle" },
          { code: "2", title: "No-Look Sidearm", hasBall: true, mood: "action" },
          { code: "3", title: "First-Down Pump", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Lombardi Hoist", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "kc-reid",
        name: "Andy Reid",
        role: "coach",
        anims: [
          { code: "A", title: "Play-Sheet Read", hasBall: false, mood: "idle" },
          { code: "B", title: "Headset Call", hasBall: false, mood: "action" },
          { code: "C", title: "Arms-Up Reaction", hasBall: false, mood: "mad" },
          { code: "D", title: "Cheeseburger Dance", hasBall: false, mood: "celebrate" }
        ]
      }
    ],
    "LAL-2000S": [
      {
        key: "lal-kobe",
        name: "Kobe #8",
        role: "player",
        anims: [
          { code: "1", title: "Crossover Dribble", hasBall: true, mood: "action" },
          { code: "2", title: "Fadeaway Jumper", hasBall: true, mood: "action" },
          { code: "3", title: "Mamba Stance", hasBall: false, mood: "idle" },
          { code: "4", title: "Championship Roar", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "lal-shaq",
        name: "Shaq #34",
        role: "player",
        anims: [
          { code: "1", title: "Power Post-Up", hasBall: true, mood: "action" },
          { code: "2", title: "Monster Dunk", hasBall: true, mood: "action" },
          { code: "3", title: "Superman Flex", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Shaq Shimmy", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "lal-phil",
        name: "Phil",
        role: "coach",
        anims: [
          { code: "A", title: "Zen Stance", hasBall: false, mood: "idle" },
          { code: "B", title: "Sideline Whistle", hasBall: false, mood: "mad" },
          { code: "C", title: "Triangle Board", hasBall: false, mood: "action" },
          { code: "D", title: "Three-Peat Cheer", hasBall: false, mood: "celebrate" }
        ]
      }
    ],
    "HARD-MODE": [
      {
        key: "kc-mahomes",
        name: "Mahomes #15",
        role: "player",
        anims: [
          { code: "1", title: "Pocket Scramble", hasBall: false, mood: "idle" },
          { code: "2", title: "No-Look Sidearm", hasBall: false, mood: "action" },
          { code: "3", title: "First-Down Pump", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Lombardi Hoist", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "tb-brady",
        name: "Brady #12",
        role: "player",
        anims: [
          { code: "1", title: "Pocket Bounce", hasBall: false, mood: "idle" },
          { code: "2", title: "Deep Spiral", hasBall: false, mood: "action" },
          { code: "3", title: "LFG Fist Pump", hasBall: false, mood: "celebrate" },
          { code: "4", title: "Boat Trophy Toss", hasBall: false, mood: "celebrate" }
        ]
      },
      {
        key: "lal-kobe",
        name: "Kobe #8",
        role: "player",
        anims: [
          { code: "1", title: "Crossover Dribble", hasBall: true, mood: "action" },
          { code: "2", title: "Fadeaway Jumper", hasBall: true, mood: "action" },
          { code: "3", title: "Mamba Stance", hasBall: false, mood: "idle" },
          { code: "4", title: "Championship Roar", hasBall: false, mood: "celebrate" }
        ]
      }
    ]
  };

  // Hub card showcase row presets (Lakers guaranteed 1 ball max: Kobe 0 + Shaq 2 + Phil 0)
  const HUB_CREW_PRESETS = {
    "TB-GRUDEN": [0, 0],
    "TB-BRADY": [1, 1],
    "IND-MANNING": [0, 1],
    "KC-MAHOMES": [1, 3],
    "LAL-2000S": [0, 2, 0],
    "HARD-MODE": [3, 3, 3]
  };

  // Curated iconic keyframe (0-7) per character & row when sprites are static during trivia
  const STATIC_KEYFRAMES = {
    "tb-sapp":     [0, 5, 3, 3],
    "tb-gruden":   [3, 4, 3, 4],
    "tb-brady":    [0, 5, 3, 4],
    "tb-arians":   [0, 4, 3, 4],
    "ind-manning": [3, 5, 3, 6],
    "ind-dungy":   [0, 4, 2, 4],
    "kc-mahomes":  [3, 5, 5, 6],
    "kc-reid":     [0, 4, 3, 4],
    "lal-kobe":    [2, 4, 3, 3],
    "lal-shaq":    [0, 4, 4, 4],
    "lal-phil":    [0, 3, 4, 3]
  };

  function isValidCrewRows(crew, rows) {
    if (!Array.isArray(crew) || !Array.isArray(rows) || crew.length !== rows.length) {
      return false;
    }
    let ballHolders = 0;
    for (let i = 0; i < crew.length; i++) {
      const anim = crew[i].anims[rows[i]];
      if (!anim) return false;
      if (crew[i].role === "player" && anim.hasBall) {
        ballHolders += 1;
      }
    }
    // Strict no-double-ball rule: at most ONE player may have a ball at the same time
    return ballHolders <= 1;
  }

  function getAllValidCombos(crew) {
    const combos = [];
    function build(idx, current) {
      if (idx === crew.length) {
        if (isValidCrewRows(crew, current)) {
          combos.push(current.slice());
        }
        return;
      }
      for (let r = 0; r < crew[idx].anims.length; r++) {
        current.push(r);
        build(idx + 1, current);
        current.pop();
      }
    }
    build(0, []);
    return combos;
  }

  function pickCrewRows(eraId, context = "question", prevRows = null) {
    const crew = SPRITE_CREWS[eraId] || SPRITE_CREWS["TB-GRUDEN"];
    const allValid = getAllValidCombos(crew);

    let candidates = allValid;

    if (context === "correct" || context === "results-pass") {
      // Celebrations! For Lakers, allows (ball dunk/fadeaway + teammate celebrate) OR (double no-ball celebrate), never double-ball
      candidates = allValid.filter((rows) => {
        const coachIdx = crew.findIndex((a) => a.role === "coach");
        const coachOk = coachIdx === -1 || crew[coachIdx].anims[rows[coachIdx]].mood === "celebrate";
        if (!coachOk) return false;
        const playerIdxs = crew.map((a, i) => (a.role === "player" ? i : -1)).filter((i) => i >= 0);
        if (playerIdxs.length === 1) {
          return crew[playerIdxs[0]].anims[rows[playerIdxs[0]]].mood === "celebrate";
        }
        // Multi-player (Lakers or Hard Mode): at least one celebrating, and no one stuck in passive idle
        const anyCelebrate = playerIdxs.some((i) => crew[i].anims[rows[i]].mood === "celebrate");
        const noPassiveIdle = playerIdxs.every((i) => crew[i].anims[rows[i]].mood !== "idle");
        return anyCelebrate && noPassiveIdle;
      });
    } else if (context === "wrong" || context === "results-fail") {
      // Sideline blowup / disbelief / whistle reaction
      candidates = allValid.filter((rows) => {
        const coachIdx = crew.findIndex((a) => a.role === "coach");
        const coachMood = coachIdx >= 0 ? crew[coachIdx].anims[rows[coachIdx]].mood : "idle";
        const hasMad = coachIdx >= 0 && crew[coachIdx].anims.some((a) => a.mood === "mad");
        const coachOk = coachIdx === -1 || (hasMad ? coachMood === "mad" : coachMood === "idle");
        if (!coachOk) return false;
        const playerIdxs = crew.map((a, i) => (a.role === "player" ? i : -1)).filter((i) => i >= 0);
        return playerIdxs.every((i) => crew[i].anims[rows[i]].mood !== "celebrate");
      });
    } else if (context === "double-dip") {
      // Tense coach call / whistle while player stays locked in
      candidates = allValid.filter((rows) => {
        const coachIdx = crew.findIndex((a) => a.role === "coach");
        const coachMood = coachIdx >= 0 ? crew[coachIdx].anims[rows[coachIdx]].mood : "action";
        const coachOk = coachIdx === -1 || coachMood === "mad" || coachMood === "action";
        return coachOk;
      });
    }

    if (!candidates.length) candidates = allValid;

    // Avoid repeating the exact same combo on consecutive rolls when alternatives exist
    if (prevRows && candidates.length > 1) {
      const prevKey = prevRows.join(",");
      const nonRepeat = candidates.filter((r) => r.join(",") !== prevKey);
      if (nonRepeat.length) candidates = nonRepeat;
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function resolveEraIdForQuestion(q, fallbackMode) {
    if (q) {
      const matched = STANDARD_MODES.find((m) => m.team === q.team && m.decade === q.decade);
      if (matched) return matched.id;
    }
    if (fallbackMode && SPRITE_CREWS[fallbackMode.id]) {
      return fallbackMode.id;
    }
    return "TB-GRUDEN";
  }

  let activeGameSpriteState = {
    eraId: "TB-GRUDEN",
    rows: [0, 0]
  };

  function formatCrewCaption(crew, rows) {
    return crew
      .map((actor, i) => `${actor.name}: ${actor.anims[rows[i]].title}`)
      .join("  •  ");
  }

  function buildSpriteCrewNodes(container, eraId, rows, sizeVariant) {
    const crew = SPRITE_CREWS[eraId] || SPRITE_CREWS["TB-GRUDEN"];
    const safeRows = isValidCrewRows(crew, rows) ? rows : pickCrewRows(eraId, "question");
    const isTrio = crew.length >= 3;

    container.textContent = "";
    container.classList.toggle("is-trio", isTrio);

    const sizeClass =
      sizeVariant === "sm"
        ? (isTrio ? "chibi-sm-trio" : "chibi-sm")
        : sizeVariant === "xl"
          ? (isTrio ? "chibi-xl-trio" : "chibi-xl")
          : (isTrio ? "chibi-lg-trio" : "chibi-lg");

    crew.forEach((actor, idx) => {
      const row = safeRows[idx] || 0;
      const actorTeam = (actor.key.split("-")[0] || "tb").toUpperCase();
      const sprite = document.createElement("div");
      sprite.className = `chibi-sprite ${sizeClass} sprite-${actor.key}`;
      sprite.setAttribute("data-actor-team", actorTeam);
      const keyFrames = STATIC_KEYFRAMES[actor.key];
      const staticFrame = keyFrames && Number.isInteger(keyFrames[row]) ? keyFrames[row] : 0;
      sprite.dataset.spriteRow = String(row);
      sprite.dataset.spriteFrameOffset = String((idx * 2) % 8);
      sprite.dataset.staticFrame = String(staticFrame);
      sprite.title = `${actor.name} - ${actor.anims[row].title}`;

      if (sizeVariant === "sm") {
        container.appendChild(sprite);
      } else {
        const slot = document.createElement("div");
        slot.className = "sprite-actor-slot";
        slot.setAttribute("data-actor-team", actorTeam);
        slot.appendChild(sprite);
        container.appendChild(slot);
      }
    });

    if (spriteAnimator) {
      spriteAnimator.syncNow();
    }
    return { crew, rows: safeRows };
  }

  function renderGameSidelineCrew(eraId, context = "question", resetPhase = true) {
    if (!el.qSpriteCrew) return;
    const prevRows = activeGameSpriteState.eraId === eraId ? activeGameSpriteState.rows : null;
    const chosenRows = pickCrewRows(eraId, context, prevRows);
    activeGameSpriteState = { eraId, rows: chosenRows };

    const { crew, rows } = buildSpriteCrewNodes(el.qSpriteCrew, eraId, chosenRows, "lg");
    if (el.qSpriteCaption) {
      el.qSpriteCaption.textContent = formatCrewCaption(crew, rows);
    }
    if (resetPhase && spriteAnimator) {
      spriteAnimator.resetStagePhase();
    }
  }

  function renderResultsSidelineCrew(eraId, passed) {
    if (!el.resultsSpriteCrew) return;
    const ctx = passed ? "results-pass" : "results-fail";
    const chosenRows = pickCrewRows(eraId, ctx);
    buildSpriteCrewNodes(el.resultsSpriteCrew, eraId, chosenRows, "xl");
  }

  // Shared 8-frame requestAnimationFrame Sprite Ticker (zero CSS calc/keyframe quirks on iOS)
  let spriteAnimator = null;

  function createSpriteAnimator() {
    const FRAMES = 8;
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let globalFrame = 0;
    let stageFrame = 0;
    let lastTick = performance.now();

    function getSpriteFrameSize(node) {
      const w = node.clientWidth || node.offsetWidth;
      if (w > 0) return w;
      const rect = node.getBoundingClientRect();
      if (rect && rect.width > 0) return Math.round(rect.width);
      const cssVar = parseFloat(window.getComputedStyle(node).getPropertyValue("--s"));
      return Number.isFinite(cssVar) && cssVar > 0 ? cssVar : 50;
    }

    function applyToSprites(root) {
      if (!root) return;
      const nodes = root.querySelectorAll(".chibi-sprite");
      nodes.forEach((node) => {
        const size = getSpriteFrameSize(node);
        const row = Number(node.dataset.spriteRow || 0);
        const offset = Number(node.dataset.spriteFrameOffset || 0);
        const isTriviaScreen = Boolean(node.closest("#screen-game"));
        const staticFrame = Number(node.dataset.staticFrame || 0);
        // Keep sprites strictly static during trivia; animate on Hub & Results screens
        const f = isTriviaScreen
          ? staticFrame
          : prefersReduced
            ? staticFrame
            : (globalFrame + offset) % FRAMES;
        const posX = `${-(f * size)}px`;
        const posY = `${-(row * size)}px`;
        node.style.backgroundPositionX = posX;
        node.style.backgroundPositionY = posY;
        node.style.backgroundPosition = `${posX} ${posY}`;
      });
    }

    function syncNow() {
      const activeScreen = document.querySelector(".screen.active");
      applyToSprites(activeScreen);
      if (el.modalLocker && !el.modalLocker.classList.contains("hidden")) {
        applyToSprites(el.modalLocker);
      }
    }

    function resetStagePhase() {
      stageFrame = 0;
      applyToSprites(el.qSpriteCrew);
    }

    function tick(now) {
      if (document.hidden) {
        lastTick = now;
        window.requestAnimationFrame(tick);
        return;
      }
      const lightsState = document.body.getAttribute("data-lights-state");
      const lockerFireOn = Boolean(
        lockerState.firePreview &&
        el.modalLocker &&
        !el.modalLocker.classList.contains("hidden")
      );
      const fps = (save.onFire || lockerFireOn) ? 13.5 : lightsState === "heating" ? 11.5 : 9.0;
      const stepMs = 1000 / fps;

      if (now - lastTick >= stepMs) {
        lastTick = now;
        if (!prefersReduced) {
          globalFrame = (globalFrame + 1) % FRAMES;
          stageFrame = (stageFrame + 1) % FRAMES;
        }
        syncNow();
      }
      window.requestAnimationFrame(tick);
    }

    // Quietly preload all 11 transparent sprite sheets in background
    SPRITE_ASSETS.forEach((src) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
    });

    window.addEventListener("resize", syncNow, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(syncNow, 120), { passive: true });
    window.addEventListener("pageshow", syncNow, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        lastTick = performance.now();
        syncNow();
      }
    });
    window.requestAnimationFrame(tick);
    setTimeout(syncNow, 80);

    return { syncNow, resetStagePhase };
  }

  function initSpriteAnimator() {
    spriteAnimator = createSpriteAnimator();
  }

  function getThemeForMode(mode) {
    if (!mode || mode.pool === "hard") return "hard";
    return TEAM_THEME_MAP[mode.team] || "xmas";
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function cloneAndShuffleOptions(q) {
    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.answerIndex
    }));
    const mixed = shuffleArray(indexed);
    return {
      ...q,
      options: mixed.map((item) => item.text),
      answerIndex: mixed.findIndex((item) => item.isCorrect)
    };
  }

  function buildAntiRepeatDeck(mode, pool) {
    const seenList = Array.isArray(save.seenByMode[mode.id]) ? save.seenByMode[mode.id] : [];
    const seenSet = new Set(seenList);
    const unseen = shuffleArray(pool.filter((q) => !seenSet.has(q.id)));
    const seen = shuffleArray(pool.filter((q) => seenSet.has(q.id)));

    // Put unseen questions first so back-to-back runs minimize repeats; reset seen history once exhausted
    const ordered = unseen.concat(seen);
    return ordered.map(cloneAndShuffleOptions);
  }

  function markQuestionSeen(modeId, qId, poolSize) {
    if (!qId) return;
    if (!save.seenByMode || typeof save.seenByMode !== "object") {
      save.seenByMode = {};
    }
    const list = Array.isArray(save.seenByMode[modeId]) ? save.seenByMode[modeId].slice() : [];
    if (!list.includes(qId)) {
      list.push(qId);
    }
    // Keep up to (poolSize - 5) recent IDs so the pool cycles naturally once exhausted
    const cap = Math.max(10, poolSize - 5);
    save.seenByMode[modeId] = list.length >= poolSize ? list.slice(-Math.min(CONFIG.questionsPerRun, cap)) : list;
  }

  function validateQuestionBank() {
    const all = getAllQuestions();
    if (!all.length) {
      console.warn("[Trivia Vault] window.TRIVIA_BANK is empty. Check data/questions.js.");
      return;
    }
    const counts = {};
    for (const mode of MODES) {
      counts[mode.id] = getPoolForMode(mode).length;
    }
    console.info(`[Kristin's Trivia Vault] Loaded ${all.length} total questions:`, counts);
  }

  // =========================================================================
  // 6. UNLOCK & PROGRESSION LOGIC (All 5 Eras Unlocked Immediately!)
  // =========================================================================
  function getBestScore(modeId) {
    return Number(save.bestScores[modeId] || 0);
  }

  function isModeCleared(modeId) {
    return getBestScore(modeId) >= CONFIG.passScore;
  }

  function getClearedStandardCount() {
    return STANDARD_MODES.filter((m) => isModeCleared(m.id)).length;
  }

  function isModeUnlocked(modeId) {
    if (save.devUnlocked) return true;
    const mode = MODES.find((m) => m.id === modeId);
    if (!mode) return false;

    if (mode.pool === "hard") {
      return getClearedStandardCount() === STANDARD_MODES.length;
    }

    // All 5 Standard eras are unlocked right out of the gate!
    return true;
  }

  function getNextModeInTrack(mode) {
    if (mode.pool === "hard") return null;
    // Prefer the next uncleared standard era so Kristin can work toward Hard Mode seamlessly
    const idx = STANDARD_MODES.findIndex((m) => m.id === mode.id);
    for (let offset = 1; offset < STANDARD_MODES.length; offset++) {
      const candidate = STANDARD_MODES[(idx + offset) % STANDARD_MODES.length];
      if (!isModeCleared(candidate.id)) {
        return candidate;
      }
    }
    // All 5 cleared — point straight to Hard Mode!
    if (isModeUnlocked("HARD-MODE")) {
      return MODES.find((m) => m.id === "HARD-MODE");
    }
    return STANDARD_MODES[(idx + 1) % STANDARD_MODES.length];
  }

  // =========================================================================
  // 6b. ERA-SPECIFIC ONE-LINERS & MID-ROUND AUTO-SAVE HELPERS
  // =========================================================================
  const ERA_QUIPS = {
    "TB-GRUDEN": {
      correct: [
        "Tampa 2 locked it down!",
        "Alstott up the gut - automatic!",
        "Cue the Warren Sapp belly-rub dance!",
        "Fire the cannons at Raymond James!",
        "Spider 2 Y Banana worked to perfection!"
      ],
      wrong: [
        "Gruden is doing the full Chucky scowl on the sideline.",
        "Spider 2 Y Banana did NOT work there.",
        "Monte Kiffin is shaking his head.",
        "Flag on the play - false start in Tampa."
      ]
    },
    "TB-BRADY": {
      correct: [
        "No risk it, no biscuit!",
        "Tossing the Lombardi across the river!",
        "Playoff Lenny approves.",
        "Vintage Brady surgical drive!"
      ],
      wrong: [
        "Arians just threw his red Kangol hat.",
        "Brady's holding up four fingers on that one.",
        "Dropped right at the boat parade.",
        "Tough break - even Gronk couldn't haul that in."
      ]
    },
    "IND-MANNING": {
      correct: [
        "OMAHA! Audited straight into the end zone!",
        "Manning to Harrison, pure clockwork.",
        "Coach Dungy gives the calm sideline nod.",
        "Peyton called that audible ten seconds ago!"
      ],
      wrong: [
        "Jim Mora: 'PLAYOFFS?!'",
        "Hooked it wide right like Vanderjagt.",
        "Peyton is furiously waving at the line of scrimmage.",
        "Delay of game in the RCA Dome."
      ]
    },
    "KC-MAHOMES": {
      correct: [
        "Andy Reid just ordered a victory cheeseburger!",
        "No-look sidearm laser!",
        "Jet Chip Wasp connects!",
        "13 seconds is plenty of time for that!"
      ],
      wrong: [
        "Andy Reid is squinting hard at the Waffle House play sheet.",
        "Bounced off the facemask at Arrowhead.",
        "Not quite 13-seconds magic on that one.",
        "Even Travis Kelce couldn't improvise out of that."
      ]
    },
    "LAL-2000S": {
      correct: [
        "Mamba Mentality - nothing but net!",
        "Shaq just rattled the whole rim at Staples Center!",
        "0.4 seconds on the clock - pure cash!",
        "Big Shot Rob energy right there!",
        "Phil Jackson stays zen on the bench."
      ],
      wrong: [
        "Phil Jackson didn't even call a timeout for that.",
        "Shaq at the free-throw line energy.",
        "Brick off the Staples Center rim.",
        "Jack Nicholson just squinted from courtside."
      ]
    }
  };

  function getEraQuip(eraId, isCorrect) {
    const bucket = ERA_QUIPS[eraId] || ERA_QUIPS["TB-GRUDEN"];
    const list = isCorrect ? bucket.correct : bucket.wrong;
    return list[Math.floor(Math.random() * list.length)];
  }

  function createEmptyTeamStats() {
    return {
      TB: { correct: 0, total: 0 },
      IND: { correct: 0, total: 0 },
      KC: { correct: 0, total: 0 },
      LAL: { correct: 0, total: 0 }
    };
  }

  function persistActiveRun() {
    if (!activeRun) return;
    try {
      const payload = {
        modeId: activeRun.mode.id,
        poolSize: activeRun.poolSize,
        questions: activeRun.questions,
        swapDeck: activeRun.swapDeck,
        currentIndex: activeRun.currentIndex,
        score: activeRun.score,
        correctCount: activeRun.correctCount,
        streak: activeRun.streak,
        maxStreak: activeRun.maxStreak,
        clinchedToastShown: activeRun.clinchedToastShown,
        hailMaryHits: activeRun.hailMaryHits,
        outcomeIcons: activeRun.outcomeIcons,
        dotStates: activeRun.dotStates,
        teamStats: activeRun.teamStats,
        missed: activeRun.missed,
        lifelines: activeRun.lifelines,
        qState: {
          resolved: activeRun.qState.resolved,
          eliminatedIndices: Array.from(activeRun.qState.eliminatedIndices || []),
          doubleDipArmed: activeRun.qState.doubleDipArmed,
          doubleDipUsedFirstTry: activeRun.qState.doubleDipUsedFirstTry,
          hailMaryArmed: activeRun.qState.hailMaryArmed
        },
        savedAt: Date.now()
      };
      window.localStorage.setItem(CONFIG.activeRunKey, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  function clearSavedActiveRun() {
    try {
      window.localStorage.removeItem(CONFIG.activeRunKey);
    } catch {
      // Ignore storage errors
    }
  }

  function loadSavedActiveRun() {
    try {
      const raw = window.localStorage.getItem(CONFIG.activeRunKey);
      if (!raw) return null;
      const p = JSON.parse(raw);
      if (!p || typeof p !== "object" || !Array.isArray(p.questions) || p.questions.length === 0) {
        return null;
      }
      const mode = MODES.find((m) => m.id === p.modeId);
      if (!mode) return null;
      const idx = Math.max(0, Math.min(p.questions.length - 1, Number(p.currentIndex) || 0));
      return {
        mode,
        poolSize: Number(p.poolSize) || p.questions.length,
        questions: p.questions,
        swapDeck: Array.isArray(p.swapDeck) ? p.swapDeck : [],
        currentIndex: idx,
        score: Number(p.score) || 0,
        correctCount: Number(p.correctCount) || 0,
        streak: Number(p.streak) || 0,
        maxStreak: Number(p.maxStreak) || 0,
        clinchedToastShown: Boolean(p.clinchedToastShown),
        hailMaryHits: Number(p.hailMaryHits) || 0,
        outcomeIcons: Array.isArray(p.outcomeIcons) ? p.outcomeIcons : [],
        dotStates: Array.isArray(p.dotStates) ? p.dotStates : new Array(p.questions.length).fill("pending"),
        teamStats: p.teamStats && typeof p.teamStats === "object" ? p.teamStats : createEmptyTeamStats(),
        missed: Array.isArray(p.missed) ? p.missed : [],
        lifelines: p.lifelines && typeof p.lifelines === "object"
          ? {
              fifty: Boolean(p.lifelines.fifty),
              doubleDip: Boolean(p.lifelines.doubleDip),
              swap: Boolean(p.lifelines.swap),
              hailMary: Boolean(p.lifelines.hailMary)
            }
          : { fifty: false, doubleDip: false, swap: false, hailMary: false },
        qState: {
          resolved: Boolean(p.qState && p.qState.resolved),
          eliminatedIndices: new Set(Array.isArray(p.qState && p.qState.eliminatedIndices) ? p.qState.eliminatedIndices : []),
          doubleDipArmed: Boolean(p.qState && p.qState.doubleDipArmed),
          doubleDipUsedFirstTry: Boolean(p.qState && p.qState.doubleDipUsedFirstTry),
          hailMaryArmed: Boolean(p.qState && p.qState.hailMaryArmed)
        }
      };
    } catch {
      return null;
    }
  }

  // =========================================================================
  // 7. SOUND EFFECTS (Zero-asset Web Audio API + NBA Jam Streak Clips)
  // =========================================================================
  function playTone(freqs, duration = 0.14, type = "sine", forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;
      freqs.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.08, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + duration);
      });
    } catch {
      // Ignore audio errors
    }
  }

  function playFootballCorrectSound(isHailMary = false, forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;

      // Short crisp referee whistle chirp (FM vibrato around 2.65 kHz)
      const whistle = audioCtx.createOscillator();
      const lfo = audioCtx.createOscillator();
      const lfoGain = audioCtx.createGain();
      const wGain = audioCtx.createGain();
      whistle.type = "sine";
      whistle.frequency.setValueAtTime(2650, now);
      lfo.frequency.setValueAtTime(36, now);
      lfoGain.gain.setValueAtTime(95, now);
      lfo.connect(lfoGain);
      lfoGain.connect(whistle.frequency);
      wGain.gain.setValueAtTime(0.001, now);
      wGain.gain.linearRampToValueAtTime(0.045, now + 0.015);
      wGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      whistle.connect(wGain);
      wGain.connect(audioCtx.destination);
      whistle.start(now);
      lfo.start(now);
      whistle.stop(now + 0.13);
      lfo.stop(now + 0.13);

      // Punchy stadium brass triad chord
      const chord = isHailMary ? [261.63, 329.63, 392.0, 523.25] : [293.66, 369.99, 440.0];
      const dur = isHailMary ? 0.34 : 0.22;
      chord.forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        const g = audioCtx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now + 0.06 + idx * 0.03);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1450, now + 0.06);
        g.gain.setValueAtTime(0.038, now + 0.06 + idx * 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06 + idx * 0.03 + dur);
        osc.connect(filter);
        filter.connect(g);
        g.connect(audioCtx.destination);
        osc.start(now + 0.06 + idx * 0.03);
        osc.stop(now + 0.08 + idx * 0.03 + dur);
      });
    } catch {
      // Ignore audio errors
    }
  }

  function playBasketballCorrectSound(isHailMary = false, forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;

      // Crisp nylon net "swish" (bandpass noise sweep)
      const swishDur = 0.18;
      const sampleCount = Math.floor(audioCtx.sampleRate * swishDur);
      const buf = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        const env = Math.sin((i / sampleCount) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(3400, now);
      bp.frequency.exponentialRampToValueAtTime(1150, now + swishDur);
      bp.Q.setValueAtTime(1.8, now);
      const ng = audioCtx.createGain();
      ng.gain.setValueAtTime(0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + swishDur);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(audioCtx.destination);
      noise.start(now);
      noise.stop(now + swishDur);

      // Classic bright arena organ riff (C-E-G-C)
      const notes = isHailMary ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
      notes.forEach((f, idx) => {
        const t = now + 0.05 + idx * 0.055;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.065, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    } catch {
      // Ignore audio errors
    }
  }

  function playWaxSealCrackSound(forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;

      // Crisp wax snap + festive chime
      const dur = 0.05;
      const sampleCount = Math.floor(audioCtx.sampleRate * dur);
      const buf = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.2));
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1400, now);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(hp);
      hp.connect(g);
      g.connect(audioCtx.destination);
      src.start(now);
      src.stop(now + dur);

      playTone([587.33, 739.99, 880.0, 1174.66], 0.18, "triangle", forcePlay);
    } catch {
      // Ignore audio errors
    }
  }

  const sfx = {
    correct: (team = "TB") =>
      team === "LAL" ? playBasketballCorrectSound(false) : playFootballCorrectSound(false),
    hailMaryHit: (team = "TB") =>
      team === "LAL" ? playBasketballCorrectSound(true) : playFootballCorrectSound(true),
    correctFootball: (force = false) => playFootballCorrectSound(true, force),
    correctBasketball: (force = false) => playBasketballCorrectSound(true, force),
    sealCrack: (force = false) => playWaxSealCrackSound(force),
    wrong: () => playTone([240, 185], 0.18, "sawtooth"),
    lifeline: () => playTone([440, 587.33], 0.12, "sine"),
    unlock: () => playTone([523.25, 659.25, 783.99, 1046.5], 0.22, "triangle"),
    cheatOn: () => playTone([587.33, 739.99, 880, 1174.66, 1479.98], 0.18, "triangle", true),
    cheatOff: () => playTone([587.33, 440, 329.63], 0.14, "sine", true),
    patriotsOn: () => playTone([392.0, 493.88, 587.33, 783.99, 987.77], 0.17, "triangle", true),
    patriotsOff: () => playTone([783.99, 587.33, 392.0], 0.14, "sine", true),
    fireOff: () => playTone([523.25, 392.0, 293.66], 0.16, "sine", true),
    xmasOn: () => playTone([659.25, 659.25, 659.25, 783.99, 523.25, 587.33, 659.25], 0.14, "triangle", true),
    restore: () => playTone([659.25, 880, 1174.66], 0.14, "triangle"),
    bulbShatter: (forcePlay = false) => playGlassShatterSound(forcePlay)
  };

  function playGlassShatterSound(forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;

      // 3 staggered crisp electric bulb pops (high-pass filtered noise bursts)
      for (let p = 0; p < 3; p++) {
        const start = now + p * 0.085;
        const dur = 0.055;
        const sampleCount = Math.floor(audioCtx.sampleRate * dur);
        const buf = audioCtx.createBuffer(1, sampleCount, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.28));
        }

        const src = audioCtx.createBufferSource();
        src.buffer = buf;

        const filter = audioCtx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1900 + p * 450, start);
        filter.Q.setValueAtTime(1.1, start);

        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.22, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        src.start(start);
        src.stop(start + dur);
      }

      // Cascading high-frequency glass tinkle chimes
      const tinkleFreqs = [2650, 3420, 4180, 2980, 4760, 3890, 5240];
      tinkleFreqs.forEach((freq, idx) => {
        const t = now + 0.03 + idx * 0.042 + Math.random() * 0.015;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.09);

        gain.gain.setValueAtTime(0.045, t);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.095);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.1);
      });
    } catch {
      // Ignore Web Audio errors
    }
  }

  // Preloaded NBA Jam-style streak MP3 clips (relative paths for GitHub Pages)
  const voiceClips = {
    heatingUp: new Audio("audio/hes-heating-up.mp3"),
    onFire: new Audio("audio/hes-on-fire.mp3")
  };
  voiceClips.heatingUp.preload = "auto";
  voiceClips.onFire.preload = "auto";

  function playVoiceClip(key, forcePlay = false) {
    if (!save.soundEnabled && !forcePlay) return;
    const clip = voiceClips[key];
    if (!clip) return;
    try {
      Object.entries(voiceClips).forEach(([k, a]) => {
        if (k !== key && !a.paused) {
          a.pause();
          a.currentTime = 0;
        }
      });
      clip.currentTime = 0;
      const promise = clip.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          // Autoplay blocked if not triggered by user gesture
        });
      }
    } catch {
      // Ignore playback errors
    }
  }

  let audioUnlockedOnGesture = false;
  function unlockMobileAudio() {
    if (audioUnlockedOnGesture) return;
    audioUnlockedOnGesture = true;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === "suspended") audioCtx.resume();
      }
      Object.values(voiceClips).forEach((clip) => {
        try {
          clip.load();
        } catch {
          // Ignore load errors
        }
      });
    } catch {
      // Ignore audio unlock errors
    }
  }

  function syncSoundButtons() {
    const label = save.soundEnabled ? "Sound: ON" : "Sound: OFF";
    const pressed = String(save.soundEnabled);
    if (el.btnSoundToggle) {
      el.btnSoundToggle.textContent = label;
      el.btnSoundToggle.setAttribute("aria-pressed", pressed);
    }
    if (el.btnGameSound) {
      el.btnGameSound.textContent = label;
      el.btnGameSound.setAttribute("aria-pressed", pressed);
    }
  }

  function syncLightsState() {
    let state = "on";
    const shatteringNow = Boolean(xmasLightsEngine && xmasLightsEngine.isShatteringNow());
    if (lightsShattered && !shatteringNow) {
      state = "shattered";
    } else if (isHeatingUp) {
      state = "heating";
    } else if (save.onFire) {
      state = "fire-intact";
    }
    document.body.setAttribute("data-lights-state", state);
  }

  function repairChristmasLights() {
    lightsShattered = false;
    if (xmasLightsEngine) {
      xmasLightsEngine.repairAll();
    }
    syncLightsState();
  }

  function openFirstTimeOnFireModal() {
    if (!el.modalOnFire || !el.btnCloseOnFire) return;
    clearInterval(onFireModalTimer);
    let remaining = 5;
    onFireModalLocked = true;
    el.btnCloseOnFire.disabled = true;
    el.btnCloseOnFire.textContent = `Hold on, read it (${remaining}s)`;
    el.modalOnFire.classList.remove("hidden");

    onFireModalTimer = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        el.btnCloseOnFire.textContent = `Hold on, read it (${remaining}s)`;
      } else {
        clearInterval(onFireModalTimer);
        onFireModalTimer = null;
        onFireModalLocked = false;
        el.btnCloseOnFire.disabled = false;
        el.btnCloseOnFire.textContent = "Alright, let's go";
      }
    }, 1000);
  }

  function closeOnFireModal() {
    if (onFireModalLocked || !el.modalOnFire) return;
    clearInterval(onFireModalTimer);
    onFireModalTimer = null;
    el.modalOnFire.classList.add("hidden");
  }

  function applyOnFireVisuals() {
    const active = Boolean(save.onFire);
    if (active) {
      isHeatingUp = false;
    }
    document.documentElement.classList.toggle("is-on-fire", active);
    document.body.classList.toggle("is-on-fire", active);
    document.body.setAttribute("data-fire-team", save.onFireTeam || "MIX");
    syncLightsState();
    if (active && snowEngine) {
      snowEngine.clearPiles(false);
    }
    syncCheatBadges();
  }

  function setOnFire(enabled, team = null, forceShatterSound = false) {
    const becomingOnFire = Boolean(enabled) && !save.onFire;
    save.onFire = Boolean(enabled);
    if (team) {
      save.onFireTeam = team;
    }
    if (save.onFire) {
      isHeatingUp = false;
    }
    let showFirstTimePopup = false;
    if (becomingOnFire && !save.seenOnFireTutorial) {
      save.seenOnFireTutorial = true;
      showFirstTimePopup = true;
    }
    persistSave();
    applyOnFireVisuals();

    // Pop & shatter the Christmas lights when catching fire!
    if (becomingOnFire && shouldShowChristmasLights() && !lightsShattered && xmasLightsEngine) {
      xmasLightsEngine.triggerShatter(forceShatterSound);
    }

    if (showFirstTimePopup) {
      openFirstTimeOnFireModal();
    }
  }

  function updateGameWatermark(visible, logoTeam = "", sunburstTheme = "") {
    if (!el.gameBgWatermark) return;
    el.gameBgWatermark.classList.toggle("hidden", !visible);
    if (visible) {
      el.gameBgWatermark.setAttribute("data-team", logoTeam || "");
      el.gameBgWatermark.setAttribute("data-sunburst", sunburstTheme || "");
    } else {
      el.gameBgWatermark.setAttribute("data-team", "");
      el.gameBgWatermark.setAttribute("data-sunburst", "");
    }
  }

  // =========================================================================
  // 8. SCREEN NAVIGATION & RENDERING
  // =========================================================================
  function showScreen(name, theme = "xmas") {
    Object.entries(el.screens).forEach(([key, node]) => {
      node.classList.toggle("active", key === name);
    });
    document.documentElement.setAttribute("data-theme", theme);
    document.body.setAttribute("data-theme", theme);
    if (name !== "game" && name !== "results") {
      updateGameWatermark(false);
      // Fresh intact Christmas lights come back on the Main Menu / Card after a round
      if (lightsShattered) {
        repairChristmasLights();
      }
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (snowEngine) {
      snowEngine.clearPiles(false);
    }
    if (xmasLightsEngine) {
      window.requestAnimationFrame(() => xmasLightsEngine.refresh());
    }
    if (questionBulbsEngine) {
      window.requestAnimationFrame(() => questionBulbsEngine.refresh());
    }
    if (spriteAnimator) {
      window.requestAnimationFrame(() => spriteAnimator.syncNow());
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add("hidden");
    }, 2800);
  }

  // --- Card Setup ---
  function initCard() {
    el.cardTo.textContent = CONFIG.greeting;
    el.cardMessage.textContent = "";
    CONFIG.messageParagraphs.forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      el.cardMessage.appendChild(p);
    });
    el.cardFrom.textContent = CONFIG.signature;

    if (CONFIG.coverImagePath) {
      el.cardCoverImg.src = CONFIG.coverImagePath;
      el.cardCoverImg.classList.remove("hidden");
    }

    if (el.championNoteBody) {
      el.championNoteBody.textContent = "";
      CONFIG.championNoteParagraphs.forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        el.championNoteBody.appendChild(p);
      });
    }
    if (el.championNoteSig) {
      el.championNoteSig.textContent = CONFIG.signature;
    }
  }

  function resetCardCoverVisuals(shimmer = false) {
    cardOpening = false;
    el.cardFront.classList.remove("hidden", "is-folding-out");
    el.cardInside.classList.add("hidden");
    el.cardInside.classList.remove("is-unfolding");
    if (el.btnOpenCard) {
      el.btnOpenCard.classList.remove("is-cracking", "is-shimmer");
      if (shimmer) {
        void el.btnOpenCard.offsetWidth;
        el.btnOpenCard.classList.add("is-shimmer");
      }
    }
  }

  function triggerCardBookOpen() {
    if (cardOpening) return;
    cardOpening = true;
    unlockMobileAudio();
    sfx.sealCrack();
    if (el.btnOpenCard) {
      el.btnOpenCard.classList.remove("is-shimmer");
      el.btnOpenCard.classList.add("is-cracking");
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      el.cardFront.classList.add("hidden");
      el.cardInside.classList.remove("hidden");
      cardOpening = false;
      if (xmasLightsEngine) window.requestAnimationFrame(() => xmasLightsEngine.refresh());
      return;
    }

    setTimeout(() => {
      el.cardFront.classList.add("is-folding-out");
    }, 150);

    setTimeout(() => {
      el.cardFront.classList.add("hidden");
      el.cardFront.classList.remove("is-folding-out");
      el.cardInside.classList.remove("hidden", "is-unfolding");
      void el.cardInside.offsetWidth;
      el.cardInside.classList.add("is-unfolding");
      cardOpening = false;
      if (xmasLightsEngine) {
        window.requestAnimationFrame(() => xmasLightsEngine.refresh());
      }
    }, 520);
  }

  function openChampionNoteModal(withConfetti = true) {
    if (!el.modalChampion) return;
    el.modalChampion.classList.remove("hidden");
    sfx.unlock();
    if (withConfetti) launchConfetti();
  }

  function closeChampionNoteModal() {
    if (!el.modalChampion) return;
    el.modalChampion.classList.add("hidden");
  }

  // --- Sideline Locker Room (Unlockable Sprite Gallery) ---
  function isLockerEraUnlocked(eraId) {
    return cheatLockerUnlock || save.devUnlocked || isModeCleared(eraId);
  }

  function renderLockerRoom() {
    if (!el.modalLocker) return;
    const eras = STANDARD_MODES;
    if (!eras.some((m) => m.id === lockerState.eraId)) {
      lockerState.eraId = eras[0].id;
    }

    el.lockerEraTabs.textContent = "";
    eras.forEach((m) => {
      const unlocked = isLockerEraUnlocked(m.id);
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "locker-tab" + (m.id === lockerState.eraId ? " active" : "") + (unlocked ? "" : " is-locked");
      tab.textContent = (unlocked ? "" : "🔒 ") + m.label;
      tab.addEventListener("click", () => {
        lockerState.eraId = m.id;
        lockerState.rows = (HUB_CREW_PRESETS[m.id] || pickCrewRows(m.id, "question")).slice();
        renderLockerRoom();
      });
      el.lockerEraTabs.appendChild(tab);
    });

    const activeMode = eras.find((m) => m.id === lockerState.eraId) || eras[0];
    const unlocked = isLockerEraUnlocked(activeMode.id);
    el.lockerLockedView.classList.toggle("hidden", unlocked);
    el.lockerStageView.classList.toggle("hidden", !unlocked);

    if (!unlocked) {
      el.lockerLockedMsg.textContent = `Score ${CONFIG.passScore}+ in ${activeMode.label} to unlock its full animated sideline crew.`;
      return;
    }

    const crew = SPRITE_CREWS[activeMode.id];
    if (!isValidCrewRows(crew, lockerState.rows)) {
      lockerState.rows = (HUB_CREW_PRESETS[activeMode.id] || pickCrewRows(activeMode.id, "question")).slice();
    }

    el.lockerStageEra.textContent = activeMode.label;
    el.lockerRulePill.classList.toggle("hidden", activeMode.id !== "LAL-2000S");
    const firePreviewActive = Boolean(lockerState.firePreview);
    if (el.lockerCrewStage) {
      el.lockerCrewStage.classList.toggle("is-fire-preview", firePreviewActive);
    }
    if (el.btnLockerFire) {
      el.btnLockerFire.classList.toggle("active", firePreviewActive);
      el.btnLockerFire.setAttribute("aria-pressed", String(firePreviewActive));
      el.btnLockerFire.textContent = firePreviewActive ? "Fire Glow: ON" : "Fire Glow: OFF";
    }

    buildSpriteCrewNodes(el.lockerCrewStage, activeMode.id, lockerState.rows, "xl");
    el.lockerCaption.textContent = formatCrewCaption(crew, lockerState.rows);

    el.lockerControls.textContent = "";
    crew.forEach((actor, actorIdx) => {
      const group = document.createElement("div");
      group.className = "locker-actor-group";

      const lbl = document.createElement("div");
      lbl.className = "locker-actor-label";
      lbl.textContent = actor.name;
      group.appendChild(lbl);

      const grid = document.createElement("div");
      grid.className = "locker-anim-grid";

      actor.anims.forEach((anim, rowIdx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "locker-anim-btn" + (lockerState.rows[actorIdx] === rowIdx ? " active" : "");

        const leftTxt = document.createElement("span");
        leftTxt.textContent = anim.title;
        b.appendChild(leftTxt);

        if (activeMode.id === "LAL-2000S" && actor.role === "player") {
          const tag = document.createElement("span");
          tag.className = "locker-ball-tag";
          tag.textContent = anim.hasBall ? "🏀" : "No Ball";
          b.appendChild(tag);
        }

        b.addEventListener("click", () => {
          const nextRows = lockerState.rows.slice();
          nextRows[actorIdx] = rowIdx;
          // Enforce strict Lakers No-Double-Ball rule automatically!
          if (!isValidCrewRows(crew, nextRows)) {
            for (let other = 0; other < crew.length; other++) {
              if (other !== actorIdx && crew[other].role === "player" && crew[other].anims[nextRows[other]].hasBall) {
                const noBallIdx = crew[other].anims.findIndex((a) => !a.hasBall);
                if (noBallIdx >= 0) nextRows[other] = noBallIdx;
              }
            }
            showToast("1 Ball Max: teammate swapped to an off-ball pose!");
          }
          lockerState.rows = nextRows;
          sfx.lifeline();
          renderLockerRoom();
        });

        grid.appendChild(b);
      });

      group.appendChild(grid);
      el.lockerControls.appendChild(group);
    });

    if (spriteAnimator) {
      spriteAnimator.syncNow();
    }
  }

  function openLockerRoom(preferredEraId = null) {
    if (!el.modalLocker) return;
    if (preferredEraId && SPRITE_CREWS[preferredEraId]) {
      lockerState.eraId = preferredEraId;
    } else {
      const firstUnlocked = STANDARD_MODES.find((m) => isLockerEraUnlocked(m.id));
      lockerState.eraId = firstUnlocked ? firstUnlocked.id : STANDARD_MODES[0].id;
    }
    lockerState.rows = (HUB_CREW_PRESETS[lockerState.eraId] || pickCrewRows(lockerState.eraId, "question")).slice();
    el.modalLocker.classList.remove("hidden");
    renderLockerRoom();
  }

  function closeLockerRoom() {
    if (!el.modalLocker) return;
    el.modalLocker.classList.add("hidden");
  }

  function createLockSvg() {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "hard-lock-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const rect = document.createElementNS(svgNS, "rect");
    rect.setAttribute("x", "5");
    rect.setAttribute("y", "11");
    rect.setAttribute("width", "14");
    rect.setAttribute("height", "10");
    rect.setAttribute("rx", "2");

    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", "M8 11V7a4 4 0 0 1 8 0v4");

    svg.appendChild(rect);
    svg.appendChild(path);
    return svg;
  }

  // --- Hub Rendering ---
  function buildDecadeButton(mode) {
    const unlocked = isModeUnlocked(mode.id);
    const cleared = isModeCleared(mode.id);
    const best = getBestScore(mode.id);
    const poolCount = getPoolForMode(mode).length;
    const isHard = mode.pool === "hard";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "decade-card";
    if (isHard) btn.classList.add("hard-mode-card");
    if (cleared) btn.classList.add("cleared");
    if (!unlocked) {
      btn.classList.add("locked");
      btn.disabled = true;
    }

    // Mystery Locked State for Hard Mode (reveal nothing except unlock condition)
    if (isHard && !unlocked) {
      const wrap = document.createElement("div");
      wrap.className = "hard-lock-wrap";
      wrap.appendChild(createLockSvg());

      const left = document.createElement("div");
      left.className = "decade-card-main";

      const title = document.createElement("span");
      title.className = "decade-card-title";
      title.textContent = "???";

      const meta = document.createElement("span");
      meta.className = "decade-card-meta";
      meta.textContent = `Clear all ${STANDARD_MODES.length} eras (score ${CONFIG.passScore}+ on every Bucs, Colts, Chiefs & Lakers era) to unlock`;

      left.appendChild(title);
      left.appendChild(meta);
      wrap.appendChild(left);

      const right = document.createElement("div");
      right.className = "decade-card-right score-locked";
      right.textContent = `Locked (${getClearedStandardCount()} / ${STANDARD_MODES.length})`;

      btn.appendChild(wrap);
      btn.appendChild(right);
      return btn;
    }

    // Left Wrap: Live Option 4 transparent chibi crew + era info
    const leftWrap = document.createElement("div");
    leftWrap.className = "decade-card-left-wrap";

    const spriteBox = document.createElement("div");
    spriteBox.className = "sprite-crew-box";
    spriteBox.setAttribute("aria-hidden", "true");
    const hubRows = HUB_CREW_PRESETS[mode.id] || pickCrewRows(mode.id, "question");
    buildSpriteCrewNodes(spriteBox, mode.id, hubRows, "sm");
    leftWrap.appendChild(spriteBox);

    const left = document.createElement("div");
    left.className = "decade-card-main";

    const title = document.createElement("span");
    title.className = "decade-card-title";
    title.textContent = mode.label;

    const meta = document.createElement("span");
    meta.className = "decade-card-meta";

    const sub = document.createElement("span");
    sub.textContent = `${mode.subtitle} (${poolCount} Qs)`;

    meta.appendChild(sub);
    left.appendChild(title);
    left.appendChild(meta);
    leftWrap.appendChild(left);

    const right = document.createElement("div");
    right.className = "decade-card-right";
    if (!unlocked) {
      right.classList.add("score-locked");
      right.textContent = "Locked";
    } else if (best > 21) {
      btn.classList.add("tier-cheated");
      const pill = document.createElement("span");
      pill.className = "score-pill score-pill-cheated";
      pill.textContent = "CHEATED";
      right.appendChild(pill);
    } else if (best === 21) {
      btn.classList.add("tier-andone");
      const pill = document.createElement("span");
      pill.className = "score-pill score-pill-andone";
      pill.textContent = "20 + 1";
      right.appendChild(pill);
    } else if (best === 20) {
      btn.classList.add("tier-perfect");
      const pill = document.createElement("span");
      pill.className = "score-pill score-pill-perfect";
      pill.textContent = "Perfect";
      right.appendChild(pill);
    } else if (isHard) {
      const pill = document.createElement("span");
      pill.className = "hard-play-pill";
      if (cleared) {
        pill.textContent = `✓ Cleared • Best ${best}`;
      } else if (best > 0) {
        pill.textContent = `Best ${best} • Play →`;
      } else {
        pill.textContent = "Play →";
      }
      right.appendChild(pill);
    } else if (cleared) {
      right.classList.add("score-cleared");
      right.textContent = `✓ Cleared • Best ${best}`;
    } else if (best > 0) {
      right.textContent = `Best ${best} / ${CONFIG.passScore}`;
    } else {
      right.textContent = "Play →";
    }

    btn.appendChild(leftWrap);
    btn.appendChild(right);

    if (unlocked) {
      btn.addEventListener("click", () => startRun(mode.id));
    }

    return btn;
  }

  function renderHub() {
    const clearedCount = getClearedStandardCount();
    const totalStandard = STANDARD_MODES.length;
    const hardUnlocked = isModeUnlocked("HARD-MODE");
    const hardCleared = isModeCleared("HARD-MODE");
    const grandChampion = clearedCount === totalStandard && hardCleared;
    const pct = grandChampion ? 100 : Math.round((clearedCount / totalStandard) * 100);

    if (grandChampion) {
      el.overallProgressLabel.textContent = "Vault Champion: All 6 Modes Cleared!";
      el.overallProgressText.textContent = "6 / 6 Complete";
    } else {
      el.overallProgressLabel.textContent = hardUnlocked ? "Road to Hard Mode" : "Road to ???";
      el.overallProgressText.textContent = `${clearedCount} / ${totalStandard} Eras Cleared`;
    }
    el.overallProgressBar.style.width = `${pct}%`;
    if (el.progressPanel) {
      el.progressPanel.classList.toggle("is-grand-champion", grandChampion);
    }
    if (el.hubLifetimeStats) {
      const showStats = save.totalAnswered > 0 || save.bestStreak > 0 || grandChampion;
      el.hubLifetimeStats.classList.toggle("hidden", !showStats);
      if (el.hubStatCorrect) {
        const acc = save.totalAnswered > 0 ? Math.round((save.totalCorrect / save.totalAnswered) * 100) : 0;
        el.hubStatCorrect.textContent =
          save.totalAnswered > 0
            ? `Lifetime: ${save.totalCorrect}/${save.totalAnswered} (${acc}%)`
            : "Lifetime: 0 Qs";
      }
      if (el.hubStatStreak) {
        el.hubStatStreak.textContent = `Best Streak: ${save.bestStreak}`;
      }
      if (el.hubStatChampion) {
        el.hubStatChampion.classList.toggle("hidden", !grandChampion);
      }
      if (el.btnChampionNote) {
        el.btnChampionNote.classList.toggle("hidden", !grandChampion);
      }
    }

    // Update Locker Room hub button count
    if (el.btnLockerRoom) {
      const unlockedCrews = STANDARD_MODES.filter((m) => isLockerEraUnlocked(m.id)).length;
      el.btnLockerRoom.textContent = `Locker Room (${unlockedCrews}/${STANDARD_MODES.length})`;
    }

    // Render Auto-Saved Mid-Round Resume Banner if an in-progress run exists
    const savedRun = loadSavedActiveRun();
    if (el.resumeRunBanner) {
      if (savedRun) {
        el.resumeRunBanner.classList.remove("hidden");
        const qNum = Math.min(savedRun.questions.length, savedRun.currentIndex + 1);
        el.resumeRunTitle.textContent = `Resume ${savedRun.mode.label}`;
        el.resumeRunMeta.textContent = `Question ${qNum} of ${savedRun.questions.length} • ${savedRun.score} pts • Streak ${savedRun.streak}`;
      } else {
        el.resumeRunBanner.classList.add("hidden");
      }
    }

    el.devBadge.classList.toggle("hidden", !save.devUnlocked);
    syncCheatBadges();
    syncSoundButtons();

    el.tbTrack.textContent = "";
    TB_MODES.forEach((m) => el.tbTrack.appendChild(buildDecadeButton(m)));

    el.indTrack.textContent = "";
    IND_MODES.forEach((m) => el.indTrack.appendChild(buildDecadeButton(m)));

    el.kcTrack.textContent = "";
    KC_MODES.forEach((m) => el.kcTrack.appendChild(buildDecadeButton(m)));

    el.lalTrack.textContent = "";
    LAL_MODES.forEach((m) => el.lalTrack.appendChild(buildDecadeButton(m)));

    const hardMode = MODES.find((m) => m.id === "HARD-MODE");
    el.hardModeSlot.textContent = "";
    el.hardModeSlot.appendChild(buildDecadeButton(hardMode));
    if (xmasLightsEngine) {
      window.requestAnimationFrame(() => xmasLightsEngine.refresh());
    }
  }

  // =========================================================================
  // 9. GAMEPLAY LOOP & LIFELINES
  // =========================================================================
  function createFreshQState() {
    return {
      resolved: false,
      eliminatedIndices: new Set(),
      doubleDipArmed: false,
      doubleDipUsedFirstTry: false,
      hailMaryArmed: false
    };
  }

  function startRun(modeId) {
    const mode = MODES.find((m) => m.id === modeId);
    if (!mode) return;

    const pool = getPoolForMode(mode);
    if (pool.length === 0) {
      showToast(`No questions found for ${mode.label}. Check data/questions.js!`);
      return;
    }

    const deck = buildAntiRepeatDeck(mode, pool);
    const drawCount = Math.min(CONFIG.questionsPerRun, deck.length);

    activeRun = {
      mode,
      poolSize: pool.length,
      questions: deck.slice(0, drawCount),
      swapDeck: deck.slice(drawCount),
      currentIndex: 0,
      score: 0,
      correctCount: 0,
      streak: 0,
      maxStreak: 0,
      clinchedToastShown: false,
      hailMaryHits: 0,
      outcomeIcons: [],
      dotStates: new Array(drawCount).fill("pending"),
      teamStats: createEmptyTeamStats(),
      missed: [],
      lifelines: {
        fifty: false,
        doubleDip: false,
        swap: false,
        hailMary: false
      },
      qState: createFreshQState()
    };

    // Round starts at current persisted snow baseline and compounds +5% per correct answer
    liveSnowIntensity = save.snowBaseIntensity;
    isHeatingUp = false;
    // Fresh intact Christmas lights for the new game
    repairChristmasLights();
    syncCheatBadges();

    persistActiveRun();
    const theme = getThemeForMode(mode);
    showScreen("game", theme);
    renderQuestion();
  }

  function resumeSavedRun() {
    const saved = loadSavedActiveRun();
    if (!saved) {
      showToast("No saved round to resume.");
      renderHub();
      return;
    }
    activeRun = saved;
    liveSnowIntensity = save.snowBaseIntensity;
    isHeatingUp = activeRun.streak === 2 && !save.onFire;
    repairChristmasLights();
    syncCheatBadges();
    const theme = getThemeForMode(activeRun.mode);
    showScreen("game", theme);
    renderQuestion();
    // If the player saved right after resolving a question, restore Next button cleanly
    if (activeRun.qState.resolved) {
      const q = activeRun.questions[activeRun.currentIndex];
      const optionButtons = Array.from(el.optionsGrid.querySelectorAll(".option-btn"));
      optionButtons.forEach((btn, i) => {
        btn.disabled = true;
        if (i === q.answerIndex) btn.classList.add("correct");
      });
      showFeedback("info", "Resumed right after your answer - tap Next Question to continue.");
      revealNextButton();
      renderLifelines();
    } else {
      showToast(`Resumed ${activeRun.mode.label} (Q${activeRun.currentIndex + 1}/${activeRun.questions.length})!`);
    }
  }

  function syncCheatBadges() {
    el.cheatBadgeHub.classList.toggle("hidden", !cheatInfiniteLifelines);
    el.cheatBadgeGame.classList.toggle("hidden", !cheatInfiniteLifelines);

    const snowPct = Math.round(liveSnowIntensity * 100);
    const windTag = snowEngine ? snowEngine.getWindLabel() : "Calm";
    el.patriotsBadgeHub.classList.toggle("hidden", !cheatPatriotsSnow20x);
    el.patriotsBadgeGame.classList.toggle("hidden", !cheatPatriotsSnow20x);
    if (cheatPatriotsSnow20x) {
      el.patriotsBadgeHub.textContent = `PATRIOTS: 20x SNOW (${snowPct}% • ${windTag})`;
      el.patriotsBadgeGame.textContent = `20x SNOW (${snowPct}%)`;
    }

    const onFireNow = Boolean(save.onFire);
    el.fireBadgeHub.classList.toggle("hidden", !onFireNow);
    el.fireBadgeGame.classList.toggle("hidden", !onFireNow);

    el.xmasBadgeHub.classList.toggle("hidden", !cheatForceChristmas);
    el.xmasBadgeGame.classList.toggle("hidden", !cheatForceChristmas);
  }

  function renderLifelines() {
    if (!activeRun) return;
    syncCheatBadges();
    const { lifelines, qState, swapDeck } = activeRun;
    const currentQ = activeRun.questions[activeRun.currentIndex];
    const inf = cheatInfiniteLifelines;

    const remainingWrong = [0, 1, 2, 3].filter(
      (i) => i !== currentQ.answerIndex && !qState.eliminatedIndices.has(i)
    );

    // 50/50
    const fiftySpent = !inf && lifelines.fifty;
    el.llFifty.classList.toggle("used", fiftySpent);
    el.llFifty.disabled = fiftySpent || qState.resolved || remainingWrong.length < 2;

    // Double Dip
    const doubleSpent = !inf && lifelines.doubleDip;
    el.llDouble.classList.toggle("used", doubleSpent);
    el.llDouble.classList.toggle("armed", qState.doubleDipArmed && !qState.resolved);
    el.llDouble.disabled = doubleSpent || qState.resolved || qState.doubleDipArmed;

    // Swap Question (locked once a first wrong Double Dip guess has been made)
    const swapSpent = !inf && lifelines.swap;
    el.llSwap.classList.toggle("used", swapSpent);
    el.llSwap.disabled =
      swapSpent ||
      qState.resolved ||
      qState.doubleDipUsedFirstTry ||
      swapDeck.length === 0;

    // Hail Mary (must call your shot before making any guess)
    const hailMarySpent = !inf && lifelines.hailMary;
    el.llHailMary.classList.toggle("used", hailMarySpent);
    el.llHailMary.classList.toggle("armed", qState.hailMaryArmed && !qState.resolved);
    el.llHailMary.disabled =
      hailMarySpent ||
      qState.resolved ||
      qState.hailMaryArmed ||
      qState.doubleDipUsedFirstTry;
  }

  function updateGameScoreHud() {
    if (!activeRun) return;
    const clearedNow = activeRun.score >= CONFIG.passScore;
    if (el.gameScoreText) {
      el.gameScoreText.textContent = clearedNow
        ? `Cleared! ${activeRun.score} pts`
        : `Score: ${activeRun.score} / ${CONFIG.passScore} to clear`;
    }
    if (el.gameScoreBox) {
      el.gameScoreBox.classList.toggle("is-cleared", clearedNow);
    }
    if (el.gameClinchText) {
      const remaining = Math.max(0, CONFIG.passScore - activeRun.score);
      el.gameClinchText.classList.toggle("is-clinched", clearedNow);
      el.gameClinchText.textContent = clearedNow
        ? "Cleared! (14+ clinched)"
        : `Need ${remaining} more to clear`;
    }
    if (el.gameDotsStrip) {
      const total = activeRun.questions.length;
      if (!Array.isArray(activeRun.dotStates) || activeRun.dotStates.length !== total) {
        activeRun.dotStates = new Array(total).fill("pending");
      }
      el.gameDotsStrip.textContent = "";
      for (let i = 0; i < total; i++) {
        const dot = document.createElement("span");
        const st = activeRun.dotStates[i] || "pending";
        dot.className = "score-dot";
        if (st === "correct") dot.classList.add("dot-correct");
        else if (st === "hailmary") dot.classList.add("dot-hailmary");
        else if (st === "wrong") dot.classList.add("dot-wrong");
        else if (i === activeRun.currentIndex) dot.classList.add("dot-current");
        dot.title = `Q${i + 1}: ${st === "pending" ? (i === activeRun.currentIndex ? "Current" : "Upcoming") : st}`;
        el.gameDotsStrip.appendChild(dot);
      }
    }
    if (el.gameStreakPill) {
      const showStreak = activeRun.streak >= 2;
      el.gameStreakPill.classList.toggle("hidden", !showStreak);
      if (showStreak) {
        el.gameStreakPill.textContent = `${activeRun.streak}x Streak`;
      }
    }
    if (questionBulbsEngine) {
      questionBulbsEngine.refresh();
    }
    syncSoundButtons();
  }

  function renderQuestion() {
    if (!activeRun) return;
    const { mode, questions, currentIndex, score, qState } = activeRun;
    const q = questions[currentIndex];
    const total = questions.length;

    el.gameModeBadge.textContent = mode.label;
    updateGameScoreHud();
    el.gameProgressText.textContent = `Question ${currentIndex + 1} of ${total}`;
    el.gameProgressBar.style.width = `${Math.round(((currentIndex + 1) / total) * 100)}%`;

    const teamLabel = TEAM_NAMES[q.team] || q.team;
    el.qTeamBadge.textContent = `${teamLabel} • ${q.decade}`;

    // Render live Option 4 multi-actor chibi crew for this question's era (with Lakers no-double-ball logic!)
    const qEraId = resolveEraIdForQuestion(q, mode);
    renderGameSidelineCrew(qEraId, "question", true);

    // Show transparent team SVG in background during games (+ team-gradient sunburst when On Fire)
    const sunburstTheme =
      mode.pool === "hard" ? "hard" : TEAM_THEME_MAP[q.team] || "hard";
    updateGameWatermark(true, q.team, sunburstTheme);
    el.qCategoryBadge.textContent = CATEGORY_LABELS[q.category] || q.category || "Trivia";
    el.qText.textContent = q.question;
    el.qText.classList.remove("anim-reveal");
    void el.qText.offsetWidth;
    el.qText.classList.add("anim-reveal");

    const sportType = q.team === "LAL" ? "basketball" : "football";
    el.questionCard.setAttribute("data-sport", sportType);
    el.questionCard.setAttribute("data-team", q.team || "TB");

    el.questionCard.classList.toggle("hail-mary-active", qState.hailMaryArmed);
    el.qHailMaryBanner.classList.toggle("hidden", !qState.hailMaryArmed);

    el.feedbackBanner.className = "feedback-banner hidden";
    el.feedbackBanner.textContent = "";
    el.btnNextQuestion.classList.add("hidden");

    el.optionsGrid.textContent = "";
    q.options.forEach((optText, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.index = String(idx);

      const letter = document.createElement("span");
      letter.className = "option-letter";
      letter.textContent = LETTERS[idx];

      const label = document.createElement("span");
      label.className = "option-label";
      label.textContent = optText;

      btn.appendChild(letter);
      btn.appendChild(label);

      if (qState.eliminatedIndices.has(idx)) {
        btn.classList.add("eliminated");
        btn.disabled = true;
      }

      btn.addEventListener("click", () => handleOptionSelect(idx));
      el.optionsGrid.appendChild(btn);
    });

    renderLifelines();
  }

  function showFeedback(type, message) {
    el.feedbackBanner.className = `feedback-banner is-${type}`;
    el.feedbackBanner.textContent = message;
  }

  function handleOptionSelect(selectedIdx) {
    if (!activeRun || activeRun.qState.resolved) return;

    const { questions, currentIndex, qState } = activeRun;
    const q = questions[currentIndex];
    if (qState.eliminatedIndices.has(selectedIdx)) return;

    const optionButtons = Array.from(el.optionsGrid.querySelectorAll(".option-btn"));

    // Correct Answer
    if (selectedIdx === q.answerIndex) {
      qState.resolved = true;
      const pts = qState.hailMaryArmed ? 2 : 1;
      activeRun.score += pts;
      activeRun.correctCount += 1;
      activeRun.streak += 1;
      if (activeRun.streak > activeRun.maxStreak) {
        activeRun.maxStreak = activeRun.streak;
      }
      if (qState.hailMaryArmed) activeRun.hailMaryHits += 1;
      activeRun.outcomeIcons.push(qState.hailMaryArmed ? "🌟" : "🟩");
      if (Array.isArray(activeRun.dotStates)) {
        activeRun.dotStates[currentIndex] = qState.hailMaryArmed ? "hailmary" : "correct";
      }
      if (activeRun.teamStats && activeRun.teamStats[q.team]) {
        activeRun.teamStats[q.team].correct += 1;
        activeRun.teamStats[q.team].total += 1;
      }

      // Track seen question + persistent lifetime stats
      markQuestionSeen(activeRun.mode.id, q.id, activeRun.poolSize);
      save.totalCorrect += 1;
      save.totalAnswered += 1;
      if (activeRun.streak > save.bestStreak) {
        save.bestStreak = activeRun.streak;
      }
      persistSave();

      // Compound snow intensity +5% on every correct answer
      liveSnowIntensity = Number((liveSnowIntensity * 1.05).toFixed(4));

      optionButtons.forEach((btn, i) => {
        btn.disabled = true;
        if (i === q.answerIndex) {
          btn.classList.add("correct", "anim-pop");
        }
      });

      updateGameScoreHud();
      if (!activeRun.clinchedToastShown && activeRun.score >= CONFIG.passScore) {
        activeRun.clinchedToastShown = true;
        showToast("14+ CLINCHED! Era cleared, keep rolling!");
      }

      const wasOnFire = Boolean(save.onFire);
      let streakTag = "";
      let restoredTag = "";

      // When already On Fire, each correct answer restores 1 random missing lifeline (capped at default 1 each)
      if (wasOnFire && !cheatInfiniteLifelines) {
        const lifelineMeta = [
          { key: "fifty", label: "50/50", btn: el.llFifty },
          { key: "doubleDip", label: "Double Dip", btn: el.llDouble },
          { key: "swap", label: "Swap Q", btn: el.llSwap },
          { key: "hailMary", label: "Hail Mary", btn: el.llHailMary }
        ];
        const missing = lifelineMeta.filter((item) => activeRun.lifelines[item.key] === true);
        if (missing.length > 0) {
          const picked = missing[Math.floor(Math.random() * missing.length)];
          activeRun.lifelines[picked.key] = false;
          restoredTag = ` • Restored ${picked.label}!`;
          showToast(`ON FIRE RECHARGE: ${picked.label} restored!`);
          if (picked.btn) {
            picked.btn.classList.remove("restored-flash");
            void picked.btn.offsetWidth;
            picked.btn.classList.add("restored-flash");
          }
        }
      }

      // Streak audio & On Fire state (2 in a row = heating up, 3 in a row = on fire!)
      if (!wasOnFire && activeRun.streak === 2) {
        isHeatingUp = true;
        syncLightsState();
        playVoiceClip("heatingUp");
        streakTag = " — HE'S HEATING UP!";
        showToast("HE'S HEATING UP! (2 in a row)");
      } else if (!wasOnFire && activeRun.streak >= 3) {
        setOnFire(true, activeRun.mode.team);
        playVoiceClip("onFire");
        streakTag = " — HE'S ON FIRE!";
        showToast("HE'S ON FIRE!");
      } else {
        if (wasOnFire) {
          save.onFireTeam = activeRun.mode.team;
          persistSave();
          applyOnFireVisuals();
        }
        if (restoredTag) {
          sfx.restore();
        } else if (qState.hailMaryArmed) {
          sfx.hailMaryHit(q.team);
        } else {
          sfx.correct(q.team);
        }
      }

      syncCheatBadges();

      const correctEraId = resolveEraIdForQuestion(q, activeRun.mode);
      const winQuip = getEraQuip(correctEraId, true);
      if (qState.hailMaryArmed) {
        const call = q.team === "LAL" ? "AND-ONE!" : "TOUCHDOWN!";
        showFeedback("correct", `${call} +2 pts! ${winQuip}${streakTag}${restoredTag}`);
      } else {
        showFeedback("correct", `Correct! +1 pt - ${winQuip}${streakTag}${restoredTag}`);
      }

      persistActiveRun();
      renderGameSidelineCrew(correctEraId, "correct", true);
      revealNextButton();
      renderLifelines();
      return;
    }

    // Wrong Answer — Double Dip First Try Save
    if (qState.doubleDipArmed && !qState.doubleDipUsedFirstTry) {
      qState.doubleDipUsedFirstTry = true;
      qState.eliminatedIndices.add(selectedIdx);

      const clickedBtn = optionButtons[selectedIdx];
      if (clickedBtn) {
        clickedBtn.classList.add("wrong", "anim-shake");
        clickedBtn.disabled = true;
      }

      sfx.wrong();
      renderGameSidelineCrew(resolveEraIdForQuestion(q, activeRun.mode), "double-dip", true);
      persistActiveRun();
      showFeedback("info", "Double Dip saved you! That option is out - take your second guess.");
      renderLifelines();
      return;
    }

    // Wrong Answer — Final
    qState.resolved = true;
    activeRun.streak = 0;
    activeRun.outcomeIcons.push("🟥");
    if (Array.isArray(activeRun.dotStates)) {
      activeRun.dotStates[currentIndex] = "wrong";
    }
    if (activeRun.teamStats && activeRun.teamStats[q.team]) {
      activeRun.teamStats[q.team].total += 1;
    }
    markQuestionSeen(activeRun.mode.id, q.id, activeRun.poolSize);
    save.totalAnswered += 1;
    persistSave();

    isHeatingUp = false;
    if (save.onFire) {
      setOnFire(false);
      showToast("Streak ended - cooled off!");
    } else {
      syncLightsState();
    }
    activeRun.missed.push({
      teamLabel: `${TEAM_NAMES[q.team] || q.team} • ${q.decade}`,
      categoryLabel: CATEGORY_LABELS[q.category] || q.category || "Trivia",
      question: q.question,
      chosen: q.options[selectedIdx],
      correct: q.options[q.answerIndex]
    });

    optionButtons.forEach((btn, i) => {
      btn.disabled = true;
      if (i === selectedIdx) btn.classList.add("wrong", "anim-shake");
      if (i === q.answerIndex) btn.classList.add("correct");
    });
    updateGameScoreHud();

    sfx.wrong();
    const wrongEraId = resolveEraIdForQuestion(q, activeRun.mode);
    const missQuip = getEraQuip(wrongEraId, false);
    renderGameSidelineCrew(wrongEraId, "wrong", true);
    const prefix = qState.hailMaryArmed ? "Hail Mary missed! " : "";
    showFeedback("wrong", `${prefix}${missQuip} Answer: ${LETTERS[q.answerIndex]} (${q.options[q.answerIndex]})`);

    persistActiveRun();
    revealNextButton();
    renderLifelines();
  }

  function revealNextButton() {
    const isLast = activeRun.currentIndex >= activeRun.questions.length - 1;
    el.btnNextQuestion.textContent = isLast ? "See Final Results →" : "Next Question →";
    el.btnNextQuestion.classList.remove("hidden");
  }

  // --- Lifeline Handlers ---
  function useFiftyFifty() {
    if (!activeRun || (!cheatInfiniteLifelines && activeRun.lifelines.fifty) || activeRun.qState.resolved) return;
    const q = activeRun.questions[activeRun.currentIndex];
    const wrongIndices = [0, 1, 2, 3].filter(
      (i) => i !== q.answerIndex && !activeRun.qState.eliminatedIndices.has(i)
    );
    if (wrongIndices.length < 2) return;

    const toRemove = shuffleArray(wrongIndices).slice(0, 2);
    toRemove.forEach((idx) => activeRun.qState.eliminatedIndices.add(idx));
    if (!cheatInfiniteLifelines) {
      activeRun.lifelines.fifty = true;
    }

    const optionButtons = Array.from(el.optionsGrid.querySelectorAll(".option-btn"));
    toRemove.forEach((idx) => {
      if (optionButtons[idx]) {
        optionButtons[idx].classList.add("eliminated");
        optionButtons[idx].disabled = true;
      }
    });

    sfx.lifeline();
    persistActiveRun();
    showFeedback("info", "50/50 used — two wrong answers eliminated.");
    renderLifelines();
  }

  function useDoubleDip() {
    if (
      !activeRun ||
      (!cheatInfiniteLifelines && activeRun.lifelines.doubleDip) ||
      activeRun.qState.resolved ||
      activeRun.qState.doubleDipArmed
    ) {
      return;
    }
    if (!cheatInfiniteLifelines) {
      activeRun.lifelines.doubleDip = true;
    }
    activeRun.qState.doubleDipArmed = true;

    sfx.lifeline();
    persistActiveRun();
    showFeedback("info", "Double Dip armed — you get two guesses on this question!");
    renderLifelines();
  }

  function useSwapQuestion() {
    if (
      !activeRun ||
      (!cheatInfiniteLifelines && activeRun.lifelines.swap) ||
      activeRun.qState.resolved ||
      activeRun.qState.doubleDipUsedFirstTry ||
      activeRun.swapDeck.length === 0
    ) {
      return;
    }

    // Refund armed-but-unused lifelines on the question being swapped out
    if (activeRun.qState.doubleDipArmed) {
      activeRun.lifelines.doubleDip = false;
    }
    if (activeRun.qState.hailMaryArmed) {
      activeRun.lifelines.hailMary = false;
    }

    if (!cheatInfiniteLifelines) {
      activeRun.lifelines.swap = true;
    }
    activeRun.questions[activeRun.currentIndex] = activeRun.swapDeck.shift();
    activeRun.qState = createFreshQState();

    sfx.lifeline();
    renderQuestion();
    persistActiveRun();
    showFeedback("info", "Question swapped! Fresh draw from the vault.");
  }

  function useHailMary() {
    if (
      !activeRun ||
      (!cheatInfiniteLifelines && activeRun.lifelines.hailMary) ||
      activeRun.qState.resolved ||
      activeRun.qState.hailMaryArmed ||
      activeRun.qState.doubleDipUsedFirstTry
    ) {
      return;
    }

    if (!cheatInfiniteLifelines) {
      activeRun.lifelines.hailMary = true;
    }
    activeRun.qState.hailMaryArmed = true;

    el.questionCard.classList.add("hail-mary-active");
    el.qHailMaryBanner.classList.remove("hidden");

    sfx.lifeline();
    persistActiveRun();
    showFeedback("info", "Hail Mary called! Answer correctly for +2 points.");
    renderLifelines();
  }

  function advanceQuestion() {
    if (!activeRun || !activeRun.qState.resolved) return;
    if (activeRun.currentIndex + 1 < activeRun.questions.length) {
      activeRun.currentIndex += 1;
      activeRun.qState = createFreshQState();
      persistActiveRun();
      renderQuestion();
      if (window.innerWidth <= 760 && el.questionCard) {
        el.questionCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    } else {
      finishRun();
    }
  }

  // =========================================================================
  // 10. FINISH RUN & RESULTS
  // =========================================================================
  function renderTeamBreakdownPanel(teamStats, show) {
    if (!el.resultsTeamBreakdown || !el.resultsTeamGrid) return;
    if (!show || !teamStats) {
      el.resultsTeamBreakdown.classList.add("hidden");
      return;
    }
    const order = [
      { key: "TB", label: "Buccaneers", cls: "team-split-tb" },
      { key: "IND", label: "Colts", cls: "team-split-ind" },
      { key: "KC", label: "Chiefs", cls: "team-split-kc" },
      { key: "LAL", label: "Lakers", cls: "team-split-lal" }
    ];
    el.resultsTeamGrid.textContent = "";
    let anyShown = false;
    order.forEach((t) => {
      const st = teamStats[t.key] || { correct: 0, total: 0 };
      if (st.total <= 0) return;
      anyShown = true;
      const pct = Math.round((st.correct / st.total) * 100);
      const tile = document.createElement("div");
      tile.className = `team-split-tile ${t.cls}`;
      tile.innerHTML = `
        <div class="team-split-top">
          <span>${t.label}</span>
          <span>${st.correct} / ${st.total} (${pct}%)</span>
        </div>
        <div class="team-split-bar-track">
          <div class="team-split-bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      el.resultsTeamGrid.appendChild(tile);
    });
    el.resultsTeamBreakdown.classList.toggle("hidden", !anyShown);
  }

  function finishRun() {
    clearSavedActiveRun();
    const { mode, score, correctCount, questions, hailMaryHits, missed, teamStats } = activeRun;
    const total = questions.length;
    const passed = score >= CONFIG.passScore;

    // Snapshot unlocks & grand-champion state BEFORE updating score
    const unlockedBefore = new Set(MODES.filter((m) => isModeUnlocked(m.id)).map((m) => m.id));
    const wasGrandChampBefore =
      getClearedStandardCount() === STANDARD_MODES.length && isModeCleared("HARD-MODE");

    const prevBest = getBestScore(mode.id);
    const isNewBest = score > prevBest;
    if (isNewBest) {
      save.bestScores[mode.id] = score;
    }

    // Update persistent snow baseline: +5% compounded on pass (14+), reset to 100% on fail
    if (passed) {
      save.snowBaseIntensity = Number((save.snowBaseIntensity * 1.05).toFixed(4));
    } else {
      save.snowBaseIntensity = 1.0;
    }
    liveSnowIntensity = save.snowBaseIntensity;
    persistSave();
    syncCheatBadges();

    // Detect newly unlocked mode(s) (e.g., Hard Mode!)
    const newlyUnlocked = MODES.filter(
      (m) => !unlockedBefore.has(m.id) && isModeUnlocked(m.id)
    );

    isHeatingUp = false;
    syncLightsState();
    const theme = getThemeForMode(mode);
    showScreen("results", theme);
    const wmTeam = mode.pool === "hard" ? (questions[questions.length - 1]?.team || "TB") : mode.team;
    updateGameWatermark(true, wmTeam, theme);

    const resultsEraId = newlyUnlocked.length > 0 ? "HARD-MODE" : mode.id;
    renderResultsSidelineCrew(resultsEraId, passed || newlyUnlocked.length > 0);

    el.resultsTrophy.textContent = score > 21 ? "⚠" : passed ? "★" : "↻";
    if (score > 21) {
      el.resultsHeading.textContent = "CHEATED!";
    } else if (score === 21) {
      el.resultsHeading.textContent = "20 + 1 — AND-ONE!";
    } else if (score === 20) {
      el.resultsHeading.textContent = "PERFECT!";
    } else if (mode.pool === "hard") {
      el.resultsHeading.textContent = passed ? "Hard Mode Conquered!" : "Hard Mode Battle Complete";
    } else {
      el.resultsHeading.textContent = passed ? `${mode.label} Cleared!` : "So Close — Run It Back!";
    }

    const bonusText = hailMaryHits > 0 ? ` (includes +${hailMaryHits} Hail Mary bonus)` : "";
    if (score > 21) {
      el.resultsSubtext.textContent = `You scored ${score} points${bonusText}. Totally legitimate, definitely didn't cheat.`;
    } else if (score === 21) {
      el.resultsSubtext.textContent = `20 + 1! Count the bucket and the foul — clean sweep plus the Hail Mary!`;
    } else if (score === 20) {
      el.resultsSubtext.textContent = `20 points — absolute perfection${bonusText}!`;
    } else {
      el.resultsSubtext.textContent = passed
        ? `You scored ${score} points${bonusText} and crushed the ${CONFIG.passScore}-point mark.`
        : `You scored ${score} points${bonusText}. Hit ${CONFIG.passScore}+ to clear this era.`;
    }

    el.resScore.textContent = score === 21 ? "20 + 1" : score > 21 ? `${score} (CHEATED)` : `${score} pts`;
    el.resAccuracy.textContent = `${correctCount} / ${total}`;
    if (el.resStreak) {
      el.resStreak.textContent = `${activeRun.maxStreak} in a row`;
    }
    const bestVal = getBestScore(mode.id);
    const bestLabel =
      bestVal > 21
        ? "CHEATED"
        : bestVal === 21
          ? "20 + 1"
          : bestVal === 20
            ? "Perfect"
            : `${bestVal} pts`;
    el.resBest.textContent = `${bestLabel}${isNewBest ? " (NEW!)" : ""}`;

    // Hard Mode 4-Team Breakdown
    renderTeamBreakdownPanel(teamStats, mode.pool === "hard");

    // Secret Vault Champion Final Note CTA (all 5 standard eras + Hard Mode cleared!)
    const isGrandChampNow =
      getClearedStandardCount() === STANDARD_MODES.length && isModeCleared("HARD-MODE");
    if (el.btnResultsChampionNote) {
      el.btnResultsChampionNote.classList.toggle("hidden", !isGrandChampNow);
    }

    // Unlock banner + confetti
    if (isGrandChampNow && !wasGrandChampBefore) {
      el.resultsUnlockBanner.textContent = "VAULT CHAMPION! All 5 Eras + Hard Mode Cleared - Secret Note Unlocked!";
      el.resultsUnlockBanner.classList.remove("hidden");
      sfx.unlock();
      launchConfetti();
    } else if (newlyUnlocked.length > 0) {
      const names = newlyUnlocked.map((m) => m.label).join(" & ");
      el.resultsUnlockBanner.textContent = `NEW UNLOCK: ${names}!`;
      el.resultsUnlockBanner.classList.remove("hidden");
      sfx.unlock();
      launchConfetti();
    } else if (passed) {
      el.resultsUnlockBanner.classList.add("hidden");
      sfx.unlock();
      launchConfetti();
    } else {
      el.resultsUnlockBanner.classList.add("hidden");
    }

    // Next Era button
    const nextMode = getNextModeInTrack(mode);
    if (nextMode && isModeUnlocked(nextMode.id)) {
      el.btnNextDecade.textContent = `Play ${nextMode.label} →`;
      el.btnNextDecade.classList.remove("hidden");
      el.btnNextDecade.onclick = () => startRun(nextMode.id);
    } else {
      el.btnNextDecade.classList.add("hidden");
      el.btnNextDecade.onclick = null;
    }

    // Missed questions review
    if (missed.length > 0) {
      el.missedSection.classList.remove("hidden");
      el.missedList.textContent = "";
      missed.forEach((item) => {
        const div = document.createElement("div");
        div.className = "missed-item";

        if (item.teamLabel) {
          const metaTag = document.createElement("span");
          metaTag.className = "missed-meta";
          metaTag.textContent = `${item.teamLabel} • ${item.categoryLabel}`;
          div.appendChild(metaTag);
        }

        const qEl = document.createElement("p");
        qEl.className = "missed-q";
        qEl.textContent = item.question;

        const yourEl = document.createElement("p");
        yourEl.className = "missed-your";
        yourEl.textContent = `Your guess: ${item.chosen}`;

        const rightEl = document.createElement("p");
        rightEl.className = "missed-right";
        rightEl.textContent = `Correct answer: ${item.correct}`;

        div.appendChild(qEl);
        div.appendChild(yourEl);
        div.appendChild(rightEl);
        el.missedList.appendChild(div);
      });
    } else {
      el.missedSection.classList.add("hidden");
    }
  }

  // =========================================================================
  // 11. BACKUP / RESTORE SAVE CODE (Base64 JSON)
  // =========================================================================
  function buildShareableScoreText() {
    if (!activeRun) return "";
    const { mode, score, correctCount, questions, maxStreak, outcomeIcons } = activeRun;
    const total = questions.length;
    const passed = score >= CONFIG.passScore;
    const scoreTag = score === 21 ? "20 + 1 (AND-ONE!)" : score > 21 ? `${score} (CHEATED)` : `${score} pts`;
    const statusTag = passed ? "CLEARED" : "RUN IT BACK";
    const row1 = outcomeIcons.slice(0, 10).join("");
    const row2 = outcomeIcons.slice(10).join("");
    const grid = row2 ? `${row1}\n${row2}` : row1;
    return [
      `Kristin's Sports Trivia Vault`,
      `${mode.label}: ${scoreTag} (${correctCount}/${total}) - ${statusTag}`,
      `Best Streak: ${maxStreak} | Vault Progress: ${getClearedStandardCount()}/${STANDARD_MODES.length} Eras`,
      grid
    ].filter(Boolean).join("\n");
  }

  function encodeSaveCode() {
    const json = JSON.stringify({
      version: 2,
      bestScores: save.bestScores,
      snowBaseIntensity: save.snowBaseIntensity,
      totalCorrect: save.totalCorrect,
      totalAnswered: save.totalAnswered,
      bestStreak: save.bestStreak
    });
    return window.btoa(unescape(encodeURIComponent(json)));
  }

  function decodeSaveCode(code) {
    const json = decodeURIComponent(escape(window.atob(code.trim())));
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || typeof parsed.bestScores !== "object") {
      throw new Error("Invalid save format");
    }
    const cleanScores = {};
    for (const mode of MODES) {
      const val = Number(parsed.bestScores[mode.id]);
      if (Number.isFinite(val) && val >= 0 && val <= 45) {
        cleanScores[mode.id] = Math.floor(val);
      }
    }
    const parsedSnow = Number(parsed.snowBaseIntensity);
    const parsedCorrect = Number(parsed.totalCorrect);
    const parsedAnswered = Number(parsed.totalAnswered);
    const parsedStreak = Number(parsed.bestStreak);
    return {
      bestScores: cleanScores,
      snowBaseIntensity: Number.isFinite(parsedSnow) && parsedSnow >= 1.0 && parsedSnow <= 20 ? parsedSnow : null,
      totalCorrect: Number.isFinite(parsedCorrect) && parsedCorrect >= 0 ? Math.floor(parsedCorrect) : null,
      totalAnswered: Number.isFinite(parsedAnswered) && parsedAnswered >= 0 ? Math.floor(parsedAnswered) : null,
      bestStreak: Number.isFinite(parsedStreak) && parsedStreak >= 0 ? Math.floor(parsedStreak) : null
    };
  }

  function openBackupModal() {
    el.backupExportInput.value = encodeSaveCode();
    el.backupImportInput.value = "";
    el.backupStatus.textContent = "";
    el.modalBackup.classList.remove("hidden");
  }

  // =========================================================================
  // 12. VISUAL EFFECTS (Dynamic Canvas Snow, Random Wind, Unlimited Snowdrifts & Confetti)
  // =========================================================================
  let snowEngine = null;

  function createSnowEngine() {
    const bgCanvas = el.snowCanvas;
    const pileCanvas = el.snowPileCanvas;
    if (!bgCanvas || !pileCanvas) return null;

    const bgCtx = bgCanvas.getContext("2d");
    const pileCtx = pileCanvas.getContext("2d");
    if (!bgCtx || !pileCtx) return null;

    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return null;

    const LEDGE_SELECTOR = [
      ".holiday-card",
      ".card-front .btn",
      ".card-rules-box",
      ".card-inside .btn",
      ".progress-panel",
      ".track-column",
      ".decade-card",
      ".hub-actions .btn",
      ".game-topbar .btn",
      ".game-score-box",
      ".lifeline-btn",
      ".question-card",
      ".option-btn",
      ".results-card",
      ".stat-tile",
      ".results-actions .btn"
    ].join(", ");

    const BASE_FLAKES = 120;
    const MAX_FLAKES = 1600;
    const CELL_PX = 5;
    const NORMAL_IDLE_MS = 3000;
    const PATRIOTS_IDLE_MS = 0;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const flakes = [];
    const burstParticles = [];
    const ledgeMap = new Map(); // HTMLElement -> { heights: Float32Array, cols: number, width: number, top: number, left: number, inset: number, seed: number }

    // Wind state machine: "calm" (straight down), "left", "right"
    const WIND_MODES = ["calm", "left", "right"];
    let windMode = "calm";
    let currentWindX = 0;
    let targetWindX = 0;
    let nextWindSwitchAt = performance.now() + 7000;

    let lastInteractionAt = performance.now();
    let lastPointerX = null;
    let lastPointerY = null;
    let isMelting = false;
    let lastFrameAt = performance.now();
    let lastScanAt = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      bgCanvas.width = Math.floor(width * dpr);
      bgCanvas.height = Math.floor(height * dpr);
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      pileCanvas.width = Math.floor(width * dpr);
      pileCanvas.height = Math.floor(height * dpr);
      pileCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      clearPiles(false);
    }

    function pickNextWind(now) {
      const choices = WIND_MODES.filter((m) => m !== windMode);
      // 80% chance to shift to a different wind direction, 20% stay
      windMode =
        Math.random() < 0.8
          ? choices[Math.floor(Math.random() * choices.length)]
          : windMode;

      const gustStrength = 55 + Math.random() * 65;
      if (windMode === "left") {
        targetWindX = -gustStrength;
      } else if (windMode === "right") {
        targetWindX = gustStrength;
      } else {
        targetWindX = (Math.random() - 0.5) * 14;
      }

      const interval = cheatPatriotsSnow20x
        ? 3500 + Math.random() * 3500
        : 8000 + Math.random() * 7000;
      nextWindSwitchAt = now + interval;
      syncCheatBadges();
    }

    function spawnFlake(randomY = false) {
      const size = 1.4 + Math.random() * 3.8;
      let x = Math.random() * width;
      let y = randomY ? Math.random() * height : -10 - Math.random() * 40;

      // When wind blows strongly sideways, also spawn flakes along the windward edge
      if (!randomY && Math.abs(currentWindX) > 25 && Math.random() < 0.38) {
        x = currentWindX > 0 ? -12 : width + 12;
        y = Math.random() * height * 0.85;
      }

      return {
        x,
        y,
        r: size,
        baseSpeedY: 28 + Math.random() * 52 + size * 6,
        swayAmp: 6 + Math.random() * 14,
        swayFreq: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        opacity: 0.28 + Math.random() * 0.67
      };
    }

    function ensureFlakeCount() {
      const intensity = Math.max(1.0, liveSnowIntensity);
      const patriotsBoost = cheatPatriotsSnow20x ? 2.4 : 1.0;
      const desired = Math.min(
        MAX_FLAKES,
        Math.round(BASE_FLAKES * Math.pow(intensity, 1.35) * patriotsBoost)
      );

      while (flakes.length < desired) {
        flakes.push(spawnFlake(flakes.length < BASE_FLAKES));
      }
      if (flakes.length > desired + 40) {
        flakes.length = desired;
      }
    }

    function hasAnyPile() {
      for (const pile of ledgeMap.values()) {
        for (let i = 0; i < pile.heights.length; i++) {
          if (pile.heights[i] > 0.35) return true;
        }
      }
      return false;
    }

    function clearPiles(withBurst = false) {
      if (withBurst && hasAnyPile()) {
        for (const pile of ledgeMap.values()) {
          const step = Math.max(2, Math.floor(pile.cols / 16));
          for (let i = 1; i < pile.cols - 1; i += step) {
            const h = pile.heights[i];
            if (h > 1.5) {
              const drops = Math.min(4, Math.ceil(h / 18));
              for (let d = 0; d < drops; d++) {
                burstParticles.push({
                  x: pile.left + pile.inset + i * CELL_PX + (Math.random() - 0.5) * 6,
                  y: pile.top - Math.random() * Math.min(h, 60),
                  vx: currentWindX * 0.35 + (Math.random() - 0.5) * 80,
                  vy: -20 - Math.random() * 55,
                  r: 1.8 + Math.random() * 3.0,
                  alpha: 0.9
                });
              }
            }
          }
        }
        isMelting = true;
      } else {
        ledgeMap.clear();
        isMelting = false;
        lastInteractionAt = performance.now();
        pileCtx.clearRect(0, 0, width, height);
      }
    }

    function recordInteraction(source) {
      // Ignore passive mouse movement; on clicks/taps/scrolls/keys brush off piles & restart 3s wait timer
      if (source === "move") {
        return;
      }
      if (cheatPatriotsSnow20x && source === "scroll") {
        return;
      }
      lastInteractionAt = performance.now();
      if (hasAnyPile()) {
        clearPiles(true);
      }
    }

    function scanLedges() {
      const activeScreen = document.querySelector(".screen.active");
      if (!activeScreen) {
        ledgeMap.clear();
        return;
      }

      // If any modal is open, only pile on the open modal card
      const openModal = [el.modalOnFire, el.modalChampion, el.modalLocker, el.modalBackup].find(
        (m) => m && !m.classList.contains("hidden")
      );
      const root = openModal || activeScreen;
      const nodes = openModal
        ? root.querySelectorAll(".modal-card")
        : root.querySelectorAll(LEDGE_SELECTOR);

      const seen = new Set();
      nodes.forEach((node) => {
        if (!node || node.offsetParent === null) return;
        const rect = node.getBoundingClientRect();
        if (
          rect.width < 28 ||
          rect.height < 14 ||
          rect.bottom <= 0 ||
          rect.top >= height ||
          rect.right <= 0 ||
          rect.left >= width
        ) {
          return;
        }

        const cs = window.getComputedStyle(node);
        if (cs.visibility === "hidden" || Number(cs.opacity) < 0.05) return;

        seen.add(node);
        const radius = parseFloat(cs.borderTopLeftRadius) || 0;
        const inset = Math.min(10, Math.max(2, radius * 0.45));
        const usableW = Math.max(16, rect.width - inset * 2);
        const cols = Math.max(6, Math.ceil(usableW / CELL_PX) + 1);

        const existing = ledgeMap.get(node);
        if (!existing || Math.abs(existing.cols - cols) > 2) {
          ledgeMap.set(node, {
            heights: new Float32Array(cols),
            cols,
            width: usableW,
            top: rect.top,
            left: rect.left,
            inset,
            seed: Math.random() * 100
          });
        } else {
          existing.top = rect.top;
          existing.left = rect.left;
          existing.width = usableW;
          existing.inset = inset;
        }
      });

      // Prune detached or invisible elements
      for (const node of ledgeMap.keys()) {
        if (!seen.has(node)) {
          ledgeMap.delete(node);
        }
      }
    }

    function depositSnow(dt, now) {
      const intensity = Math.max(1.0, liveSnowIntensity);
      const speedMult = cheatPatriotsSnow20x ? 20 : 1;
      // Pixels of height added per second on average (NO HEIGHT LIMIT)
      const baseGrowthPerSec = 0.55 * Math.pow(intensity, 1.15) * speedMult;
      const windBias = Math.max(-0.35, Math.min(0.35, currentWindX / 180));

      for (const pile of ledgeMap.values()) {
        const h = pile.heights;
        const n = pile.cols;
        if (n < 4) continue;

        // Start ultra-thin (~1px frost dusting) and ramp smoothly up to full growth once > 3px
        let curMax = 0;
        for (let i = 0; i < n; i++) {
          if (h[i] > curMax) curMax = h[i];
        }
        const earlyFactor = cheatPatriotsSnow20x ? 1.0 : Math.min(1.0, 0.45 + (curMax / 3.0) * 0.55);
        const growthPerSec = baseGrowthPerSec * earlyFactor;

        // Organic uneven snowfall across the ledge + windward drift bias
        const drops = Math.max(3, Math.round(n * 0.35));
        const perDrop = (growthPerSec * dt * n) / drops;

        for (let d = 0; d < drops; d++) {
          let u = Math.random();
          // Shift distribution gently with wind direction
          if (windBias > 0) {
            u = Math.pow(u, 1 - windBias);
          } else if (windBias < 0) {
            u = 1 - Math.pow(1 - u, 1 + windBias);
          }
          const idx = Math.max(1, Math.min(n - 2, Math.floor(u * n)));
          const wave = 0.65 + 0.7 * Math.sin(idx * 0.22 + pile.seed + now * 0.00015);
          h[idx] += perDrop * Math.max(0.25, wave);
        }

        // Smooth snow-drift slumping (natural pillowy mounding, zero height cap)
        const maxSlope = 2.6;
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 1; i < n - 1; i++) {
            const diffL = h[i] - h[i - 1];
            if (diffL > maxSlope) {
              const move = (diffL - maxSlope) * 0.36;
              h[i] -= move;
              h[i - 1] += move;
            }
            const diffR = h[i] - h[i + 1];
            if (diffR > maxSlope) {
              const move = (diffR - maxSlope) * 0.36;
              h[i] -= move;
              h[i + 1] += move;
            }
          }
          // Softly taper only the extreme left & right edges so drifts curve neatly at card corners
          h[0] = h[1] * 0.32;
          h[n - 1] = h[n - 2] * 0.32;
        }
      }
    }

    function meltPiles(dt) {
      let anyLeft = false;
      const decay = Math.pow(0.015, dt); // Rapid smooth brush-off over ~0.4s
      for (const pile of ledgeMap.values()) {
        const h = pile.heights;
        for (let i = 0; i < h.length; i++) {
          if (h[i] > 0.2) {
            h[i] *= decay;
            if (h[i] < 0.2) {
              h[i] = 0;
            } else {
              anyLeft = true;
            }
          }
        }
      }
      if (!anyLeft) {
        isMelting = false;
      }
    }

    function drawPiles() {
      pileCtx.clearRect(0, 0, width, height);

      for (const pile of ledgeMap.values()) {
        const h = pile.heights;
        const n = pile.cols;
        let maxH = 0;
        for (let i = 0; i < n; i++) {
          if (h[i] > maxH) maxH = h[i];
        }
        if (maxH < 0.15) continue;

        // Ramp visual thickness smoothly from a true ~1px hairline frost up to full pillowy drifts
        const ramp = Math.min(1, maxH / 6.0);
        const baseX = pile.left + pile.inset;
        const baseY = pile.top + 0.5 + 2.0 * ramp;
        const stepX = pile.width / (n - 1);
        const lipDepth = maxH < 2.0 ? maxH * 0.18 : Math.min(4.5, 0.36 + (maxH - 2.0) * 0.14);

        pileCtx.save();
        pileCtx.globalAlpha = Math.min(1, maxH / 1.35);
        pileCtx.beginPath();
        pileCtx.moveTo(baseX, baseY);

        // Smooth quadratic curve along the snowdrift crest
        let prevX = baseX;
        let prevY = baseY - h[0];
        pileCtx.lineTo(prevX, prevY);

        for (let i = 1; i < n; i++) {
          const cx = baseX + i * stepX;
          const cy = baseY - h[i];
          const midX = (prevX + cx) * 0.5;
          const midY = (prevY + cy) * 0.5;
          pileCtx.quadraticCurveTo(prevX, prevY, midX, midY);
          prevX = cx;
          prevY = cy;
        }
        pileCtx.lineTo(baseX + pile.width, baseY - h[n - 1]);
        pileCtx.lineTo(baseX + pile.width, baseY);

        // Gentle scalloped snow lip scales up cleanly from 0px as drift deepens
        pileCtx.quadraticCurveTo(
          baseX + pile.width * 0.5,
          baseY + lipDepth,
          baseX,
          baseY
        );
        pileCtx.closePath();

        const grad = pileCtx.createLinearGradient(0, baseY - Math.min(maxH, 260), 0, baseY + Math.max(1, lipDepth));
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.55, "#edf6ff");
        grad.addColorStop(1, "#c8e0f5");

        pileCtx.shadowColor = `rgba(6, 18, 34, ${(0.12 + 0.23 * ramp).toFixed(2)})`;
        pileCtx.shadowBlur = 1 + 5 * ramp;
        pileCtx.shadowOffsetY = 0.5 + 1.5 * ramp;
        pileCtx.fillStyle = grad;
        pileCtx.fill();

        // Crisp icy top highlight rim
        pileCtx.shadowColor = "transparent";
        pileCtx.strokeStyle = `rgba(255, 255, 255, ${(0.45 + 0.4 * ramp).toFixed(2)})`;
        pileCtx.lineWidth = 0.5 + 0.5 * ramp;
        pileCtx.stroke();
        pileCtx.restore();
      }

      // Render burst shed particles on top
      if (burstParticles.length > 0) {
        pileCtx.save();
        for (let i = burstParticles.length - 1; i >= 0; i--) {
          const p = burstParticles[i];
          pileCtx.globalAlpha = Math.max(0, p.alpha);
          pileCtx.fillStyle = "#ffffff";
          pileCtx.beginPath();
          pileCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          pileCtx.fill();
        }
        pileCtx.restore();
      }
    }

    function step(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000));
      lastFrameAt = now;

      // Disable snow on the first two parts of the app (Card Front & Card Inside) AND when On Fire
      const onCardScreen = el.screens.card && el.screens.card.classList.contains("active");
      if (save.onFire || onCardScreen) {
        bgCtx.clearRect(0, 0, width, height);
        pileCtx.clearRect(0, 0, width, height);
        if (burstParticles.length > 0) burstParticles.length = 0;
        window.requestAnimationFrame(step);
        return;
      }

      // Update wind
      if (now >= nextWindSwitchAt) {
        pickNextWind(now);
      }
      const intensity = Math.max(1.0, liveSnowIntensity);
      const windIntensityBoost = Math.pow(intensity, 0.35) * (cheatPatriotsSnow20x ? 1.6 : 1.0);
      currentWindX += (targetWindX * windIntensityBoost - currentWindX) * Math.min(1, dt * 1.4);

      // Maintain falling flake count scaled to liveSnowIntensity
      ensureFlakeCount();

      const speedScale = Math.pow(intensity, 0.55) * (cheatPatriotsSnow20x ? 2.6 : 1.0);

      // Update & draw falling background snow
      bgCtx.clearRect(0, 0, width, height);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const sway = Math.sin(now * 0.001 * f.swayFreq + f.phase) * f.swayAmp;
        f.x += (currentWindX + sway) * dt;
        f.y += f.baseSpeedY * speedScale * dt;

        // Wrap around horizontally and vertically
        if (f.y > height + 16) {
          const fresh = spawnFlake(false);
          flakes[i] = fresh;
        } else if (f.x < -28) {
          f.x = width + 20;
        } else if (f.x > width + 28) {
          f.x = -20;
        }

        bgCtx.globalAlpha = f.opacity;
        bgCtx.fillStyle = "#ffffff";
        bgCtx.beginPath();
        bgCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.globalAlpha = 1;

      // Update burst particles
      for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt; // gravity
        p.alpha -= dt * 1.5;
        if (p.alpha <= 0 || p.y > height + 20) {
          burstParticles.splice(i, 1);
        }
      }

      // Periodically sync visible element ledges
      if (now - lastScanAt > 350) {
        scanLedges();
        lastScanAt = now;
      }

      // Idle accumulation vs melt
      const idleThreshold = cheatPatriotsSnow20x ? PATRIOTS_IDLE_MS : NORMAL_IDLE_MS;
      const isIdle = now - lastInteractionAt >= idleThreshold;

      if (isMelting) {
        meltPiles(dt);
      } else if (isIdle) {
        depositSnow(dt, now);
      }

      drawPiles();
      window.requestAnimationFrame(step);
    }

    // Bind interaction listeners
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", () => {
      scanLedges();
      if (!cheatPatriotsSnow20x) recordInteraction("scroll");
    }, { passive: true });

    ["pointerdown", "touchstart", "wheel"].forEach((evt) => {
      window.addEventListener(evt, () => recordInteraction(evt), { passive: true });
    });

    window.addEventListener("pointermove", (e) => {
      if (lastPointerX === null || lastPointerY === null) {
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        return;
      }
      const dist = Math.hypot(e.clientX - lastPointerX, e.clientY - lastPointerY);
      if (dist > 18) {
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
        recordInteraction("move");
      }
    }, { passive: true });

    resize();
    ensureFlakeCount();
    scanLedges();
    window.requestAnimationFrame(step);

    return {
      clearPiles,
      recordInteraction,
      getWindLabel: () => {
        if (windMode === "left") return "Wind ←";
        if (windMode === "right") return "Wind →";
        return "Calm";
      },
      kickIdleNow: () => {
        isMelting = false;
        lastInteractionAt = performance.now() - NORMAL_IDLE_MS - 1000;
        scanLedges();
      }
    };
  }

  function initSnowfall() {
    snowEngine = createSnowEngine();
  }

  // =========================================================================
  // 12b. SVG CHRISTMAS LIGHTS ENGINE (Active on December 25 or "xmas" debug)
  // =========================================================================
  let xmasLightsEngine = null;

  function isRealChristmasDay() {
    const now = new Date();
    return now.getMonth() === 11 && now.getDate() === 25;
  }

  function shouldShowChristmasLights() {
    return isRealChristmasDay() || cheatForceChristmas;
  }

  function createXmasLightsEngine() {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const BULB_COLORS = ["red", "gold", "green", "blue", "purple"];
    const LIGHT_HOST_SELECTOR = [
      ".holiday-card",
      ".progress-panel",
      ".track-column",
      ".hard-mode-card",
      ".question-card",
      ".results-card"
    ].join(", ");

    let resizeObserver = null;
    let refreshScheduled = false;
    let isShattering = false;
    let pendingRefreshAfterShatter = false;
    let shatterStartRaf = null;

    function buildStringSvg(w, h) {
      const pad = 16;
      const svgW = w + pad * 2;
      const svgH = h + pad * 2;

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "xmas-lights-svg");
      svg.setAttribute("viewBox", `0 0 ${svgW} ${svgH}`);
      svg.setAttribute("aria-hidden", "true");
      svg.dataset.w = String(Math.round(w));
      svg.dataset.h = String(Math.round(h));

      const spacing = window.innerWidth <= 600 ? 30 : 36;
      const margin = 12;
      const xL = pad;
      const xR = pad + w;
      const yT = pad;
      const yB = pad + h;

      // Helper to generate points & scalloped wire path along a straight edge
      const wireSegments = [];
      const bulbs = [];

      function addEdge(x1, y1, x2, y2, nx, ny, baseAngle) {
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 30) return;
        const count = Math.max(2, Math.floor((len - margin * 2) / spacing) + 1);
        const startFrac = margin / len;
        const endFrac = 1 - margin / len;
        const pts = [];

        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : startFrac + (endFrac - startFrac) * (i / (count - 1));
          const px = x1 + (x2 - x1) * t;
          const py = y1 + (y2 - y1) * t;
          pts.push({ x: px, y: py });
        }

        // Scalloped cord path along this edge
        let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        const sag = 3.2;
        const allAnchors = [{ x: x1, y: y1 }, ...pts, { x: x2, y: y2 }];
        for (let i = 0; i < allAnchors.length - 1; i++) {
          const a = allAnchors[i];
          const b = allAnchors[i + 1];
          const mx = (a.x + b.x) * 0.5 + nx * sag;
          const my = (a.y + b.y) * 0.5 + ny * sag;
          d += ` Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        }
        wireSegments.push(d);

        pts.forEach((p, idx) => {
          const wobble = (idx % 2 === 0 ? -10 : 10);
          bulbs.push({
            x: p.x,
            y: p.y,
            angle: baseAngle + wobble
          });
        });
      }

      // Top edge (bulbs hang slightly inward/downward along top border)
      addEdge(xL + 10, yT, xR - 10, yT, 0, 1, 0);
      // Right edge (bulbs drape slightly outward right)
      addEdge(xR, yT + 10, xR, yB - 10, 1, 0, -90);
      // Bottom edge (bulbs hang slightly downward off bottom border)
      addEdge(xR - 10, yB, xL + 10, yB, 0, 1, 0);
      // Left edge (bulbs drape slightly outward left)
      addEdge(xL, yB - 10, xL, yT + 10, -1, 0, 90);

      // Draw dark green wire
      const wirePath = document.createElementNS(SVG_NS, "path");
      wirePath.setAttribute("class", "xmas-wire");
      wirePath.setAttribute("d", wireSegments.join(" "));
      svg.appendChild(wirePath);

      // Draw every SVG C9 bulb
      bulbs.forEach((b, idx) => {
        const color = BULB_COLORS[idx % BULB_COLORS.length];
        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("class", "xmas-bulb");
        g.setAttribute("data-color", color);
        g.setAttribute(
          "transform",
          `translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)}) rotate(${b.angle})`
        );
        g.dataset.bx = b.x.toFixed(2);
        g.dataset.by = b.y.toFixed(2);
        g.dataset.ba = String(b.angle);
        g.style.setProperty("--twinkle-delay", `${((idx % 7) * 0.28).toFixed(2)}s`);

        // Colored radial glow halo
        const halo = document.createElementNS(SVG_NS, "circle");
        halo.setAttribute("class", "bulb-halo");
        halo.setAttribute("cx", "0");
        halo.setAttribute("cy", "8");
        halo.setAttribute("r", "14");
        halo.setAttribute("fill", `url(#xmasGlow-${color})`);

        // Dark green socket
        const socket = document.createElementNS(SVG_NS, "rect");
        socket.setAttribute("class", "bulb-socket");
        socket.setAttribute("x", "-2.2");
        socket.setAttribute("y", "-1");
        socket.setAttribute("width", "4.4");
        socket.setAttribute("height", "4");
        socket.setAttribute("rx", "1");

        // Teardrop C9 glass shell
        const glass = document.createElementNS(SVG_NS, "path");
        glass.setAttribute("class", "bulb-glass");
        glass.setAttribute("d", "M-2.2 2.8 C-4.3 5.9 -4.1 10.9 0 13.2 C4.1 10.9 4.3 5.9 2.2 2.8 Z");

        // Center inner filament core (lights up dimly when Heating Up, full white-hot when On Fire)
        const core = document.createElementNS(SVG_NS, "ellipse");
        core.setAttribute("class", "bulb-core");
        core.setAttribute("cx", "0");
        core.setAttribute("cy", "8.2");
        core.setAttribute("rx", "1.6");
        core.setAttribute("ry", "3.1");

        // Tiny glass specular shine
        const shine = document.createElementNS(SVG_NS, "path");
        shine.setAttribute("class", "bulb-shine");
        shine.setAttribute("d", "M-1.5 5.1 C-2.1 6.7 -2.0 8.5 -1.1 9.8");

        // Jagged broken glass rim left behind after bulb shatters
        const stump = document.createElementNS(SVG_NS, "path");
        stump.setAttribute("class", "bulb-stump");
        stump.setAttribute("d", "M-2.2 2.8 L-2.6 5.2 L-1.1 3.9 L0.1 5.7 L1.2 4.1 L2.5 5.1 L2.2 2.8 Z");

        if (lightsShattered) {
          g.classList.add("is-shattered");
        }

        g.appendChild(halo);
        g.appendChild(socket);
        g.appendChild(stump);
        g.appendChild(glass);
        g.appendChild(core);
        g.appendChild(shine);
        svg.appendChild(g);
      });

      return svg;
    }

    function clearAll() {
      document.querySelectorAll(".xmas-lights-svg").forEach((node) => node.remove());
      document.querySelectorAll(".xmas-lit-host").forEach((elHost) => {
        elHost.classList.remove("xmas-lit-host");
      });
    }

    function refresh() {
      refreshScheduled = false;
      if (isShattering) {
        pendingRefreshAfterShatter = true;
        return;
      }
      syncLightsState();

      if (!shouldShowChristmasLights()) {
        clearAll();
        return;
      }

      const activeScreen = document.querySelector(".screen.active");
      if (!activeScreen) return;

      // Remove lights from hidden screens
      document.querySelectorAll(".screen:not(.active) .xmas-lights-svg").forEach((n) => n.remove());

      const hosts = activeScreen.querySelectorAll(LIGHT_HOST_SELECTOR);
      hosts.forEach((host) => {
        if (!host || host.offsetParent === null) return;
        const w = Math.round(host.offsetWidth);
        const h = Math.round(host.offsetHeight);
        if (w < 60 || h < 40) return;

        host.classList.add("xmas-lit-host");
        if (resizeObserver) {
          resizeObserver.observe(host);
        }

        const existing = host.querySelector(":scope > .xmas-lights-svg");
        if (
          existing &&
          Math.abs(Number(existing.dataset.w) - w) <= 2 &&
          Math.abs(Number(existing.dataset.h) - h) <= 2
        ) {
          return;
        }
        if (existing) existing.remove();
        host.appendChild(buildStringSvg(w, h));
      });
    }

    function scheduleRefresh() {
      if (refreshScheduled) return;
      refreshScheduled = true;
      window.requestAnimationFrame(refresh);
    }

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (shouldShowChristmasLights()) {
          scheduleRefresh();
        }
      });
    }

    // --- Glass Shard Physics Overlay (#shatter-canvas) ---
    const SHARD_PALETTE = {
      red: ["#ff334b", "#ff6b7d", "#c81d32", "#ffd6dc"],
      gold: ["#fdb927", "#ffe074", "#d98f00", "#fff7d1"],
      green: ["#2ecc71", "#7ef0aa", "#19874a", "#d9ffe8"],
      blue: ["#00b4ff", "#66d9ff", "#0074b8", "#dcf5ff"],
      purple: ["#b066ff", "#d6a8ff", "#6d2cb8", "#f3e5ff"]
    };

    const shards = [];
    const sparks = [];
    let shatterTimers = [];
    let shatterRaf = null;
    let shatterLastAt = 0;

    function syncShatterCanvasSize() {
      const c = el.shatterCanvas;
      if (!c) return null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (c.width !== targetW || c.height !== targetH) {
        c.width = targetW;
        c.height = targetH;
      }
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { ctx, w, h };
    }

    function createJaggedPolygon(radius) {
      const sides = 3 + Math.floor(Math.random() * 3); // 3 to 5 jagged points
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2 + (Math.random() - 0.5) * 0.55;
        const r = radius * (0.45 + Math.random() * 0.8);
        pts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r });
      }
      return pts;
    }

    function getBulbScreenPos(bulb) {
      const svg = bulb.closest("svg.xmas-lights-svg");
      if (svg && bulb.dataset.bx !== undefined && bulb.dataset.by !== undefined) {
        const svgRect = svg.getBoundingClientRect();
        const vb = svg.viewBox && svg.viewBox.baseVal;
        if (svgRect.width > 0 && svgRect.height > 0 && vb && vb.width > 0 && vb.height > 0) {
          const bx = Number(bulb.dataset.bx);
          const by = Number(bulb.dataset.by);
          const rad = (Number(bulb.dataset.ba || 0) * Math.PI) / 180;
          // Offset 8 SVG units along bulb's local +Y axis (center of glass shell)
          const gx = bx - Math.sin(rad) * 8;
          const gy = by + Math.cos(rad) * 8;
          return {
            cx: svgRect.left + (gx / vb.width) * svgRect.width,
            cy: svgRect.top + (gy / vb.height) * svgRect.height
          };
        }
      }
      const rect = bulb.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          cx: rect.left + rect.width * 0.5,
          cy: rect.top + rect.height * 0.5
        };
      }
      return null;
    }

    function spawnBulbBurst(cx, cy, colorKey, shardsCount) {
      const palette = SHARD_PALETTE[colorKey] || SHARD_PALETTE.gold;

      // Brief white-hot electrical pop flash
      sparks.push({
        x: cx,
        y: cy,
        r: 4.5,
        maxR: 18 + Math.random() * 8,
        alpha: 0.96,
        color: palette[0]
      });

      // 5-7 jagged glass shards tumbling outward and falling down the screen
      for (let i = 0; i < shardsCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 145;
        const size = 3.0 + Math.random() * 4.0;
        shards.push({
          x: cx + (Math.random() - 0.5) * 6,
          y: cy + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (45 + Math.random() * 95),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 15,
          alpha: 0.98,
          fadeRate: 0.12 + Math.random() * 0.14,
          color: palette[Math.floor(Math.random() * palette.length)],
          pts: createJaggedPolygon(size)
        });
      }

      if (!shatterRaf) {
        shatterLastAt = performance.now();
        shatterRaf = window.requestAnimationFrame(stepShatter);
      }
    }

    function stepShatter(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - shatterLastAt) / 1000));
      shatterLastAt = now;

      const surface = syncShatterCanvasSize();
      if (!surface || !surface.ctx) {
        shatterRaf = null;
        return;
      }
      const { ctx, w, h } = surface;
      ctx.clearRect(0, 0, w, h);

      // Draw pop flash sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.r += (sp.maxR - sp.r) * Math.min(1, dt * 18);
        sp.alpha -= dt * 6.2;
        if (sp.alpha <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.alpha);
        const grad = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.45, sp.color);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & draw falling jagged glass shards
      const gravity = 820;
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.vx *= Math.pow(0.93, dt * 10);
        s.vy += gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;

        // Keep shards visible while dropping across the screen, fade out near bottom
        if (s.y > h * 0.78) {
          s.alpha -= dt * 1.65;
        } else {
          s.alpha -= dt * s.fadeRate;
        }

        if (s.alpha <= 0 || s.y > h + 40 || s.x < -50 || s.x > w + 50) {
          shards.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, s.alpha);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.beginPath();
        ctx.moveTo(s.pts[0].x, s.pts[0].y);
        for (let k = 1; k < s.pts.length; k++) {
          ctx.lineTo(s.pts[k].x, s.pts[k].y);
        }
        ctx.closePath();
        ctx.fillStyle = s.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
        ctx.lineWidth = 0.85;
        ctx.stroke();
        ctx.restore();
      }

      if (shards.length > 0 || sparks.length > 0) {
        shatterRaf = window.requestAnimationFrame(stepShatter);
      } else {
        ctx.clearRect(0, 0, w, h);
        shatterRaf = null;
      }
    }

    function cancelPendingShatters() {
      if (shatterStartRaf !== null) {
        window.cancelAnimationFrame(shatterStartRaf);
        shatterStartRaf = null;
      }
      shatterTimers.forEach((id) => clearTimeout(id));
      shatterTimers = [];
      isShattering = false;
      pendingRefreshAfterShatter = false;
    }

    function runShatterCascade(forceSound) {
      shatterStartRaf = null;

      // Sync SVG strings once to the settled post-answer card height BEFORE locking ResizeObserver
      isShattering = false;
      const savedShattered = lightsShattered;
      lightsShattered = false;
      refresh();
      lightsShattered = savedShattered;

      const activeScreen = document.querySelector(".screen.active");
      const bulbNodes = activeScreen
        ? Array.from(activeScreen.querySelectorAll(".xmas-bulb:not(.is-shattered)"))
        : [];

      if (bulbNodes.length === 0) {
        syncLightsState();
        return;
      }

      // Lock out ResizeObserver SVG rebuilds so bulbs stay connected through the entire cascade
      isShattering = true;
      pendingRefreshAfterShatter = false;
      syncLightsState();

      // Snapshot every bulb's exact screen coordinates & color up front
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const snapshots = bulbNodes.map((bulb) => {
        const pos = getBulbScreenPos(bulb);
        return {
          bulb,
          color: bulb.getAttribute("data-color") || "gold",
          cx: pos ? pos.cx : null,
          cy: pos ? pos.cy : null
        };
      });

      sfx.bulbShatter(forceSound);

      const cascadeSpanMs = 260;

      snapshots.forEach((snap, idx) => {
        const baseDelay =
          snapshots.length <= 1 ? 0 : (idx / (snapshots.length - 1)) * cascadeSpanMs;
        const delay = Math.max(0, Math.round(baseDelay + (Math.random() - 0.5) * 26));

        const tid = setTimeout(() => {
          let cx = snap.cx;
          let cy = snap.cy;
          if (snap.bulb && snap.bulb.isConnected) {
            const livePos = getBulbScreenPos(snap.bulb);
            if (livePos) {
              cx = livePos.cx;
              cy = livePos.cy;
            }
            snap.bulb.classList.add("is-shattered");
          }

          if (
            cx !== null &&
            cy !== null &&
            cy > -60 &&
            cy < vh + 60 &&
            cx > -60 &&
            cx < vw + 60
          ) {
            // Every single bulb on screen gets 5-7 glass shard particles
            const shardsCount = 5 + Math.floor(Math.random() * 3);
            spawnBulbBurst(cx, cy, snap.color, shardsCount);
          }
        }, delay);
        shatterTimers.push(tid);
      });

      const finalTid = setTimeout(() => {
        isShattering = false;
        syncLightsState();
        if (pendingRefreshAfterShatter) {
          pendingRefreshAfterShatter = false;
          refresh();
        }
      }, cascadeSpanMs + 50);
      shatterTimers.push(finalTid);
    }

    function triggerShatter(forceSound = false) {
      cancelPendingShatters();
      lightsShattered = true;
      // Wait 1 animation frame so synchronous layout updates (feedback banner, Next button, badges)
      // finish before capturing every bulb's settled position and locking the cascade.
      isShattering = true;
      syncLightsState();
      shatterStartRaf = window.requestAnimationFrame(() => runShatterCascade(forceSound));
    }

    function repairAll() {
      cancelPendingShatters();
      document.querySelectorAll(".xmas-bulb.is-shattered").forEach((b) => {
        b.classList.remove("is-shattered");
      });
      syncLightsState();
    }

    window.addEventListener("resize", scheduleRefresh);
    refresh();

    return {
      refresh,
      scheduleRefresh,
      clearAll,
      triggerShatter,
      repairAll,
      isShatteringNow: () => isShattering
    };
  }

  function initXmasLights() {
    xmasLightsEngine = createXmasLightsEngine();
  }

  // =========================================================================
  // 12c. 20-BULB TRIVIA SCOREBOARD BORDER LIGHTS (Active when Xmas mode is OFF)
  //      White = Current | Green = Right | Red = Wrong | Dim = Upcoming
  // =========================================================================
  let questionBulbsEngine = null;

  function createQuestionBulbsEngine() {
    const SVG_NS = "http://www.w3.org/2000/svg";
    let resizeObserver = null;
    let refreshScheduled = false;

    function clear() {
      if (!el.questionCard) return;
      el.questionCard.classList.remove("has-score-bulbs");
      el.questionCard.querySelectorAll(":scope > .q-border-bulbs-svg").forEach((n) => n.remove());
    }

    function getBulbState(idx) {
      if (!activeRun) return "pending";
      const st = Array.isArray(activeRun.dotStates) ? activeRun.dotStates[idx] : "pending";
      if (st === "correct") return "correct";
      if (st === "hailmary") return "hailmary";
      if (st === "wrong") return "wrong";
      if (idx === activeRun.currentIndex) return "current";
      return "pending";
    }

    function getHaloFill(state) {
      if (state === "current") return "url(#qBulbGlow-white)";
      if (state === "correct" || state === "hailmary") return "url(#qBulbGlow-green)";
      if (state === "wrong") return "url(#qBulbGlow-red)";
      return "none";
    }

    function buildQuestionBulbsSvg(w, h, count) {
      const pad = 16;
      const svgW = w + pad * 2;
      const svgH = h + pad * 2;

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "q-border-bulbs-svg");
      svg.setAttribute("viewBox", `0 0 ${svgW} ${svgH}`);
      svg.setAttribute("aria-hidden", "true");
      svg.dataset.w = String(Math.round(w));
      svg.dataset.h = String(Math.round(h));
      svg.dataset.count = String(count);

      const xL = pad;
      const xR = pad + w;
      const yT = pad;
      const yB = pad + h;

      // Distribute exact count (e.g., 20) bulbs proportionally around all 4 sides clockwise
      const total = Math.max(4, count);
      const half = Math.floor(total / 2);
      const extra = total % 2;
      const ratio = w / Math.max(1, w + h);
      const hCount = Math.max(2, Math.min(half - 2, Math.round(half * ratio)));
      const vCount = Math.max(1, half - hCount);
      const topCount = hCount + extra;
      const rightCount = vCount;
      const bottomCount = hCount;
      const leftCount = total - topCount - rightCount - bottomCount;

      const wireSegments = [];
      const bulbs = [];

      function addEdge(x1, y1, x2, y2, nx, ny, baseAngle, edgeCount) {
        if (edgeCount <= 0) return;
        const len = Math.hypot(x2 - x1, y2 - y1);
        const pts = [];
        for (let i = 0; i < edgeCount; i++) {
          // Even cell centers along the edge so corners stay clean and spacing is uniform
          const t = (i + 0.5) / edgeCount;
          pts.push({
            x: x1 + (x2 - x1) * t,
            y: y1 + (y2 - y1) * t
          });
        }

        let d = `M ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        const sag = 2.6;
        const anchors = [{ x: x1, y: y1 }, ...pts, { x: x2, y: y2 }];
        for (let i = 0; i < anchors.length - 1; i++) {
          const a = anchors[i];
          const b = anchors[i + 1];
          const mx = (a.x + b.x) * 0.5 + nx * sag;
          const my = (a.y + b.y) * 0.5 + ny * sag;
          d += ` Q ${mx.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
        }
        wireSegments.push(d);

        pts.forEach((p, idx) => {
          const wobble = idx % 2 === 0 ? -7 : 7;
          bulbs.push({
            x: p.x,
            y: p.y,
            angle: baseAngle + wobble
          });
        });
      }

      // Clockwise around the card border starting from Top-Left (Q1 -> Q20)
      addEdge(xL + 12, yT, xR - 12, yT, 0, 1, 0, topCount);
      addEdge(xR, yT + 12, xR, yB - 12, 1, 0, -90, rightCount);
      addEdge(xR - 12, yB, xL + 12, yB, 0, 1, 0, bottomCount);
      addEdge(xL, yB - 12, xL, yT + 12, -1, 0, 90, leftCount);

      const wirePath = document.createElementNS(SVG_NS, "path");
      wirePath.setAttribute("class", "q-border-wire");
      wirePath.setAttribute("d", wireSegments.join(" "));
      svg.appendChild(wirePath);

      bulbs.forEach((b, idx) => {
        const state = getBulbState(idx);
        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("class", "q-border-bulb");
        g.setAttribute("data-q-index", String(idx));
        g.setAttribute("data-state", state);
        g.setAttribute(
          "transform",
          `translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)}) rotate(${b.angle})`
        );

        const halo = document.createElementNS(SVG_NS, "circle");
        halo.setAttribute("class", "qbulb-halo");
        halo.setAttribute("cx", "0");
        halo.setAttribute("cy", "8.4");
        halo.setAttribute("r", "15");
        halo.setAttribute("fill", getHaloFill(state));

        const socket = document.createElementNS(SVG_NS, "rect");
        socket.setAttribute("class", "qbulb-socket");
        socket.setAttribute("x", "-2.4");
        socket.setAttribute("y", "-1");
        socket.setAttribute("width", "4.8");
        socket.setAttribute("height", "4.2");
        socket.setAttribute("rx", "1");

        const glass = document.createElementNS(SVG_NS, "path");
        glass.setAttribute("class", "qbulb-glass");
        glass.setAttribute("d", "M-2.4 2.9 C-5.0 6.1 -4.8 11.4 0 13.7 C4.8 11.4 5.0 6.1 2.4 2.9 Z");

        const core = document.createElementNS(SVG_NS, "ellipse");
        core.setAttribute("class", "qbulb-core");
        core.setAttribute("cx", "0");
        core.setAttribute("cy", "8.4");
        core.setAttribute("rx", "1.8");
        core.setAttribute("ry", "3.2");

        const shine = document.createElementNS(SVG_NS, "path");
        shine.setAttribute("class", "qbulb-shine");
        shine.setAttribute("d", "M-1.7 5.2 C-2.4 6.8 -2.2 8.7 -1.2 10.0");

        g.appendChild(halo);
        g.appendChild(socket);
        g.appendChild(glass);
        g.appendChild(core);
        g.appendChild(shine);
        svg.appendChild(g);
      });

      return svg;
    }

    function syncStatesInPlace(svg) {
      const nodes = svg.querySelectorAll(".q-border-bulb");
      nodes.forEach((g) => {
        const idx = Number(g.getAttribute("data-q-index") || 0);
        const state = getBulbState(idx);
        if (g.getAttribute("data-state") !== state) {
          g.setAttribute("data-state", state);
        }
        const halo = g.querySelector(".qbulb-halo");
        if (halo) {
          const fill = getHaloFill(state);
          if (halo.getAttribute("fill") !== fill) {
            halo.setAttribute("fill", fill);
          }
        }
      });
    }

    function refresh() {
      refreshScheduled = false;
      const gameActive = el.screens.game && el.screens.game.classList.contains("active");
      if (!el.questionCard || !gameActive || !activeRun || shouldShowChristmasLights()) {
        clear();
        return;
      }

      const w = Math.round(el.questionCard.offsetWidth);
      const h = Math.round(el.questionCard.offsetHeight);
      if (w < 80 || h < 60) return;

      const count = activeRun.questions.length || CONFIG.questionsPerRun;
      el.questionCard.classList.add("has-score-bulbs");
      if (resizeObserver) {
        resizeObserver.observe(el.questionCard);
      }

      const existing = el.questionCard.querySelector(":scope > .q-border-bulbs-svg");
      if (
        existing &&
        Math.abs(Number(existing.dataset.w) - w) <= 2 &&
        Math.abs(Number(existing.dataset.h) - h) <= 2 &&
        Number(existing.dataset.count) === count
      ) {
        syncStatesInPlace(existing);
        return;
      }

      if (existing) existing.remove();
      el.questionCard.appendChild(buildQuestionBulbsSvg(w, h, count));
    }

    function scheduleRefresh() {
      if (refreshScheduled) return;
      refreshScheduled = true;
      window.requestAnimationFrame(refresh);
    }

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (!shouldShowChristmasLights() && el.screens.game && el.screens.game.classList.contains("active")) {
          scheduleRefresh();
        }
      });
    }

    window.addEventListener("resize", scheduleRefresh);

    return {
      refresh,
      scheduleRefresh,
      clear
    };
  }

  function initQuestionBulbs() {
    questionBulbsEngine = createQuestionBulbsEngine();
  }


  function launchConfetti() {
    const canvas = el.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#D50A0A", "#FF7900", "#0A52A3", "#E31837", "#FFB81C", "#552583", "#FDB927", "#FFFFFF"];
    const pieces = Array.from({ length: 110 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 180,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frame += 1;
      if (frame < 130) {
        window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    window.requestAnimationFrame(tick);
  }

  // =========================================================================
  // 13. EVENT LISTENERS
  // =========================================================================
  function bindEvents() {
    // Card interactions (3D book-fold & holiday wax seal)
    el.btnOpenCard.addEventListener("click", triggerCardBookOpen);

    el.btnEnterGame.addEventListener("click", () => {
      renderHub();
      showScreen("hub", "xmas");
    });

    el.btnBackToCard.addEventListener("click", () => {
      resetCardCoverVisuals(false);
      showScreen("card", "xmas");
    });

    // Resume / Discard auto-saved mid-round run
    if (el.btnResumeRun) {
      el.btnResumeRun.addEventListener("click", resumeSavedRun);
    }
    if (el.btnDiscardRun) {
      el.btnDiscardRun.addEventListener("click", () => {
        clearSavedActiveRun();
        renderHub();
        showToast("Saved round discarded.");
      });
    }

    // Sideline Locker Room modal
    if (el.btnLockerRoom) {
      el.btnLockerRoom.addEventListener("click", () => openLockerRoom());
    }
    if (el.btnCloseLocker) {
      el.btnCloseLocker.addEventListener("click", closeLockerRoom);
    }
    if (el.modalLocker) {
      el.modalLocker.addEventListener("click", (e) => {
        if (e.target === el.modalLocker) closeLockerRoom();
      });
    }
    if (el.btnLockerRandom) {
      el.btnLockerRandom.addEventListener("click", () => {
        lockerState.rows = pickCrewRows(lockerState.eraId, "random", lockerState.rows);
        sfx.lifeline();
        renderLockerRoom();
      });
    }
    if (el.btnLockerFire) {
      el.btnLockerFire.addEventListener("click", () => {
        lockerState.firePreview = !lockerState.firePreview;
        sfx.lifeline();
        renderLockerRoom();
      });
    }

    // Secret Vault Champion Final Note modal
    if (el.btnChampionNote) {
      el.btnChampionNote.addEventListener("click", () => openChampionNoteModal(true));
    }
    if (el.btnResultsChampionNote) {
      el.btnResultsChampionNote.addEventListener("click", () => openChampionNoteModal(true));
    }
    if (el.btnCloseChampion) {
      el.btnCloseChampion.addEventListener("click", closeChampionNoteModal);
    }
    if (el.modalChampion) {
      el.modalChampion.addEventListener("click", (e) => {
        if (e.target === el.modalChampion) closeChampionNoteModal();
      });
    }

    // Hidden 5-tap Dev Unlock on Hub Title
    el.hubTitle.addEventListener("click", () => {
      titleTapCount += 1;
      clearTimeout(titleTapTimer);
      titleTapTimer = setTimeout(() => {
        titleTapCount = 0;
      }, 2500);

      if (titleTapCount >= 5) {
        titleTapCount = 0;
        save.devUnlocked = !save.devUnlocked;
        persistSave();
        renderHub();
        showToast(
          save.devUnlocked
            ? "Dev Mode ON — Hard Mode unlocked!"
            : "Dev Mode OFF — Normal progression restored."
        );
      }
    });

    // Sound toggle (shared between Hub & Gameplay topbar)
    function toggleSoundSetting() {
      unlockMobileAudio();
      save.soundEnabled = !save.soundEnabled;
      persistSave();
      syncSoundButtons();
      showToast(save.soundEnabled ? "Sound ON" : "Sound OFF");
    }
    el.btnSoundToggle.addEventListener("click", toggleSoundSetting);
    if (el.btnGameSound) {
      el.btnGameSound.addEventListener("click", toggleSoundSetting);
    }

    // Reset progress
    el.btnResetProgress.addEventListener("click", () => {
      const ok = window.confirm("Reset all saved high scores and cleared eras on this device?");
      if (!ok) return;
      const keepSound = save.soundEnabled;
      save = createDefaultSave();
      save.soundEnabled = keepSound;
      liveSnowIntensity = 1.0;
      isHeatingUp = false;
      clearSavedActiveRun();
      persistSave();
      repairChristmasLights();
      applyOnFireVisuals();
      renderHub();
      showToast("Saved progress reset.");
    });

    // First-time On Fire modal (cannot close while 5-second lock is active)
    el.btnCloseOnFire.addEventListener("click", closeOnFireModal);
    el.modalOnFire.addEventListener("click", (e) => {
      if (e.target === el.modalOnFire && !onFireModalLocked) {
        closeOnFireModal();
      }
    });

    // Backup modal
    el.btnBackup.addEventListener("click", openBackupModal);
    el.btnCloseBackup.addEventListener("click", () => el.modalBackup.classList.add("hidden"));
    el.modalBackup.addEventListener("click", (e) => {
      if (e.target === el.modalBackup) el.modalBackup.classList.add("hidden");
    });

    el.btnCopyBackup.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(el.backupExportInput.value);
        el.backupStatus.textContent = "Backup code copied to clipboard!";
      } catch {
        el.backupExportInput.select();
        el.backupStatus.textContent = "Selected code — press Ctrl+C / Cmd+C to copy.";
      }
    });

    el.btnImportBackup.addEventListener("click", () => {
      try {
        const restored = decodeSaveCode(el.backupImportInput.value);
        save.bestScores = restored.bestScores;
        if (restored.snowBaseIntensity !== null) {
          save.snowBaseIntensity = restored.snowBaseIntensity;
          liveSnowIntensity = restored.snowBaseIntensity;
        }
        if (restored.totalCorrect !== null) save.totalCorrect = restored.totalCorrect;
        if (restored.totalAnswered !== null) save.totalAnswered = restored.totalAnswered;
        if (restored.bestStreak !== null) save.bestStreak = restored.bestStreak;
        persistSave();
        renderHub();
        el.backupExportInput.value = encodeSaveCode();
        el.backupStatus.textContent = "Progress restored successfully!";
        showToast("Save code restored!");
      } catch {
        el.backupStatus.textContent = "Invalid backup code — double-check and try again.";
      }
    });

    // Gameplay (auto-saves progress so Kristin can safely return to Hub & resume later!)
    el.btnQuitGame.addEventListener("click", () => {
      if (activeRun) {
        persistActiveRun();
      }
      activeRun = null;
      isHeatingUp = false;
      liveSnowIntensity = save.snowBaseIntensity;
      syncLightsState();
      syncCheatBadges();
      renderHub();
      showScreen("hub", "xmas");
      showToast("Round paused & saved - tap Resume anytime!");
    });

    el.llFifty.addEventListener("click", useFiftyFifty);
    el.llDouble.addEventListener("click", useDoubleDip);
    el.llSwap.addEventListener("click", useSwapQuestion);
    el.llHailMary.addEventListener("click", useHailMary);
    el.btnNextQuestion.addEventListener("click", advanceQuestion);

    function handleRerollSprites() {
      if (!activeRun) return;
      sfx.lifeline();
      renderGameSidelineCrew(activeGameSpriteState.eraId, "random", true);
    }
    if (el.qSpriteStage) {
      el.qSpriteStage.addEventListener("click", handleRerollSprites);
      el.qSpriteStage.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleRerollSprites();
        }
      });
    }

    // Results
    if (el.btnShareScore) {
      el.btnShareScore.addEventListener("click", async () => {
        const summary = buildShareableScoreText();
        if (!summary) return;
        if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
          try {
            await navigator.share({ title: "Kristin's Sports Trivia Vault", text: summary });
            return;
          } catch {
            // User canceled or share unsupported; fall back to clipboard
          }
        }
        try {
          await navigator.clipboard.writeText(summary);
          showToast("Score card copied! Paste it into a text!");
        } catch {
          window.prompt("Copy your score card:", summary);
        }
      });
    }

    el.btnPlayAgain.addEventListener("click", () => {
      if (activeRun) startRun(activeRun.mode.id);
    });

    el.btnResultsHub.addEventListener("click", () => {
      activeRun = null;
      renderHub();
      showScreen("hub", "xmas");
    });

    // Keyboard shortcuts + "chiefs" (infinite lifelines) & "patriots" (20x snow speed) debug codes
    document.addEventListener("keydown", (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      // Rolling letter buffer for debug cheat codes
      if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key && e.key.length === 1 && /^[a-z]$/i.test(e.key)) {
        cheatKeyBuffer = (cheatKeyBuffer + e.key.toLowerCase()).slice(-12);

        if (cheatKeyBuffer.endsWith("chiefs")) {
          cheatKeyBuffer = "";
          cheatInfiniteLifelines = !cheatInfiniteLifelines;
          syncCheatBadges();
          if (cheatInfiniteLifelines) {
            sfx.cheatOn();
            showToast("CHIEFS MODE ON — Infinite Lifelines!");
          } else {
            sfx.cheatOff();
            showToast("CHIEFS MODE OFF — Normal Lifelines.");
          }
          if (activeRun) {
            renderLifelines();
          }
          return;
        }

        if (cheatKeyBuffer.endsWith("patriots")) {
          cheatKeyBuffer = "";
          cheatPatriotsSnow20x = !cheatPatriotsSnow20x;
          if (cheatPatriotsSnow20x) {
            sfx.patriotsOn();
            if (snowEngine) snowEngine.kickIdleNow();
            syncCheatBadges();
            showToast(`PATRIOTS MODE ON — 20x Snow Accumulation (${Math.round(liveSnowIntensity * 100)}%)!`);
          } else {
            sfx.patriotsOff();
            syncCheatBadges();
            showToast("PATRIOTS MODE OFF — Normal Snow Speed.");
          }
          return;
        }

        if (cheatKeyBuffer.endsWith("heat")) {
          cheatKeyBuffer = "";
          if (save.onFire) {
            setOnFire(false);
          }
          if (!activeRun && lightsShattered) {
            repairChristmasLights();
          }
          isHeatingUp = true;
          syncLightsState();
          playVoiceClip("heatingUp", true);
          if (activeRun) {
            activeRun.streak = 2;
            showFeedback("info", "HE'S HEATING UP! (Debug — next right answer ignites On Fire!)");
          }
          showToast("HE'S HEATING UP! (Debug)");
          return;
        }

        if (cheatKeyBuffer.endsWith("fire")) {
          cheatKeyBuffer = "";
          const nextState = !save.onFire;
          const activeTeam = activeRun ? activeRun.mode.team : "MIX";
          if (nextState) {
            playVoiceClip("onFire", true);
            setOnFire(true, activeTeam, true);
            if (activeRun) {
              activeRun.streak = Math.max(3, activeRun.streak);
            }
            showToast("HE'S ON FIRE! (Debug — Neon Glow ON)");
          } else {
            isHeatingUp = false;
            setOnFire(false);
            if (!activeRun && lightsShattered) {
              repairChristmasLights();
            }
            sfx.fireOff();
            if (activeRun) {
              activeRun.streak = 0;
            }
            showToast("ON FIRE OFF.");
          }
          return;
        }

        if (cheatKeyBuffer.endsWith("xmas")) {
          cheatKeyBuffer = "";
          cheatForceChristmas = !cheatForceChristmas;
          syncCheatBadges();
          if (xmasLightsEngine) {
            xmasLightsEngine.refresh();
          }
          if (questionBulbsEngine) {
            questionBulbsEngine.refresh();
          }
          if (cheatForceChristmas) {
            sfx.xmasOn();
            showToast("CHRISTMAS DAY LIGHTS ON (Debug)!");
          } else {
            sfx.fireOff();
            showToast("CHRISTMAS DAY LIGHTS OFF (Auto on Dec 25).");
          }
          return;
        }

        // --- V9 INDIVIDUAL FEATURE DEBUG CODES ---

        // 1. "resume": Seed a realistic mid-round auto-save at Q14/20 & show Hub Resume banner
        if (cheatKeyBuffer.endsWith("resume")) {
          cheatKeyBuffer = "";
          const demoMode = MODES.find((m) => m.id === "TB-GRUDEN");
          const demoPool = getPoolForMode(demoMode);
          const demoDeck = buildAntiRepeatDeck(demoMode, demoPool);
          const drawCount = Math.min(CONFIG.questionsPerRun, demoDeck.length);
          const dotStates = new Array(drawCount).fill("pending");
          const demoIcons = [];
          let demoScore = 0;
          let demoCorrect = 0;
          for (let i = 0; i < 13 && i < drawCount; i++) {
            if (i === 6) {
              dotStates[i] = "hailmary";
              demoIcons.push("🌟");
              demoScore += 2;
              demoCorrect += 1;
            } else if (i === 3 || i === 8 || i === 11) {
              dotStates[i] = "wrong";
              demoIcons.push("🟥");
            } else {
              dotStates[i] = "correct";
              demoIcons.push("🟩");
              demoScore += 1;
              demoCorrect += 1;
            }
          }
          activeRun = {
            mode: demoMode,
            poolSize: demoPool.length,
            questions: demoDeck.slice(0, drawCount),
            swapDeck: demoDeck.slice(drawCount),
            currentIndex: Math.min(13, drawCount - 1),
            score: demoScore,
            correctCount: demoCorrect,
            streak: 1,
            maxStreak: 4,
            clinchedToastShown: false,
            hailMaryHits: 1,
            outcomeIcons: demoIcons,
            dotStates,
            teamStats: createEmptyTeamStats(),
            missed: [],
            lifelines: { fifty: true, doubleDip: false, swap: false, hailMary: true },
            qState: createFreshQState()
          };
          persistActiveRun();
          activeRun = null;
          renderHub();
          showScreen("hub", "xmas");
          sfx.cheatOn();
          showToast("DEBUG [resume]: Seeded mid-round save (Q14/20) on Hub!");
          return;
        }

        // 2. "dots": Jump into a live Q16/20 demo with 15 mixed green/gold/red dots on the scoreboard strip
        if (cheatKeyBuffer.endsWith("dots")) {
          cheatKeyBuffer = "";
          const targetMode = activeRun ? activeRun.mode : MODES.find((m) => m.id === "KC-MAHOMES");
          const pool = getPoolForMode(targetMode);
          const deck = buildAntiRepeatDeck(targetMode, pool);
          const drawCount = Math.min(CONFIG.questionsPerRun, deck.length);
          const pattern = [
            "correct", "correct", "wrong", "correct", "hailmary",
            "correct", "correct", "wrong", "correct", "correct",
            "correct", "wrong", "correct", "correct", "correct"
          ];
          const dotStates = new Array(drawCount).fill("pending");
          const icons = [];
          let sc = 0;
          let cc = 0;
          for (let i = 0; i < 15 && i < drawCount; i++) {
            dotStates[i] = pattern[i];
            if (pattern[i] === "hailmary") { sc += 2; cc += 1; icons.push("🌟"); }
            else if (pattern[i] === "correct") { sc += 1; cc += 1; icons.push("🟩"); }
            else { icons.push("🟥"); }
          }
          activeRun = {
            mode: targetMode,
            poolSize: pool.length,
            questions: deck.slice(0, drawCount),
            swapDeck: deck.slice(drawCount),
            currentIndex: Math.min(15, drawCount - 1),
            score: sc,
            correctCount: cc,
            streak: 3,
            maxStreak: 3,
            clinchedToastShown: false,
            hailMaryHits: 1,
            outcomeIcons: icons,
            dotStates,
            teamStats: createEmptyTeamStats(),
            missed: [],
            lifelines: { fifty: false, doubleDip: false, swap: false, hailMary: true },
            qState: createFreshQState()
          };
          persistActiveRun();
          showScreen("game", getThemeForMode(targetMode));
          renderQuestion();
          sfx.cheatOn();
          showToast("DEBUG [dots]: Loaded 20-dot scoreboard showcase (Q16/20, 13 pts)!");
          return;
        }

        // 3. "split": Open a live Hard Mode Results screen showcasing the 4-Team Breakdown panel
        if (cheatKeyBuffer.endsWith("split")) {
          cheatKeyBuffer = "";
          const hmMode = MODES.find((m) => m.id === "HARD-MODE");
          const hmPool = getPoolForMode(hmMode);
          const sampleQs = hmPool.slice(0, 20);
          const sampleMissed = [
            {
              teamLabel: "Tampa Bay Buccaneers • Dungy/Gruden",
              categoryLabel: "Front Office",
              question: sampleQs[0] ? sampleQs[0].question : "Sample Hard Mode Question",
              chosen: sampleQs[0] ? sampleQs[0].options[(sampleQs[0].answerIndex + 1) % 4] : "Sample Guess",
              correct: sampleQs[0] ? sampleQs[0].options[sampleQs[0].answerIndex] : "Sample Answer"
            }
          ];
          activeRun = {
            mode: hmMode,
            poolSize: hmPool.length,
            questions: sampleQs,
            swapDeck: [],
            currentIndex: 19,
            score: 17,
            correctCount: 16,
            streak: 4,
            maxStreak: 6,
            clinchedToastShown: true,
            hailMaryHits: 1,
            outcomeIcons: ["🟩","🟩","🟩","🟥","🌟","🟩","🟩","🟩","🟥","🟩","🟩","🟩","🟥","🟩","🟩","🟩","🟥","🟩","🟩","🟩"],
            dotStates: new Array(20).fill("correct"),
            teamStats: {
              TB:  { correct: 4, total: 5 },
              IND: { correct: 5, total: 5 },
              KC:  { correct: 4, total: 5 },
              LAL: { correct: 3, total: 5 }
            },
            missed: sampleMissed,
            lifelines: { fifty: true, doubleDip: false, swap: false, hailMary: true },
            qState: createFreshQState()
          };
          // Preview screen without overwriting permanent high scores
          showScreen("results", "hard");
          updateGameWatermark(true, "KC", "hard");
          renderResultsSidelineCrew("HARD-MODE", true);
          el.resultsTrophy.textContent = "★";
          el.resultsHeading.textContent = "Hard Mode Conquered! (Debug)";
          el.resultsSubtext.textContent = "Previewing the 4-team Hard Mode breakdown panel.";
          el.resultsUnlockBanner.classList.add("hidden");
          el.resScore.textContent = "17 pts";
          el.resAccuracy.textContent = "16 / 20";
          if (el.resStreak) el.resStreak.textContent = "6 in a row";
          el.resBest.textContent = `${Math.max(17, getBestScore("HARD-MODE"))} pts`;
          renderTeamBreakdownPanel(activeRun.teamStats, true);
          el.missedSection.classList.remove("hidden");
          el.missedList.textContent = "";
          sampleMissed.forEach((item) => {
            const div = document.createElement("div");
            div.className = "missed-item";
            div.innerHTML = `<span class="missed-meta">${item.teamLabel} • ${item.categoryLabel}</span><p class="missed-q">${item.question}</p><p class="missed-your">Your guess: ${item.chosen}</p><p class="missed-right">Correct answer: ${item.correct}</p>`;
            el.missedList.appendChild(div);
          });
          sfx.cheatOn();
          showToast("DEBUG [split]: Hard Mode 4-Team Breakdown preview!");
          return;
        }

        // 4. "quips": Cycle and preview era-specific right/wrong one-liners on any screen
        if (cheatKeyBuffer.endsWith("quips")) {
          cheatKeyBuffer = "";
          const eraOrder = ["TB-GRUDEN", "TB-BRADY", "IND-MANNING", "KC-MAHOMES", "LAL-2000S"];
          const eraId = activeRun
            ? resolveEraIdForQuestion(activeRun.questions[activeRun.currentIndex], activeRun.mode)
            : eraOrder[Math.floor(quipDebugCursor / 2) % eraOrder.length];
          const isWin = quipDebugCursor % 2 === 0;
          quipDebugCursor += 1;
          const sampleQuip = getEraQuip(eraId, isWin);
          const modeLabel = (MODES.find((m) => m.id === eraId) || { label: eraId }).label;
          if (el.screens.game.classList.contains("active") && activeRun) {
            showFeedback(isWin ? "correct" : "wrong", `[${isWin ? "WIN" : "MISS"} QUIP] ${sampleQuip}`);
          }
          if (isWin) sfx.correct(eraId === "LAL-2000S" ? "LAL" : "TB");
          else sfx.wrong();
          showToast(`DEBUG [quips] ${modeLabel}: ${sampleQuip}`);
          return;
        }

        // 5. "locker": Unlock all 5 crews in the Sideline Locker Room & open it immediately
        if (cheatKeyBuffer.endsWith("locker")) {
          cheatKeyBuffer = "";
          cheatLockerUnlock = true;
          renderHub();
          openLockerRoom(activeRun ? resolveEraIdForQuestion(activeRun.questions[activeRun.currentIndex], activeRun.mode) : "LAL-2000S");
          sfx.cheatOn();
          showToast("DEBUG [locker]: All 5 Sideline Locker Room crews unlocked!");
          return;
        }

        // 6. "champ": Preview the Secret Vault Champion Final Note modal + confetti
        if (cheatKeyBuffer.endsWith("champ")) {
          cheatKeyBuffer = "";
          openChampionNoteModal(true);
          showToast("DEBUG [champ]: Secret Vault Champion Final Note opened!");
          return;
        }

        // 7. "sfx": Play both Sport-Specific Web Audio SFX back-to-back (Football then Basketball)
        if (cheatKeyBuffer.endsWith("sfx")) {
          cheatKeyBuffer = "";
          unlockMobileAudio();
          sfx.correctFootball(true);
          showToast("DEBUG [sfx]: Playing NFL Whistle/Brass -> NBA Swish/Organ!");
          setTimeout(() => {
            sfx.correctBasketball(true);
          }, 680);
          return;
        }

        // 8. "seal": Jump to Card Front with the 3D Holiday Wax Seal reset & shimmering
        if (cheatKeyBuffer.endsWith("seal")) {
          cheatKeyBuffer = "";
          closeLockerRoom();
          closeChampionNoteModal();
          showScreen("card", "xmas");
          resetCardCoverVisuals(true);
          sfx.lifeline();
          showToast("DEBUG [seal]: Card cover reset - tap the wax seal to test 3D fold!");
          return;
        }
      } else if (snowEngine) {
        snowEngine.recordInteraction("keydown");
      }

      if (el.modalOnFire && !el.modalOnFire.classList.contains("hidden")) {
        if ((e.key === "Escape" || e.key === "Enter" || e.key === " ") && !onFireModalLocked) {
          e.preventDefault();
          closeOnFireModal();
        }
        return;
      }
      if (e.key === "Escape") {
        if (el.modalLocker && !el.modalLocker.classList.contains("hidden")) {
          e.preventDefault();
          closeLockerRoom();
          return;
        }
        if (el.modalChampion && !el.modalChampion.classList.contains("hidden")) {
          e.preventDefault();
          closeChampionNoteModal();
          return;
        }
      }

      if (!el.screens.game.classList.contains("active") || !activeRun) return;
      if (["1", "2", "3", "4"].includes(e.key) && !activeRun.qState.resolved) {
        handleOptionSelect(Number(e.key) - 1);
      } else if ((e.key === "Enter" || e.key === " ") && activeRun.qState.resolved) {
        e.preventDefault();
        advanceQuestion();
      }
    });
  }

  // =========================================================================
  // 14. BOOT
  // =========================================================================
  initCard();
  initSpriteAnimator();
  initSnowfall();
  initXmasLights();
  initQuestionBulbs();
  applyOnFireVisuals();
  bindEvents();
  validateQuestionBank();
  renderHub();
})();
