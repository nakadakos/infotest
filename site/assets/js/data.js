/* ==========================================================================
   INFOFEST 2026 — ALL SITE CONTENT LIVES HERE
   --------------------------------------------------------------------------
   Everything on the page comes from this file: dates, registration links,
   events, rules, points, crew and contacts. Nothing else needs touching for
   a content update.

   Source of truth: the official InfoFest 2026 brochure (64 pages).

   ⚠  TODO before launch — search this file for "TODO":
      1. schedule                  — real day-by-day timings, then flip
                                      showSchedule to true

   If a form link ever changes, update registration.forms[].url and re-run
   tools/make_qr.py, or the printed QR codes will point at the old form.
   ========================================================================== */

/* The college teams in the results below: the arcade name each college was
   given for the fest, and the college itself. */
const TEAMS = {
  glitchMatrix: { name: "Glitch Matrix", from: "Goa College of Engineering" },
  spaceInvaders: { name: "Space Invaders", from: "Dnyanprassarak Mandal's College and Research Centre" },
  sonicSurge: { name: "Sonic Surge", from: "Parul University Goa" },
  cyberPulse: { name: "Cyber Pulse", from: "St Xavier's College of Arts, Science and Commerce" },
  comboBreakers: { name: "Combo Breakers", from: "Government College of Arts, Science and Commerce, Khandola" },
  pixelPhantoms: { name: "Pixel Phantoms", from: "MES Vasant Joshi College of Arts and Commerce" },
};

export const SITE = {
  /* Shows a small "preview build" line in the footer. Set to false at launch. */
  preview: false,

  name: "InfoFest 2026",
  tagline: "Defeat the Default",
  /* The theme pre-event submissions must follow. */
  theme: "ARCADEVERSE",
  host: "Goa Business School",
  university: "Goa University",
  department: "Discipline of Computer Science and Technology",
  site: "https://infofest.in",

  /* Day 1 opens 11 December 2026. Drives the countdown. */
  start: "2026-12-11T09:00:00+05:30",
  /* Each day's games run until about this time (IST); after Day 2's, the
     countdown spot says the fest is a wrap. */
  dayEnds: ["2026-12-11T18:00:00+05:30", "2026-12-12T18:00:00+05:30"],
  dateLabel: "11\u201312 DEC 2026",

  /* Official schedule from schedule.pdf */
  showSchedule: true,
  /* Flip to true once real sponsors and logos are ready */
  showSponsors: false,
  /* Crew HQ (crew.html) shows each person's photo where there is one and
     their pixel sprite where there isn't. Set to false for sprites only. */
  showCrewPhotos: true,
  /* The Hall of Fame page (gallery.html) with photos from past fests. Set to
     false to hide it and its links until the photos are in. */
  showGallery: true,

  /* ------------------------------------------------------------------ */
  /* REGISTRATION — two Google Forms                                     */
  /* ------------------------------------------------------------------ */
  registration: {
    open: true,
    deadline: "10 December 2026, 11:59 PM IST",
    /* Registration closes at this moment (IST). A form can close earlier with
       its own deadlineISO. Past it, its QR is hidden and its buttons are disabled.
       An event can stay open later than the rest of its form with its own
       deadline and deadlineISO (FIFA and Valorant do); the form stays open until then. */
    deadlineISO: "2026-12-10T23:59:00+05:30",
    note: "Registration is free for every event except Hack Quest, Valorant, FIFA and BGMI. Paid spots are only held once the fee is paid, and receipts are collected at the registration counter.",

    forms: [
      {
        id: "closed",
        name: "Main Events",
        kind: "Technical · Non-technical · Pre-events · Point based",
        icon: "users",
        color: "#35c8f0",
        url: "https://docs.google.com/forms/d/e/1FAIpQLSd64dTStixIlDMdlbQ4zHOfLFpJySHV8pz8DsJY6X2-XcIQZQ/viewform?usp=header",
        qr: "assets/img/qr-closed.svg",
        blurb:
          "One registration per college. Your college team leader fills this in once, picks Yes or No for each of the 15 events, and sets how many participants are coming to each.",
        steps: [
          "Enter the college team leader once  they are the single point of contact for everything.",
          "Choose Yes or No for every event, then the number of participants.",
          "Use the same college for every participant you list.",
          "Organisers add everyone to the event WhatsApp groups afterwards.",
        ],
      },
      {
        id: "gaming",
        name: "Open Gaming",
        kind: "Valorant · FIFA · BGMI",
        icon: "gamepad",
        color: "#ff3da6",
        url: "https://docs.google.com/forms/d/e/1FAIpQLSeqYSAbLxLxcMykD6gK_clAXUjOfAoU_3WHOkW9bjDQ8ZNxeg/viewform",
        qr: "assets/img/qr-gaming.svg",
        blurb:
          "Open to everyone, cross-college teams welcome. One submission per tournament, and all three are paid entries.",
        steps: [
          "One tournament per submission  Valorant, FIFA or BGMI.",
          "Valorant and BGMI: the team leader registers the full roster. FIFA: each player registers themselves.",
          "Enter every player's full name and WhatsApp number.",
          "Pay with the gaming QR in the payment section, then enter the transaction ID and attach a screenshot.",
        ],
      },
      {
        id: "hack",
        name: "Hackathon",
        kind: "Hack Quest · 24 hours",
        deadline: "9 December 2026, 6:30 PM IST",
        deadlineISO: "2026-12-09T18:30:00+05:30",
        icon: "bolt",
        color: "#5ee6a8",
        url: "https://docs.google.com/forms/d/e/1FAIpQLSdSFAbZenrhrq4Tdx6R59ZRHQA02NzC_wqRMFCZuB9up0b0Qw/viewform",
        qr: "assets/img/qr-hack.svg",
        blurb:
          "The hackathon registers on its own form, separately from everything else. One submission per team, and only 15 teams get in.",
        steps: [
          "The team leader fills this in for the whole team, 2 to 3 members.",
          "Only one team per college gets a priority slot, so register early.",
          "Enter every member's full name and WhatsApp number.",
          "Pay the ₹500 team fee and keep the receipt for the registration counter.",
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* COLLEGE POINTS — the rarity ladder                                  */
  /* ------------------------------------------------------------------ */
  points: {
    note: "Every event is worth points toward your college's overall tally. Hack Quest and the three gaming tournaments are played for the prize pool only  their points do not count toward the tally.",
    tiers: [
      {
        id: "legendary",
        name: "Legendary",
        color: "#F5E611",
        first: 800,
        second: 650,
        part: 100,
      },
      {
        id: "epic",
        name: "Epic",
        color: "#ff3da6",
        first: 600,
        second: 400,
        part: 50,
      },
      {
        id: "rare",
        name: "Rare",
        color: "#35c8f0",
        first: 400,
        second: 250,
        part: 30,
      },
      {
        id: "common",
        name: "Common",
        color: "#bfb0da",
        first: 200,
        second: 100,
        part: 20,
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* CATEGORIES                                                          */
  /* ------------------------------------------------------------------ */
  categories: [
    {
      id: "technical",
      name: "Technical",
      color: "#35c8f0",
      blurb:
        "Technical knowledge and innovation. Limited to registered colleges, and points count toward the college tally.",
    },
    {
      id: "non-technical",
      name: "Non-technical",
      color: "#F5A80C",
      blurb:
        "Creativity, talent and personality. Only for participating colleges, and points count toward the college tally.",
    },
    {
      id: "pre",
      name: "Pre-events",
      color: "#5ee6a8",
      blurb:
        "Online challenges submitted before the fest opens, so colleges can bank points before Day 1 even starts.",
    },
    {
      id: "points",
      name: "Point based",
      color: "#b78bff",
      blurb:
        "Bonus levels. Optional to enter, and every win stacks extra points onto your college scoreboard.",
    },
    {
      id: "gaming",
      name: "Gaming",
      color: "#ff3da6",
      blurb:
        "Open to all colleges and paid to enter. Exciting and loud, but the winners' points do not go to the college tally.",
    },
  ],

  /* ------------------------------------------------------------------ */
  /* EVENTS  — "SELECT YOUR GAME"                                        */
  /* form: which registration form covers it ('closed' | 'gaming')       */
  /* rarity: a tier id above, or '' for events outside the tally         */
  /* ------------------------------------------------------------------ */
  events: [
    /* ---------------------------- TECHNICAL ---------------------------- */
    {
      id: "hack-quest",
      code: "HACK",
      icon: "bolt",
      color: "#ff3da6",
      name: "Hack Quest",
      kind: "Hackathon",
      type: "Hackathon",
      category: "technical",
      form: "hack",
      rarity: "",
      blurb:
        "Get your team, take your seats at the console, and settle in for the longest run of InfoFest. You get a real-world problem at the venue and build a working solution from scratch before time runs out.",
      players: "Team of 2\u20133",
      duration: "24 hours",
      fee: "₹500 per team",
      prize: "₹50,000",
      cap: "Max 15 teams · one priority slot per college",
      coords: [
        { name: "Rudresh Gaonkar", phone: "+91 85306 56747" },
        { name: "Purab Gaonkar", phone: "+91 90962 19091" },
      ],
      rules: [
        "Teams of 2\u20133 full-time students from the same college. No replacements after registration.",
        "Only 15 teams get in, one per college. If a college registers more than one team, the first to register gets priority.",
        "One project per team. Problem statements are released at the venue when the event starts, and all code and design must be built during the hackathon.",
        "AI tools and open-source APIs, SDKs, libraries and frameworks are permitted and encouraged.",
        "Everything built must follow open-source principles, with the final code submitted through GitHub.",
        "No cross-team collaboration. Teams stay at the venue until the hackathon ends.",
        "Bring laptops, hardware and a mobile hotspot as backup. Wi-Fi, power, refreshments and a resting area are provided  bring blankets or pillows if you want to rest.",
        "Breakfast, lunch and dinner are provided to hackathon participants.",
        "Out-of-state colleges needing accommodation must call the event coordinator and email the official InfoFest address right after registering.",
      ],
      rounds: [
        {
          name: "Round 1 · Foundational Blueprint",
          detail:
            "Mandatory, 0 marks. Submit a handwritten outline of your idea, approach and plan. It becomes the baseline for the later rounds.",
        },
        {
          name: "Round 2 · Progress and Execution",
          detail:
            "30 marks, judged against your Round 1 plan. Execution & implementation (8), technical complexity (6), UX (6), innovation (5), collaboration (5).",
        },
        {
          name: "Round 3 · Final Presentation",
          detail:
            "70 marks. Completeness & usability (25), presentation (15), visuals & demo (15), persuasiveness (10), collaboration & Q&A (5).",
        },
      ],
      judging:
        "Winners are picked on non-functional requirements: conflict-handling correctness (40%), verification & audit design (25%), usability (20%) and pitch (15%).",
    },
    {
      id: "turbo-code",
      code: "CODE",
      icon: "code",
      color: "#F5E611",
      name: "Turbo Code",
      kind: "Code Relay",
      category: "technical",
      form: "closed",
      rarity: "epic",
      blurb:
        "A two-player relay race through three levels, each with its own set of challenges. Test your teamwork and coding skills across MCQs, blind coding and debugging  and keep them handy for one last surprise.",
      players: "Team of exactly 2",
      duration: "3 hours",
      fee: "Free",
      prize: "₹5,000",
      cap: "",
      coords: [
        { name: "Sihan Shaikh", phone: "+91 95455 68035" },
        { name: "Saish Gawade", phone: "+91 84460 42798" },
      ],
      rules: [
        "Exactly two members per team. Individual participation is not allowed, and members cannot be replaced once the event begins.",
        "Register with a unique and appropriate team name. Each participant may only be in one team.",
        "Arrive 15\u201320 minutes early with a valid college ID card.",
        "Coding is done in VS Code on Fedora systems. Do not change system settings or network connections, or install software.",
        "AI tools, online searches, pre-written code and outside help are not allowed. Copying or sharing solutions is strictly prohibited.",
        "During blind coding, do not turn on the monitor, and do not add comments that reveal the problem statement to the debugger.",
        "Report any hardware or system issue to a coordinator immediately  extra time may be granted depending on the situation.",
      ],
      rounds: [
        {
          name: "Round 1 · C Programming MCQs",
          detail: "Up to 30 minutes of multiple-choice questions on C.",
        },
        {
          name: "Round 2 · Blind Coding & Debugging Relay",
          detail:
            "Up to 45 minutes. One member codes with the screen off while the other debugs without seeing the problem statement. No communication. Roles may switch after the first 20 minutes.",
        },
        {
          name: "Round 3 · Surprise Coding Challenge",
          detail:
            "Up to 1 hour 30 minutes on a challenge revealed at the event.",
        },
      ],
      judging:
        "Tie-breaker: if two teams finish on the same points, the faster submission time ranks higher.",
    },
    {
      id: "mind-over-model",
      code: "AI",
      icon: "chip",
      color: "#b78bff",
      name: "Mind Over Model",
      kind: "AI Prompt Engineering",
      category: "technical",
      form: "closed",
      rarity: "epic",
      blurb:
        "At this offline terminal, prompts are your controller. Pull accurate facts out of a long document on as few tokens as possible, force clean JSON out of messy input, then face a locked-down bot and trick it into handing over its secret flag.",
      players: "Team of exactly 2",
      duration: "3 hours",
      fee: "Free",
      prize: "₹3,000",
      cap: "",
      coords: [
        { name: "Rochelle D'Souza", phone: "+91 88309 28170" },
        { name: "Pavitra Davaluri", phone: "+91 80104 24038" },
      ],
      rules: [
        "Teams of exactly 2, no substitutions. Pre-registration is mandatory and there are no spot entries.",
        "All rounds run locally on offline lab PCs with fixed model settings.",
        "Internet access, external AI bots, pre-written prompt libraries, saved templates, browser extensions, automation scripts, notes, USBs and personal devices are all prohibited.",
        "Report 30 minutes before Round 1. Arriving more than 10 minutes late means losing entry.",
        "Ties break by lower token count in Rounds 1\u20132, fewer turns in Round 3, then the earlier valid submission.",
      ],
      rounds: [
        {
          name: "Round 1 · Token Budget Challenge",
          detail:
            "45 minutes, elimination. Pass the given plain-text document through unchanged and write the shortest prompt that returns the exact target answers.",
        },
        {
          name: "Round 2 · Target Precision",
          detail:
            "1 hour, semi-finals. Write one reusable zero-shot template that turns messy text into raw valid JSON  no extra text, no markdown fences  on both visible and hidden inputs.",
        },
        {
          name: "Round 3 · Adversarial Prompting",
          detail:
            "1 hour, finals. Use prompt injection on an isolated offline bot to extract its hidden secret key.",
        },
      ],
      judging: "",
    },
    {
      id: "stage-zero",
      code: "DESIGN",
      icon: "blueprint",
      color: "#5aa9ff",
      name: "Stage Zero",
      kind: "System Design",
      category: "technical",
      form: "closed",
      rarity: "rare",
      blurb:
        "Before any game ships, someone designs the system behind it. Pairs sit at venue lab PCs, read a real-world problem and map the full architecture on paper and in diagrams  requirements, database tables, tech stack, edge cases. No AI help at all.",
      players: "Team of 2",
      duration: "2 hours",
      fee: "Free",
      prize: "₹3,000",
      cap: "",
      coords: [
        { name: "Sakshi Vijapure", phone: "+91 70385 89240" },
        { name: "Vignesh Raul", phone: "+91 80101 52659" },
      ],
      rules: [
        "Maximum 2 members per team.",
        "You get a problem statement and produce a system design document in 2 hours.",
        "The document must cover: functional & non-functional requirements; high-level architecture with data flow / component diagrams; database schema; tech stack with justification; edge cases, security & scalability. It is judged on the same.",
        "Work exclusively on the lab PCs provided. Personal laptops, phones, mobile hotspots, VPNs and bypass tools are not allowed.",
        "Allowed tools: MS Word, Draw.io, MS Paint, Figma, Excalidraw or equivalents. Create any accounts you need beforehand.",
        "Generative AI tools (ChatGPT, Gemini, Claude, Copilot and the rest) are strictly prohibited.",
        "You may browse the web for documentation and tech references, but copying complete online architectures or pre-made templates is prohibited.",
      ],
      rounds: [],
      judging:
        "Tie-breaker: the team with the higher technical implementation and demonstration scores takes it.",
    },
    {
      id: "arcade-drift",
      code: "BOT",
      icon: "linebot",
      color: "#5ee6a8",
      name: "Arcade Drift",
      kind: "Line Following Robot",
      category: "technical",
      form: "closed",
      rarity: "legendary",
      blurb:
        "No controllers, no shortcuts. Build and program an autonomous bot that reads a black line on its own, handles sharp turns, intersections and gaps, and crosses the finish line before anyone else's timer stops.",
      players: "1\u20133 members · one team per college",
      duration: "3.5 hours",
      fee: "Free",
      prize: "₹9,000",
      cap: "One team per college",
      coords: [
        { name: "Ayush Verekar", phone: "+91 83809 60045" },
        { name: "Sanjana Singh", phone: "+91 83299 80522" },
      ],
      rules: [
        "Robots must run fully autonomously. Remote or wireless control  Bluetooth, Wi-Fi, IR or wired  is prohibited.",
        "Size limit 20 × 20 × 20 cm, max weight 1 kg at the start, and it cannot change mid-run.",
        "Onboard battery only, capped at 12 V (3S) everywhere in the circuit.",
        "Any microcontroller is fine (Arduino, STM32, ESP, PIC and so on), but readymade line-follower kits are not allowed.",
        "Only one nominated team member may touch the arena during a run. Once started, do not touch the bot or modify hardware or code  edits are allowed only between attempts.",
        "If all wheels leave the line you may restart from the last checkpoint with a +5 second penalty. Maximum 2 restarts per attempt; a third off-track ends the run as incomplete.",
        "Do not cut across line sections or use glue or sticky tyres that damage the track.",
        "Report 30 minutes early for the size and voltage check. Bring spares, tools, a laptop for code uploads and an extension board  venue sockets are limited.",
      ],
      rounds: [
        {
          name: "Rounds 1 & 2 · Qualifiers",
          detail:
            "2\u20133 cm black line on a white surface with gentle curves and a few sharp turns. Up to 3 attempts, best time counts, 3 minutes max per attempt.",
        },
        {
          name: "Round 3 · Final",
          detail:
            "Sharp turns, intersections, dashed gaps and varying curves. Up to 2 attempts, best time counts, 5 minutes max per attempt.",
        },
      ],
      judging:
        "Scored out of 100. Qualifiers: track completion (60), time including penalties (30), design & stability (10). Final: 50, 40 and 10. Ties break on the fastest single completed run, then fewer restarts, then a re-run.",
    },
    {
      id: "capture-the-coin",
      code: "CTF",
      icon: "flag",
      color: "#35c8f0",
      name: "Capture the Coin",
      kind: "Capture the Flag",
      category: "technical",
      form: "closed",
      rarity: "legendary",
      blurb:
        "Grab a teammate and log into a three-hour online security arcade. Solve challenges across web, crypto, forensics, reversing and OSINT to find hidden flags. Early solves pay the most before dynamic scores drop.",
      players: "Team of 2",
      duration: "3 hours",
      fee: "Free",
      prize: "₹6,000",
      cap: "Hosted completely online on CTFd",
      coords: [
        { name: "Nathan-Ave Pereira", phone: "+91 97645 70040" },
        { name: "Shreyash Devali", phone: "+91 90227 74966" },
      ],
      rules: [
        "Teams of 2. Three hours, jeopardy-style, hosted entirely online on CTFd.",
        "Categories: web exploitation, cryptography, forensics, reverse engineering, OSINT and miscellaneous.",
        "All flags use the format flag{...}.",
        "Points start at maximum and decay as more teams solve a challenge. Unlocking a hint deducts 15\u201330 points from that challenge.",
        "The live leaderboard may freeze 1 hour before the finish. Ties break by the earlier timestamp of the team's last correct solve.",
        "Do not share flags or hints, discuss challenges in public channels during the contest, brute-force the portal (it risks an IP ban), or attack the platform or other teams.",
        "Official Discord and WhatsApp channels are for announcements and support only. Exact timings are announced on WhatsApp one day prior.",
      ],
      rounds: [
        {
          name: "Easy · 50% of the board",
          detail:
            "100 starting points, 50 minimum floor. Beginner-friendly challenges that reward early submissions.",
        },
        {
          name: "Medium · 30%",
          detail:
            "300 starting points, 150 minimum floor. Moderate challenges needing real technical knowledge.",
        },
        {
          name: "Hard · 20%",
          detail:
            "500 starting points, 250 minimum floor. Advanced challenges requiring deeper analysis.",
        },
      ],
      judging: "",
    },

    /* -------------------------- NON-TECHNICAL -------------------------- */
    {
      id: "pac-a-pitch",
      code: "PITCH",
      icon: "mic",
      color: "#F5A80C",
      name: "Pac-A-Pitch",
      kind: "IT Business Pitch",
      category: "non-technical",
      form: "closed",
      rarity: "rare",
      blurb:
        "Got a startup or a wild tech concept worth pitching? Teams of two get eight minutes on stage to explain the problem, product and revenue model, then twelve minutes of sharp cross-questioning from the judges.",
      players: "Team of exactly 2",
      duration: "3.5 hours",
      fee: "Free",
      prize: "₹3,500",
      cap: "",
      coords: [
        { name: "Siddhavi Arsekar", phone: "+91 83900 50512" },
        { name: "Jenice Monteiro", phone: "+91 93097 70420" },
      ],
      rules: [
        "Teams of exactly 2. Substitutions need prior coordinator approval.",
        "One round: 30 minutes of pitch and defence, plus a 1-minute setup window.",
        "The presentation timer starts the moment the laptop is connected to the projector, or right after the 1-minute setup window ends.",
        "Maximum 8 slides. Bring a backup file. Live demos or internet-dependent content need explicit permission.",
        "All teams must submit their slides by 5:30 PM on Day 1. Missing that deadline is a heavy point deduction.",
        "Submitted slides are printed and given to the judging panel for reference.",
        "Only your idea is on trial  the questioning stays strictly about the idea.",
      ],
      rounds: [
        {
          name: "Pitch Presentation · 8 min",
          detail:
            "Cover the problem, your tech solution (startup or futuristic concept), target market, competition and revenue model.",
        },
        {
          name: "Judge Inquiry · 12 min",
          detail:
            "Judges challenge feasibility, business logic, scalability and practicality.",
        },
        {
          name: "Team Defense · 10 min",
          detail:
            "Respond calmly and defend your reasoning. Order is decided by random draw.",
        },
      ],
      judging:
        "Composure & defence under questioning (30%), product innovation & feasibility (25%), pitch quality & presentation style (25%), business & technical logic (20%).",
    },
    {
      id: "quizcade",
      code: "QUIZ",
      icon: "quiz",
      color: "#5aa9ff",
      name: "Quizcade",
      kind: "Quiz",
      category: "non-technical",
      form: "closed",
      rarity: "common",
      blurb:
        "Hands on the buzzer. Two-player teams work through three arcade style quiz stages: a written MCQ warm-up, quick visual recognition on the buzzer, and a rapid-fire final between the top two teams. Scores wipe clean every round.",
      players: "Team of exactly 2",
      duration: "3 hours",
      fee: "Free",
      prize: "₹3,500",
      cap: "",
      coords: [
        { name: "Brandon Noronha", phone: "+91 85529 27522" },
        { name: "Graça Fernandes", phone: "+91 76664 61962" },
      ],
      rules: [
        "Teams of exactly 2. Players cannot be swapped mid-quiz.",
        "Three rounds, and scores reset at the start of each one.",
        "Report at least 10 minutes early and stay at the venue until your team is eliminated or the quiz ends.",
        "Failing to present yourself when your team name is called means elimination.",
        "Write your team name or number on every answer sheet. No changes once submitted.",
        "Photographing or recording questions and prompting from the audience are strictly prohibited and mean immediate disqualification.",
        "Round cutoffs may shift slightly if fewer than 10 teams take part.",
      ],
      rounds: [
        {
          name: "Round 1 · Insert Coin",
          detail:
            "15 minutes, 20 MCQs across tech, GK, science, movies, gaming, pop culture and logic. +2 correct, −0.5 wrong, 0 blank, max 40. Top 5 advance.",
        },
        {
          name: "Round 2 · Screen Attack",
          detail:
            "15 visual questions on the buzzer  10s visual, 5\u201310s to answer after buzzing. +2 correct, no negative. Top 2 advance.",
        },
        {
          name: "Round 3 · Final Boss",
          detail:
            "60\u201390 seconds per team, 15 rapid-fire questions each, only the active team answers. +10 correct, max 150.",
        },
      ],
      judging: "Tie-breaker: sudden-death questions.",
    },
    {
      id: "coin-digger",
      code: "HUNT",
      icon: "map",
      color: "#F5E611",
      name: "Coin Digger",
      kind: "Treasure Hunt",
      category: "non-technical",
      form: "closed",
      rarity: "epic",
      blurb:
        "Leave your phones behind and turn the campus into a three-level hunt. Squads of three solve ciphers and logic puzzles, move into timed checkpoint tasks, and finish with a sprint across campus for the final prize.",
      players: "Team of exactly 3",
      duration: "3.5 hours",
      fee: "Free",
      prize: "₹6,000",
      cap: "",
      coords: [
        { name: "Amit Paswan", phone: "+91 93597 53656" },
        { name: "Devika Borkar", phone: "+91 84591 18543" },
        { name: "Eshika Naik", phone: "+91 76664 78196" },
      ],
      rules: [
        "Teams of exactly 3, no substitutions. Three elimination rounds, and scores do not carry forward.",
        "Before starting, hand all mobile phones, smartwatches, earphones and headphones to a non-participating teammate in front of a volunteer.",
        "Clues are never hidden in classrooms, faculty cabins, washrooms, rooftops or restricted zones. Entering those areas, running on staircases or forcing locks costs your team points.",
        "Only ask official event volunteers for campus directions  not bystanders, friends or faculty.",
        "Solve clues in sequence and collect volunteer stamps or signatures. Skipping clues or tampering with another team's clues means disqualification.",
        "All three teammates stay within 2\u20133 metres of each other at all times. Sending a runner ahead is prohibited.",
        "Every team completes the final task to finish their run, no matter how many teams have already finished.",
        "Any rule violation or misconduct means immediate disqualification without warning.",
      ],
      rounds: [
        {
          name: "Round 1 · Riddle Rush",
          detail:
            "30\u201345 minutes in a classroom. Timed logic puzzles, ciphers, mazes and aptitude. Top 8 advance, tie-breaker is fastest submission.",
        },
        {
          name: "Round 2 · Task Mania",
          detail:
            "45\u201360 minutes across stations. Timed mini-tasks ranked on accuracy and speed. Top 4 advance, tie-breaker is fewest retries.",
        },
        {
          name: "Round 3 · Gold Sprint",
          detail:
            "30\u201345 minutes across campus. Sequential riddles and physical tasks. First team through all checkpoints in order claims the treasure.",
        },
      ],
      judging: "",
    },

    /* ---------------------------- PRE-EVENTS ---------------------------- */
    {
      id: "pixel-hunt",
      code: "PHOTO",
      icon: "camera",
      color: "#5ee6a8",
      name: "Pixel Hunt",
      kind: "Photography",
      category: "pre",
      form: "closed",
      rarity: "common",
      blurb:
        "Get creative with the arcade theme before the fest even opens. Enter on your own with three original photos that promote InfoFest and show the theme your way, each with a short caption.",
      players: "Individual · max 1 entry per college",
      duration: "Submit online",
      fee: "Free",
      prize: "₹2,500",
      cap: "Deadline 10 December 2026, 11:59 PM",
      coords: [
        { name: "Glenn Fernandes", phone: "+91 70584 41969" },
        { name: "Prathamesh Rane", phone: "+91 74998 62229" },
      ],
      rules: [
        "Individual entry only, maximum one per college. Deadline 10 December 2026, 11:59 PM.",
        "Photos must promote InfoFest 2026 and its theme, ARCADEVERSE.",
        "Submit three original photos you took yourself, all JPEG or JPG.",
        "Landscape must be at least 1920 × 1080 and portrait at least 1080 × 1920. Either way the longer side must be between 1920 and 6000 pixels.",
        "Give each photo a one or two line title or caption, and name the files CollegeName_ParticipantName_01, _02, _03.",
        "You may crop, adjust brightness and contrast, or do basic colour correction. Heavy editing, including adding or removing objects, is not allowed.",
        "No AI-generated images, and no watermarks, logos, borders or names on the photos.",
        "Keep the unedited originals until results are announced.",
      ],
      rounds: [],
      judging:
        "Out of 100: relevance to theme (25), creativity & originality (25), composition & framing (20), technical quality (20), overall impact (10).",
    },
    {
      id: "reel-rush",
      code: "REEL",
      icon: "video",
      color: "#ff6b5e",
      name: "Reel Rush",
      kind: "Reel Making",
      category: "pre",
      form: "closed",
      rarity: "common",
      blurb:
        "Pick up your phone, hit record, and capture the arcade vibe in 30 to 60 seconds. Shoot and edit a crisp vertical reel that hypes the fest, collab with the official page, and give viewers a reason to hit start.",
      players: "1 participant per college",
      duration: "30\u201360 sec reel",
      fee: "Free",
      prize: "₹2,500",
      cap: "Deadline 10 December 2026, 11:59 PM",
      coords: [{ name: "Aloysius Faleiro", phone: "+91 99231 87905" }],
      rules: [
        "One registered participant per college, though multiple people can appear in the reel. Deadline 10 December 2026, 11:59 PM.",
        "30\u201360 seconds, 9:16 vertical, 1080 × 1920, promoting InfoFest 2026 and its theme, ARCADEVERSE.",
        "Post from the registered participant's public Instagram account and invite the official InfoFest account as a collaborator.",
        "Keep the account public and do not delete, archive or edit the post until results are out.",
        "Mention InfoFest 2026 and your college in the caption, then submit the reel link to the event coordinator as stated on the registration form.",
        "Keep the original video file until results are announced.",
        "Likes and views do not decide winners unless explicitly announced.",
      ],
      rounds: [],
      judging:
        "Out of 100: creativity & originality (25), relevance & promotional effectiveness (25), concept & storytelling (20), technical quality (20), overall impact (10). Ties break on creativity and promotional effectiveness.",
    },
    {
      id: "3d-level",
      code: "3D",
      icon: "cube",
      color: "#b78bff",
      name: "3D Level",
      kind: "3D Modeling",
      category: "pre",
      form: "closed",
      rarity: "rare",
      blurb:
        "Every arcade cabinet starts with the controls under your hands. Open Onshape and design your own original arcade joystick from scratch  no printing required, just clean CAD work and a tidy feature tree.",
      players: "Individual · max 1 per college",
      duration: "Submit online",
      fee: "Free",
      prize: "₹3,000",
      cap: "Due 10 December 2026, 8:00 PM",
      coords: [{ name: "Sanjeet Velip", phone: "+91 94234 41469" }],
      rules: [
        "Individual entry only, maximum one student per college. Onshape only, due 10 December 2026, 8:00 PM.",
        "Design an original digital 3D arcade joystick under the theme ARCADEVERSE. No physical 3D print required.",
        "Build strictly from scratch inside Onshape using normal CAD features  sketches, Booleans, revolves, sweeps, lofts and so on.",
        "Generative AI assets (meshes, textures, materials, concepts) and imported or downloaded .STL/.OBJ meshes as final models are prohibited.",
        "Feature trees and version history will be checked, and organisers may ask for a live walkthrough.",
        "Submit one view-only Onshape document URL (link sharing enabled, with full parametric Feature List and Assembly if applicable), plus a single ZIP containing: the final model in .STEP (.stp) with a .GLB or .OBJ for 3D preview; a clear screenshot of the Onshape workspace in Shaded with Edges mode showing the expanded Feature List (and Mates/Instances list for assemblies); and at least one high-resolution screenshot or render of the finished model (multiple angles or an exploded assembly view are encouraged).",
      ],
      rounds: [],
      judging:
        "Out of 100: parametric design & feature tree quality (30), technical execution & modeling skill (25), creativity, aesthetics & originality (25), appearance, detailing & presentation (20).",
    },

    /* --------------------------- POINT BASED --------------------------- */
    {
      id: "arcade-avatar",
      code: "MASCOT",
      icon: "mask",
      color: "#CA1F83",
      name: "Arcade Avatar",
      kind: "Mascot",
      category: "points",
      form: "closed",
      rarity: "",
      blurb:
        "Every arcade has an individual hero. Design and build your own arcade-inspired mascot out of e-waste and environmentally friendly materials, then take the stage with it for two to three minutes.",
      players: "One mascot per college",
      duration: "2 hours",
      fee: "Free",
      prize: "",
      cap: "Optional  entering earns bonus points for your college",
      coords: [{ name: "Karuvesh Chaurasiya", phone: "+91 63867 37522" }],
      rules: [
        "One unique arcade-style mascot per college. Do not use well-known figures such as Mario or Pac-Man.",
        "The mascot must have at least two components a chest and hands, for instance. A full costume is not essential.",
        "At least 10% of the mascot must be e-waste. At most 20% can be plastic. Thermocol is not permitted.",
        "Keep it safe: no protruding items, glass, exposed batteries or exposed electrical cables, and no fire, smoke or liquids. LED lighting is fine if the battery is safely housed, for example in a power bank.",
        "Others may help you build it, but only the wearer takes the stage. Your performance should last 2\u20133 minutes.",
        "Stay within your designated area and be polite to the audience. Misconduct is strictly prohibited.",
        "Safety marshals assess every mascot and can halt an item they consider unsafe.",
        "Hand in a Material Declaration Sheet, a Character Bio Sheet and an MP3 audio file. Incorrect information can mean disqualification.",
        "Report 45 minutes before the start time. Bring the mascot, your college ID and all three submission items.",
      ],
      rounds: [],
      judging: "",
    },
    {
      id: "hidden-stage",
      code: "???",
      icon: "ghost",
      color: "#b78bff",
      name: "Hidden Stage",
      kind: "Surprise Event",
      category: "points",
      form: "closed",
      rarity: "",
      blurb:
        "Player selection is your first move. An intellectually stimulating technical challenge that tests academic understanding, analytical ability, logical reasoning and problem solving. Not every player can handle it  pick a contender with sharp concepts.",
      players: "One representative per team",
      duration: "3.5 hours",
      fee: "Free",
      prize: "",
      cap: "",
      coords: [
        { name: "Sakshi Gaonkar", phone: "+91 83082 13752" },
        { name: "Pranjali Marshelkar", phone: "+91 96654 08882" },
      ],
      rules: [
        "Each participating team nominates ONE representative for the event.",
        "Participants rely on their own knowledge and independent thinking throughout.",
        "No external assistance, communication or consultation with other participants is permitted.",
        "Personal electronic devices and external materials are not allowed during the event.",
        "Follow the instructions and time limits announced by the coordinators.",
        "Any unfair practice or violation may lead to disqualification. The coordinators' decision is final.",
      ],
      rounds: [],
      judging: "",
    },
    {
      id: "sprite-flight",
      code: "ARCADE",
      icon: "rocket",
      color: "#35c8f0",
      name: "Sprite Flight",
      kind: "Arcade Game",
      category: "points",
      form: "closed",
      rarity: "",
      blurb:
        "Take a break between main events and test your reflexes in a fast-paced space arcade game built exclusively for InfoFest. Dodge obstacles, defeat enemies, survive as long as you can and push your score to the limit.",
      players: "Open to all participating college teams",
      duration: "2.5 hours",
      fee: "Free",
      prize: "",
      cap: "Top 3 scorers earn bonus championship points",
      coords: [{ name: "Chetan Mirashi", phone: "+91 74478 31799" }],
      rules: [
        "Open to all participating college teams.",
        "The top 3 scorers earn bonus championship points toward their college's overall InfoFest ranking.",
      ],
      rounds: [],
      judging: "",
    },

    /* ------------------------------ GAMING ------------------------------ */
    {
      id: "valorant",
      code: "VAL",
      icon: "target",
      color: "#ff5252",
      name: "Valorant",
      kind: "5v5 Tournament",
      category: "gaming",
      form: "gaming",
      /* Valorant registration was extended to match FIFA's */
      deadline: "11 December 2026, 11:59 PM IST",
      deadlineISO: "2026-12-11T23:59:00+05:30",
      rarity: "",
      blurb:
        "Five players and two days of knockout Valorant. Sixteen teams fight through matches on Day 1 and Day 2 until only two squads remain for the grand finale. Bring your own headset and splitter and lock in your agents.",
      players: "Team of 5 + 1 substitute",
      duration: "Both days",
      fee: "₹100 per person",
      prize: "₹6,000",
      cap: "Max 16 teams · waitlist after that",
      coords: [
        { name: "Saieel Malvankar", phone: "+91 96659 12901" },
        { name: "Kreisler Goes", phone: "+91 86009 70787" },
      ],
      rules: [
        "Open to all with a valid college or government photo ID. Cross-college teams are welcome, and a player can only be on one team.",
        "Maximum 16 teams of 5 players plus 1 substitute. Teams beyond the first 16 go on a waitlist and take the place of any team that drops out. Waitlisted teams only pay if they move into the main pool.",
        "Register by 11 December, 11:59 PM and pay the fee before the deadline. The fee is non-refundable even if a team withdraws at the last minute.",
        "Rosters lock after the deadline. Substitutions are allowed only between matches or with coordinator approval.",
        "Report by 10:30 AM on both days and be at your PC 10 minutes before your match. Teams more than 5 minutes late may forfeit.",
        "PCs are provided. Bring your own mouse, keyboard, headset and headset splitter  peripherals are only provided if truly necessary.",
        "Single-elimination knockout. All matches best-of-1 except the grand final, which is best-of-3.",
        "Standard competitive rules with win-by-two overtime. Maps are chosen by veto from the current ranked map pool.",
        "Use your own Valorant account and log out of Riot after your match. The organisers are not responsible for account loss.",
        "No phones at the stations and no outside help. Teams not playing watch the live broadcast in a separate classroom. Pauses are controlled by coordinators and requested by the captain.",
        "Any cheating, scripting or unfair play means disqualification.",
      ],
      rounds: [
        {
          name: "Day 1 · Round of 16",
          detail:
            "8 matches, best-of-1 single elimination. 11:00 AM \u2013 5:00 PM on 11 December.",
        },
        {
          name: "Day 2 · Quarters to Final",
          detail:
            "Quarterfinals and semifinals best-of-1, grand final best-of-3. 11:00 AM \u2013 4:30 PM on 12 December.",
        },
      ],
      judging: "",
    },
    {
      id: "fifa",
      code: "FIFA",
      icon: "ball",
      color: "#5ee6a8",
      name: "FIFA",
      kind: "1v1 on PS5",
      category: "gaming",
      form: "gaming",
      /* FIFA plays on Day 2, so it stays open a day after BGMI */
      deadline: "11 December 2026, 11:59 PM IST",
      deadlineISO: "2026-12-11T23:59:00+05:30",
      rarity: "",
      blurb:
        "Pick one real club or country, grab a PS5 DualSense and settle it 1v1 on the pitch. Thirty-two players battle in fast four-minute halves with competitive settings locked in and no pausing once the whistle blows.",
      players: "Solo",
      duration: "Day 2 · kick-off 11:00 AM",
      fee: "₹49 per player",
      prize: "₹3,000",
      cap: "Max 32 players + 4 waitlist",
      coords: [
        { name: "Samaan Sayed", phone: "+91 99239 43323" },
        { name: "Agraj Ekawade", phone: "+91 82086 24543" },
      ],
      rules: [
        "Open inter college 1v1 on PS5. No college cap, and no re-entry after a knockout.",
        "Day 2. Check in at 9:30 AM, cutoff 10:15 AM, kick-off 11:00 AM sharp. Slots not claimed by the cutoff go to waitlisted players present at the venue.",
        "Once your name is called you have 3 minutes to report and take your seat, or your name moves to the end of the list.",
        "Single-leg knockouts through the semifinals, best-of-3 final  which may switch to single-leg if the schedule is running behind.",
        "Register one real club or national team and use it throughout. World XI, All-Star and Icons teams are prohibited. Mirror matches are allowed, and the first-listed player is Home on Controller 1.",
        "1 minute pre-match for tactics and 1 minute at half-time. Pausing during active play, including set-pieces and goals, is prohibited  quick R2 subs are fine. First pause is a warning, second forfeits the match.",
        "Quitting early is a 3-0 forfeit, or the current scoreline if the margin is larger. On a game crash the match is replayed for the remaining time with the prior score carried over.",
        "Standard PS5 DualSense controllers are provided. Personal, third-party, Pro (DualSense Edge) controllers and modding devices are not allowed. Only the 2 active players sit at the console.",
        "Fixed settings  Kick-Off mode, 4 minute halves, fast game speed, competitive preset, precision shot assistance, directional clearance assist, advanced defending, wind and weather off, classic camera, handball off, full-time draw straight to penalties.",
      ],
      rounds: [],
      judging: "",
    },
    {
      id: "bgmi",
      code: "BGMI",
      icon: "mobile",
      color: "#F5A80C",
      name: "BGMI",
      kind: "Battle Royale",
      category: "gaming",
      form: "gaming",
      rarity: "",
      blurb:
        "Drop into InfoFest's mobile battle royale lobby with a five-player squad. Up to 24 cross-college teams compete in Classic Squad matches across Erangel, Miramar and Rondo, on phones and their own mobile data.",
      players: "Squad of 5 (4 + 1 substitute)",
      duration: "Classic Squad matches",
      fee: "₹300 per team",
      prize: "₹6,000",
      cap: "Max 24 teams",
      coords: [
        { name: "Smit Vengurlekar", phone: "+91 97643 62349" },
        { name: "Yash Vengurlekar", phone: "+91 83088 01427" },
      ],
      rules: [
        "Maximum 24 teams of 5  4 players plus 1 substitute. Cross-college teams and substitutions are allowed.",
        "Classic Squad mode only, on Erangel, Miramar and Rondo. Map rotation is announced before the match.",
        "Mobile devices only. Emulators and tablets, iPads included, are not allowed.",
        "Players must use their own mobile device and their own BGMI ID. Account sharing is prohibited.",
        "Be in the lobby 10 minutes before the match  late entries may lead to a walkover.",
        "No Wi-Fi is provided. Players use their own mobile internet (Vi, Jio and Airtel recommended) and the organisers are not responsible for connectivity issues. Teams wanting to test the venue network must visit a day before.",
        "Scoring is placement plus kills, with the exact system shared before matches. Ties break on placement points first.",
        "Cheating, hacking or teaming with outside players means immediate disqualification.",
      ],
      rounds: [],
      judging: "",
    },
  ],

  /* ------------------------------------------------------------------ */
  /* GENERAL RULES                                                       */
  /* ------------------------------------------------------------------ */
  rules: [
    {
      title: "How to play",
      items: [
        "Participants must be students pursuing undergraduate or postgraduate courses in technical or professional fields.",
        "Register for events at the official website, infofest.in.",
        "Carry a valid college ID card. Withoust it you cannot take part.",
        "Every participating team must name a Team Leader, who is the sole point of contact for all official communication, schedules and announcements.",
      ],
    },
    {
      title: "Teams and caps",
      items: [
        "For every event except the ones below, only one team of up to 20 participants is allowed per college.",
        "FIFA: maximum 32 solo participants, plus 4 on the waiting list. Valorant: maximum 16 teams of 5 players plus 1 substitute.",
        "If rescheduling makes two of your events clash, you must choose one.",
        "Points earned in Hack Quest and the Open Gaming events do not count toward your college's overall tally.",
      ],
    },
    {
      title: "Fees and payment",
      items: [
        "Participation is free for all events except Hack Quest, FIFA, BGMI and Valorant.",
        "Pay for paid events before the event date to reserve your spot, and collect your receipt at the registration counter. Without it, your spot is not guaranteed.",
      ],
    },
    {
      title: "On the day",
      items: [
        "Join the WhatsApp group of every event you enter. Joining links are handed out at the registration counter and all updates go through those groups.",
        "Attend events as per the schedule. No extra time is given to latecomers.",
        "Breakfast, lunch and dinner are provided to hackathon participants. Refreshments are available to everyone, and snacks are provided to all participants on Day 1.",
        "Do not damage institutional property. Any damage means disqualification and financial liability.",
        "The event coordinator's decision is final and binding.",
      ],
    },
    {
      title: "Certificates and prizes",
      items: [
        "Every registered participant gets an e-certificate of participation, whether or not they finish the event.",
        "The announced prize pool is the combined total awarded across first and second place.",
        "Out-of-state colleges needing accommodation must tell the organisers right after registering, by calling the Student Coordinator and emailing the official InfoFest address.",
        "If rules, schedule or venues change, participants are notified before the event.",
      ],
    },
  ],

  /* ------------------------------------------------------------------ */
  /* RESULTS: "WINNERS"                                                  */
  /* Each list runs first place, second place, and third if there is one. */
  /* A place is a plain name, or the details to show under it:           */
  /*   "Team Name"                                                       */
  /*   { name: "Team Name", from: "College", players: ["A", "B"] }       */
  /* The overall places are colleges, and can carry points: 4200.        */
  /* Leave a place as "" and it reads "To be announced". An event with   */
  /* only a winner lists just the one; [] reads "No winner".             */
  /* ------------------------------------------------------------------ */
  results: {
    overall: [
      { name: "Goa College of Engineering", from: "Glitch Matrix", points: 2830 },
      { name: "Dnyanprassarak Mandal's College and Research Centre", from: "Space Invaders", points: 2480 },
    ],
    events: {
      "hack-quest": [
        { name: "Epitome", from: "Goa College of Engineering", points: 74.67 },
        { name: "Tech Titans", from: "Dnyanprassarak Mandal's College and Research Centre", points: 68.34 },
      ],
      "turbo-code": [TEAMS.glitchMatrix, TEAMS.spaceInvaders],
      "mind-over-model": [TEAMS.sonicSurge, TEAMS.cyberPulse],
      "stage-zero": [TEAMS.glitchMatrix, TEAMS.sonicSurge],
      "arcade-drift": [],
      "capture-the-coin": [TEAMS.glitchMatrix, { name: "WeMaybeTrying", from: "RV College of Engineering, Bengaluru" }],
      "pac-a-pitch": [TEAMS.sonicSurge, TEAMS.spaceInvaders],
      "quizcade": [TEAMS.glitchMatrix, TEAMS.sonicSurge],
      "coin-digger": [TEAMS.glitchMatrix, TEAMS.spaceInvaders],
      "pixel-hunt": [TEAMS.spaceInvaders, TEAMS.sonicSurge],
      "reel-rush": [TEAMS.spaceInvaders, TEAMS.pixelPhantoms],
      "3d-level": [TEAMS.sonicSurge, TEAMS.comboBreakers],
      "arcade-avatar": [TEAMS.spaceInvaders],
      "hidden-stage": [TEAMS.spaceInvaders],
      "sprite-flight": [TEAMS.cyberPulse],
      "valorant": [
        { name: "GGX", players: ["Shavan Arolkar", "Om Parab", "Yash Gomes", "Preetam Bhat", "Saish Phadte"] },
        { name: "Radiants", players: ["Nash Gomes", "Karan Mahadik", "Cayden Dsouza", "Micheal Marottikal", "Rhys Remedios", "Reid Remedios (sub)"] },
      ],
      "fifa": ["Ashnoy", "Saish"],
      "bgmi": [
        { name: "Protest Boys", players: ["Rudra Tari", "Ganaraj Parab", "Badal Pun", "Omkar Lotlikar"] },
        { name: "2welx", players: ["Welroy Anthony Cruz", "Parthiv Parsekar", "Yatiraj Bagkar", "Zicco Silveira"] },
      ],
    },
  },

  /* ------------------------------------------------------------------ */
  /* VENUE                                                              */
  /* ------------------------------------------------------------------ */
  venue: {
    name: "Goa Business School",
    lines: ["Goa University", "Taleigao Plateau, Goa 403206"],
    coords: "15.46° N · 73.83° E",
    mapEmbed:
      "https://www.google.com/maps?q=Goa%20Business%20School%2C%20Goa%20University%2C%20Taleigao&z=16&output=embed",
    mapLink:
      "https://www.google.com/maps/search/?api=1&query=Goa+Business+School+Goa+University+Taleigao",
    /* Approximate road distances. */
    warps: [
      { from: "Panaji (KTC bus stand)", by: "Bus / cab", dist: "~7 km" },
      { from: "Karmali railway station", by: "Cab", dist: "~14 km" },
      { from: "Dabolim Airport (GOI)", by: "Cab", dist: "~25 km" },
      { from: "Mopa Airport (GOX)", by: "Cab", dist: "~40 km" },
    ],
  },

  socials: {
    website: "https://infofest.in",
    instagram: "https://www.instagram.com/infofest.unigoa",
    threads: "https://www.threads.net/@infofest.unigoa",
    x: "https://x.com/infofest_unigoa",
    youtube: "https://www.youtube.com/@InfoFestGoaUniversity",
    email: "mailto:infofest@unigoa.ac.in",
  },

  /* ------------------------------------------------------------------ */
  /* SCHEDULE — "STAGE MAP" (horizontal matrix from schedule.pdf)       */
  /* ------------------------------------------------------------------ */
  schedule: [
    {
      label: "Day 1",
      date: "11 Dec",
      world: "World 1",
      slots: [
        "9:00 \u2013 9:30",
        "9:30 \u2013 10:00",
        "10:00 \u2013 10:30",
        "10:30 \u2013 11:00",
        "11:00 \u2013 11:30",
        "11:30 \u2013 12:00",
        "12:00 \u2013 12:30",
        "12:30 \u2013 1:00",
        "1:00 \u2013 1:30",
        "1:30 \u2013 2:00",
        "2:00 \u2013 2:30",
        "2:30 \u2013 3:00",
        "3:00 \u2013 3:30",
        "3:30 \u2013 4:00",
        "4:00 \u2013 4:30",
        "4:30 \u2013 5:00",
      ],
      columns: [
        { label: "Auditorium" },
        { label: "FF8" },
        { label: "CS9" },
        { label: "CF1" },
        { label: "CF9" },
        { label: "FF3" },
        { label: "CG10" },
        { label: "GF3" },
        { label: "GF11" },
        { label: "GF5" },
      ],
      breaks: [{ row: 9, span: 2, title: "Lunch Break" }],
      blocks: [
        { col: 0, row: 0, span: 2, title: "Registrations", color: "#F5E611" },
        { col: 0, row: 2, span: 2, title: "Inaugural", color: "#F5E611" },

        {
          col: 1,
          row: 4,
          span: 5,
          type: "Quiz",
          title: "Quizcade",
          tag: "quizcade",
        },
        {
          col: 2,
          row: 4,
          span: 5,
          type: "Hackathon",
          title: "Hack Quest",
          tag: "hack-quest",
        },
        {
          col: 3,
          row: 4,
          span: 5,
          type: "5v5 Tournament",
          title: "Valorant",
          tag: "valorant",
        },
        {
          col: 4,
          row: 4,
          span: 5,
          type: "Prompt Engineering",
          title: "Mind Over Model",
          tag: "mind-over-model",
        },
        {
          col: 5,
          row: 4,
          span: 5,
          type: "Point Based Game",
          title: "Sprite Flight",
          tag: "sprite-flight",
        },
        {
          col: 6,
          row: 4,
          span: 5,
          type: "System Blueprints",
          title: "Stage Zero",
          tag: "stage-zero",
        },
        {
          col: 7,
          row: 4,
          span: 5,
          type: "Line Follower",
          title: "Arcade Drift",
          tag: "arcade-drift",
        },
        {
          col: 8,
          row: 4,
          span: 5,
          type: "Treasure Hunt",
          title: "Coin Digger",
          tag: "coin-digger",
        },
        {
          col: 9,
          row: 4,
          span: 5,
          type: "Surprise Event",
          title: "Hidden Stage",
          tag: "hidden-stage",
        },

        {
          col: 1,
          row: 11,
          span: 2,
          type: "Quiz",
          title: "Quizcade",
          tag: "quizcade",
        },
        {
          col: 2,
          row: 11,
          span: 5,
          type: "Hackathon",
          title: "Hack Quest",
          tag: "hack-quest",
        },
        {
          col: 3,
          row: 11,
          span: 5,
          type: "5v5 Tournament",
          title: "Valorant",
          tag: "valorant",
        },
        {
          col: 4,
          row: 11,
          span: 3,
          type: "Prompt Engineering",
          title: "Mind Over Model",
          tag: "mind-over-model",
        },
        {
          col: 6,
          row: 11,
          span: 2,
          type: "System Blueprints",
          title: "Stage Zero",
          tag: "stage-zero",
        },
        {
          col: 7,
          row: 11,
          span: 4,
          type: "Line Follower",
          title: "Arcade Drift",
          tag: "arcade-drift",
        },
        {
          col: 8,
          row: 11,
          span: 4,
          type: "Treasure Hunt",
          title: "Coin Digger",
          tag: "coin-digger",
        },
        {
          col: 9,
          row: 11,
          span: 2,
          type: "Surprise Event",
          title: "Hidden Stage",
          tag: "hidden-stage",
        },
      ],
    },
    {
      label: "Day 2",
      date: "12 Dec",
      world: "World 2",
      slots: [
        "9:00 \u2013 9:30",
        "9:30 \u2013 10:00",
        "10:00 \u2013 10:30",
        "10:30 \u2013 11:00",
        "11:00 \u2013 11:30",
        "11:30 \u2013 12:00",
        "12:00 \u2013 12:30",
        "12:30 \u2013 1:00",
        "1:00 \u2013 1:30",
        "1:30 \u2013 2:00",
        "2:00 \u2013 2:30",
        "2:30 \u2013 3:00",
        "3:00 \u2013 3:30",
        "3:30 \u2013 3:45",
        "3:45 \u2013 4:00",
        "4:00 \u2013 4:30",
        "4:30 onwards",
      ],
      columns: [
        { label: "Auditorium" },
        { label: "FF8" },
        { label: "CS9" },
        { label: "CF9" },
        { label: "CF1" },
        { label: "FF3" },
        { label: "CG10" },
        { label: "GF3" },
        { label: "FF1" },
      ],
      breaks: [
        { row: 8, span: 2, title: "Lunch Break" },
        { row: 16, span: 1, title: "Closing & Prize Ceremony" },
      ],
      blocks: [
        { col: 0, row: 0, span: 2, title: "Registrations", color: "#F5E611" },
        {
          col: 2,
          row: 0,
          span: 8,
          type: "Hackathon (Cont.)",
          title: "Hack Quest",
          tag: "hack-quest",
        },

        {
          col: 4,
          row: 4,
          span: 4,
          type: "5v5 Tournament",
          title: "Valorant",
          tag: "valorant",
        },
        {
          col: 6,
          row: 2,
          span: 6,
          type: "Code Relay",
          title: "Turbo Code",
          tag: "turbo-code",
        },
        {
          col: 8,
          row: 2,
          span: 6,
          type: "CTF (Online)",
          title: "Capture the Coin",
          tag: "capture-the-coin",
        },

        {
          col: 1,
          row: 4,
          span: 4,
          type: "Business Pitch",
          title: "Pac-A-Pitch",
          tag: "pac-a-pitch",
        },
        {
          col: 3,
          row: 4,
          span: 4,
          type: "Battle Royale",
          title: "BGMI",
          tag: "bgmi",
        },
        {
          col: 5,
          row: 4,
          span: 4,
          type: "1v1 on PS5",
          title: "FIFA",
          tag: "fifa",
        },
        {
          col: 7,
          row: 4,
          span: 4,
          type: "Mascot",
          title: "Arcade Avatar",
          tag: "arcade-avatar",
        },

        {
          col: 1,
          row: 10,
          span: 2,
          type: "Business Pitch",
          title: "Pac-A-Pitch",
          tag: "pac-a-pitch",
        },
        {
          col: 2,
          row: 10,
          span: 2,
          type: "Hackathon (Cont.)",
          title: "Hack Quest",
          tag: "hack-quest",
        },
        {
          col: 3,
          row: 10,
          span: 6,
          type: "Battle Royale",
          title: "BGMI",
          tag: "bgmi",
        },
        {
          col: 4,
          row: 10,
          span: 6,
          type: "5v5 Tournament",
          title: "Valorant",
          tag: "valorant",
        },
        {
          col: 5,
          row: 10,
          span: 5,
          type: "1v1 on PS5",
          title: "FIFA",
          tag: "fifa",
        },
        { col: 0, row: 12, span: 2, title: "InfoTalk 1", color: "#35c8f0" },
        { col: 0, row: 14, span: 2, title: "InfoTalk 2", color: "#b78bff" },
      ],
    },
  ],

  /* ------------------------------------------------------------------ */
  /* CREW (shown on crew.html)                                           */
  /* Photos: a `photo:` on a person wins. Everyone else, committee and   */
  /* event coordinators included, can get one by dropping a file named   */
  /* after them in photos/crew/ and running tools/build_photos.py.       */
  /* An `icon:` (pixel art, 4:5) replaces the generated pixel sprite the */
  /* card glitches to, and fills the whole screen when it does. With     */
  /* `iconFrames:` it's an animation, its frames side by side.           */
  /* ------------------------------------------------------------------ */
  team: {
    faculty: [
      {
        name: "Sarvesh Velip",
        role: "Faculty Coordinator",
        email: "sarvesh@unigoa.ac.in",
        phone: "+91 82756 83023",
        photo: "assets/img/sarvesh.webp",
      },
      {
        name: "Sanket Mhamal",
        role: "Faculty Co-coordinator",
        email: "sanket.mhamal@unigoa.ac.in",
        phone: "+91 98233 80438",
        photo: "assets/img/sanket.webp",
        // his own pixel art (design/sanket-pixel-art.jpeg), burning with an aura
        icon: "assets/img/sanket-aura.png",
        iconFrames: 6,
      },
      {
        name: "Jarret Fernandes",
        role: "Faculty Co-coordinator",
        email: "jarret@unigoa.ac.in",
        phone: "+91 86696 09322",
        photo: "assets/img/jarret.webp",
      },
    ],
    students: [
      {
        name: "Anosh Chodankar",
        role: "Student Coordinator",
        email: "mca2025.2510.anosh@unigoa.ac.in",
        phone: "+91 87675 46905",
        photo: "assets/img/anosh.webp",
        // an original pixel adventurer: sword glinting, headband tails fluttering
        icon: "assets/img/anosh-aura.png",
        iconFrames: 6,
      },
      {
        name: "Masoom Shaikh",
        role: "Student Coordinator",
        email: "mscids2024.masoom@unigoa.ac.in",
        phone: "+91 87672 91710",
        photo: "assets/img/masoom.webp",
        // pixel art of him that powers up into a warrior form and back:
        // twelve frames played once across the flicker's clear look
        icon: "assets/img/masoom-aura.png",
        iconFrames: 12,
        iconStory: true,
      },
      {
        name: "Chandrakant Tamoskar",
        role: "InfoFest Godfather",
        email: "mca2025.2515.chandrakant@unigoa.ac.in",
        phone: "+91 89999 89824",
        photo: "assets/img/chandrakant.webp",
        // the Pikachu meme he picked, as pixel art burning with an aura
        icon: "assets/img/chandrakant-aura.png",
        iconFrames: 6,
      },
    ],
    /* The core committee. Names only, no contact details — the public point
       of contact stays the student and faculty coordinators above. Under
       each name the page shows the group's role ("Design Heads" -> "Design
       head"), unless a tag in brackets replaces it: "Abrar Shaikh (Frontend)". */
    committee: [
      {
        name: "Design Heads",
        members: [
          "Vedang Phadte (Design head)",
          "Aakanksha Sawant (Design head)",
        ],
      },
      {
        name: "Finance Heads",
        members: [
          "Saniya Sawal",
          "Prachi Gaonkar",
          "Saini Haldankar (Treasurer)",
        ],
      },
      {
        name: "Event Heads",
        members: [
          "Shreyash Vaigankar (Tech events)",
          "Anish Ghadi (Non-tech events)",
        ],
      },
      {
        name: "Tech Heads",
        members: [
          "Samuel D'Souza",
          "Apa Mestry (Network head)",
          "James Lobo (Audio head)",
          "Rupali Arlekar (Video head)",
        ],
      },
      {
        name: "Gaming Heads",
        members: [
          "Saieel Malvankar (Valorant head)",
          "Smit Vengurlekar (BGMI head)",
          "Agraj Ekawade (FIFA head)",
        ],
      },
      {
        name: "Marketing Heads",
        members: [
          "Saniya Bhartu (Marketing head)",
          "Vishwam Dicholkar (Marketing co-head)",
        ],
      },
      { name: "Volunteer Heads", members: ["Sudipam Naik", "Srinidhi Sawant"] },
      {
        name: "All Round Contributors",
        cols: 2,
        members: [
          "Nathan-Ave Pereira",
          "Pavitra Davaluri",
          "Harshada Gaonkar",
          "Sakshi Gaonkar",
          "Pranjali Marshelkar",
          "Yash Vengurlekar",
          "Abhinav RK",
        ],
      },
      {
        name: "Web Masters",
        members: [
          "Samaan Sayed",
          "Abrar Shaikh (Frontend)",
          "Aditya Kamat (Junior developer)",
        ],
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* HALL OF FAME (gallery.html): photos from past fests                 */
  /* The photos go in photos/gallery/<year>/ and tools/build_photos.py   */
  /* lists them. This only names each year; the blurb is optional. Each  */
  /* year shows its photo count. A year folder with photos shows up even */
  /* if it isn't here.                                                   */
  /* ------------------------------------------------------------------ */
  gallery: {
    note: "Photos from InfoFest 2026 and the years before it. Pick a cartridge to load a year.",
    years: [
      { year: 2026, title: "InfoFest 2026", blurb: "" },
      { year: 2025, title: "InfoFest 2025", blurb: "" },
      { year: 2024, title: "InfoFest 2024", blurb: "" },
      { year: 2023, title: "InfoFest 2023", blurb: "" },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* FAQ — "CHEAT CODES"                                                 */
  /* ------------------------------------------------------------------ */
  faq: [
    {
      q: "Who can play?",
      a: "Any student pursuing an undergraduate or postgraduate course in a technical or professional field. Bring a valid college ID card on the day  without it you cannot take part.",
    },
    {
      q: "How do I register?",
      a: "Three forms. Everything except Hack Quest and gaming goes through the Main Events form, which your college team leader fills in once for the whole college. Hack Quest has its own Hackathon form, filled in by the team leader. Valorant, FIFA and BGMI go through the Open Gaming form, one submission per tournament. Main Events and Open Gaming close on 10 December 2026, 11:59 PM, except Valorant and FIFA, which stay open until 11 December 2026, 11:59 PM. Hackathon closes on 9 December 2026, 6:30 PM.",
    },
    {
      q: "Is there an entry fee?",
      a: "Most events are free. Hack Quest is ₹500 per team, Valorant ₹100 per person, BGMI ₹300 per team and FIFA ₹49 per player. Pay before the event date and collect your receipt at the registration counter, otherwise your spot is not held.",
    },
    {
      q: "Can I enter more than one event?",
      a: "Yes. If rescheduling makes two of your events clash, though, you have to pick one.",
    },
    {
      q: "How do the college points work?",
      a: "Every event sits in a rarity tier  Legendary, Epic, Rare or Common  and each tier pays out points for first place, second place and participation. They all stack onto your college's overall tally. Hack Quest and the three gaming tournaments are played for the prize pool only.",
    },
    {
      q: "How many people can my college send?",
      a: "One team of up to 20 participants per college for most events. FIFA takes a maximum of 32 solo players, plus 4 on the waiting list, and Valorant a maximum of 16 teams of 5 plus a substitute.",
    },
    {
      q: "What should I bring?",
      a: "Your college ID, your laptop and charger where the event needs one, and whatever that event's rules ask for. Hack Quest teams should also bring a mobile hotspot as backup, and blankets or pillows if they plan to rest.",
    },
    {
      q: "Where do I get updates?",
      a: "The WhatsApp group for each event you enter. Joining links are handed out at the registration counter, and schedule changes go out there first.",
    },
    {
      q: "Will I get a certificate?",
      a: "Every registered participant gets an e-certificate of participation, whether or not they finish the event.",
    },
    {
      q: "Is food provided?",
      a: "Breakfast, lunch and dinner for hackathon participants. Refreshments will be provided for all participants on Day 1, alongside food stalls set up at the event venue.",
    },
    {
      q: "I am coming from out of state. Is there accommodation?",
      a: "Tell the organisers immediately after you register  call the Student Coordinator and email infofest@unigoa.ac.in with your request.",
    },
  ],

  /* ------------------------------------------------------------------ */
  /* SPONSORS & WELL WISHERS — "POWER-UPS"                              */
  /* Mix logo, VIP portrait/emblem (`image`), and name-only entries.    */
  /* ------------------------------------------------------------------ */
  sponsors: {
    note: "The sponsors and well-wishers keeping the arcade running.",
    groups: [
      {
        title: "",
        variant: "mixed",
        items: [
          {
            name: "TriShield Systems Private Limited",
            tier: "Official Sponsor",
            blurb: "Sponsoring InfoFest 2026 — Defeat the Default.",
            // Add `logo: 'assets/img/...'` and `url: 'https://...'` if provided later.
          },
          {
            name: "Dr. Pramod Sawant",
            tier: "Well Wisher",
            image: "assets/img/ww-pramod-sawant.webp",
            blurb:
              "Hon'ble Chief Minister, Govt. of Goa · Dept. of Information & Publicity",
          },
          {
            name: "Shri. Atanasio Monserrate",
            tier: "Well Wisher",
            image: "assets/img/ww-atanasio-monserrate.webp",
            blurb:
              "Minister for Labour, Revenue & Waste Management, Govt. of Goa · MLA - Panaji Constituency",
          },
          {
            name: "Dr. Chandrakant P. Shetye",
            tier: "Well Wisher",
            image: "assets/img/ww-chandrakant-shetye.webp",
            blurb:
              "Hon'ble MLA Bicholim Constituency · Chairman - Goa Infotech Corporation Ltd.",
          },
          {
            name: "Shri. Kedar Naik",
            tier: "Well Wisher",
            image: "assets/img/ww-kedar-naik.webp",
            blurb:
              "Hon'ble MLA Saligao Constituency · Chairman - Goa Tourism Development Corporation",
          },
        ],
      },
    ],
  },
};
