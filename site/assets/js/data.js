/* ==========================================================================
   INFOFEST 2026 — ALL SITE CONTENT LIVES HERE
   --------------------------------------------------------------------------
   Edit this file to change dates, events, schedule, team, FAQ and links.
   Nothing else needs touching for content updates.

   ⚠  Everything marked PLACEHOLDER is made-up filler so the preview looks
      complete. Replace it with the real details before going public.
   ========================================================================== */

export const SITE = {
  /* Shows a small "preview build" line in the footer. Set to false at launch. */
  preview: true,

  name: 'InfoFest 2026',
  host: 'Goa Business School',
  university: 'Goa University',

  /* PLACEHOLDER — real opening date & time, in IST. Drives the countdown. */
  start: '2026-12-17T09:30:00+05:30',
  /* Short label used in the hero + ticker. */
  dateLabel: 'DEC 2026',

  /* ------------------------------------------------------------------ */
  /* REGISTRATION                                                       */
  /* ------------------------------------------------------------------ */
  registration: {
    open: true,
    /* Paste your Google Apps Script web-app URL here to save sign-ups
       straight into a Google Sheet (see backend/google-apps-script.js).
       While this is empty the form runs in DEMO MODE and saves nothing. */
    endpoint: '',
    /* PLACEHOLDER — shown under the submit button. */
    feeNote: 'Entry fee & payment details are announced soon — you\'ll get them by email after you register.',
    /* Optional UPI block. Fill `id` to show "pay & enter transaction ID". */
    upi: { id: '', payee: '', amount: '' },
    maxTeamSize: 4,
  },

  /* ------------------------------------------------------------------ */
  /* VENUE                                                              */
  /* ------------------------------------------------------------------ */
  venue: {
    name: 'Goa Business School',
    lines: ['Goa University', 'Taleigao Plateau, Goa 403206'],
    coords: '15.46° N · 73.83° E',
    mapEmbed: 'https://www.google.com/maps?q=Goa%20Business%20School%2C%20Goa%20University%2C%20Taleigao&z=16&output=embed',
    mapLink: 'https://www.google.com/maps/search/?api=1&query=Goa+Business+School+Goa+University+Taleigao',
    /* PLACEHOLDER — approximate, please verify. */
    warps: [
      { from: 'Panaji (KTC bus stand)', by: 'Bus / cab', dist: '~7 km' },
      { from: 'Karmali railway station', by: 'Cab', dist: '~14 km' },
      { from: 'Dabolim Airport (GOI)', by: 'Cab', dist: '~25 km' },
      { from: 'Mopa Airport (GOX)', by: 'Cab', dist: '~40 km' },
    ],
  },

  /* PLACEHOLDER links */
  socials: {
    instagram: '#',
    linkedin: '#',
    email: 'mailto:infofest@example.com',
  },

  /* ------------------------------------------------------------------ */
  /* EVENTS  — "SELECT YOUR GAME"                                       */
  /* icon: bolt | flag | code | bug | pen | quiz | chip | gamepad        */
  /* stats are 1–5.  prize / fee: leave '' to show the "loading" reels.  */
  /* ------------------------------------------------------------------ */
  statLabels: ['Difficulty', 'Teamwork', 'Chaos'],

  events: [
    {
      id: 'hackathon', code: 'HACK', icon: 'bolt', color: '#ff3da6',
      name: 'Boss Rush', kind: '24-Hour Hackathon',
      blurb: 'One theme, one night, one working build. Squad up, ship a product from scratch and demo it to the judges before the timer hits zero.',
      players: 'Squad of 2–4', duration: '24 hours', when: 'Day 1 · 11:00',
      stats: [5, 5, 4], prize: '', fee: '',
    },
    {
      id: 'ctf', code: 'CTF', icon: 'flag', color: '#35c8f0',
      name: 'Flag Run', kind: 'Capture The Flag',
      blurb: 'A jeopardy-style cyber-security showdown. Crack web, crypto, forensics and reversing challenges, then plant your flag on the live scoreboard.',
      players: 'Team of 1–3', duration: '5 hours', when: 'Day 1 · 14:00',
      stats: [4, 3, 4], prize: '', fee: '',
    },
    {
      id: 'code', code: 'CODE', icon: 'code', color: '#F5E611',
      name: 'Code Combat', kind: 'Competitive Programming',
      blurb: 'Pure algorithmic combat. Solve timed problems, climb the leaderboard and survive the elimination rounds.',
      players: 'Solo', duration: '2.5 hours', when: 'Day 1 · 11:30',
      stats: [4, 1, 3], prize: '', fee: '',
    },
    {
      id: 'debug', code: 'DEBUG', icon: 'bug', color: '#5ee6a8',
      name: 'Bug Hunt', kind: 'Debugging Challenge',
      blurb: 'The code is broken and the clock is ticking. Track the bugs down, patch them fast — and try not to break anything else.',
      players: 'Solo or duo', duration: '90 minutes', when: 'Day 2 · 10:00',
      stats: [3, 2, 5], prize: '', fee: '',
    },
    {
      id: 'design', code: 'UI/UX', icon: 'pen', color: '#F5A80C',
      name: 'Pixel Forge', kind: 'UI / UX Design Jam',
      blurb: 'Get a brief, get a canvas, get creative. Design an interface that looks sharp and actually makes sense to use.',
      players: 'Solo or duo', duration: '3 hours', when: 'Day 1 · 16:00',
      stats: [3, 2, 2], prize: '', fee: '',
    },
    {
      id: 'quiz', code: 'QUIZ', icon: 'quiz', color: '#5aa9ff',
      name: 'Quiz Quest', kind: 'Tech Quiz',
      blurb: 'From vintage hardware to tomorrow\'s AI. Prelims, buzzer rounds and one final-boss question.',
      players: 'Team of 2', duration: '2 hours', when: 'Day 1 · 14:30',
      stats: [2, 3, 3], prize: '', fee: '',
    },
    {
      id: 'ai', code: 'AI', icon: 'chip', color: '#b78bff',
      name: 'Prompt Wars', kind: 'AI Prompt Battle',
      blurb: 'Human versus human, armed with AI. Out-prompt your rivals across image, code and logic rounds.',
      players: 'Solo', duration: '90 minutes', when: 'Day 2 · 11:30',
      stats: [3, 1, 4], prize: '', fee: '',
    },
    {
      id: 'gaming', code: 'GAME', icon: 'gamepad', color: '#ff6b5e',
      name: 'Versus Mode', kind: 'Gaming Tournament',
      blurb: 'It\'s an arcade fest — of course there\'s a tournament. Bracket-style matches, a loud crowd, one champion.',
      players: 'Solo / squad', duration: 'All day', when: 'Day 1 · 18:00',
      stats: [2, 4, 5], prize: '', fee: '',
    },
  ],

  /* ------------------------------------------------------------------ */
  /* SCHEDULE — "STAGE MAP"   (PLACEHOLDER timings)                      */
  /* tag: an event id from above, or leave '' for general items.         */
  /* ------------------------------------------------------------------ */
  schedule: [
    {
      label: 'Day 1', date: '17 Dec', world: 'World 1',
      items: [
        { time: '09:00', title: 'Insert coin', note: 'Check-in, ID badges & welcome kits', where: 'Lobby' },
        { time: '10:00', title: 'Start screen', note: 'Opening ceremony & rules briefing', where: 'Main hall' },
        { time: '11:00', title: 'Boss Rush begins', note: 'Theme reveal — the 24-hour timer starts', where: 'Hack arena', tag: 'hackathon' },
        { time: '11:30', title: 'Code Combat', note: 'Round 1 + eliminations', where: 'Lab 1', tag: 'code' },
        { time: '13:00', title: 'Health refill', note: 'Lunch break', where: 'Food court' },
        { time: '14:00', title: 'Flag Run', note: 'Scoreboard goes live', where: 'Lab 2', tag: 'ctf' },
        { time: '14:30', title: 'Quiz Quest', note: 'Prelims', where: 'Seminar hall', tag: 'quiz' },
        { time: '16:00', title: 'Pixel Forge', note: 'Brief drop & design sprint', where: 'Design lab', tag: 'design' },
        { time: '18:00', title: 'Versus Mode', note: 'Tournament brackets', where: 'Game zone', tag: 'gaming' },
        { time: '21:00', title: 'Night shift', note: 'Hackathon mentoring rounds & midnight snacks', where: 'Hack arena', tag: 'hackathon' },
      ],
    },
    {
      label: 'Day 2', date: '18 Dec', world: 'World 2',
      items: [
        { time: '08:00', title: 'Respawn', note: 'Breakfast & hackathon checkpoint', where: 'Hack arena', tag: 'hackathon' },
        { time: '10:00', title: 'Bug Hunt', note: 'Find it, fix it, ship it', where: 'Lab 1', tag: 'debug' },
        { time: '11:00', title: 'Time up!', note: 'Boss Rush code freeze & submissions', where: 'Hack arena', tag: 'hackathon' },
        { time: '11:30', title: 'Prompt Wars', note: 'Three rounds, one winner', where: 'Lab 2', tag: 'ai' },
        { time: '13:00', title: 'Health refill', note: 'Lunch break', where: 'Food court' },
        { time: '14:00', title: 'Final boss', note: 'Hackathon demos in front of the judges', where: 'Main hall', tag: 'hackathon' },
        { time: '15:30', title: 'Quiz Quest finals', note: 'Buzzer rounds', where: 'Main hall', tag: 'quiz' },
        { time: '16:30', title: 'High scores', note: 'Prize distribution & closing ceremony', where: 'Main hall' },
      ],
    },
  ],

  /* ------------------------------------------------------------------ */
  /* TEAM  (PLACEHOLDER names)                                           */
  /* Add photo: 'assets/img/team/name.jpg' to replace the pixel avatar.  */
  /* ------------------------------------------------------------------ */
  team: {
    masters: [
      { name: 'Faculty Name', role: 'Faculty Coordinator' },
      { name: 'Faculty Name', role: 'Faculty Coordinator' },
    ],
    core: [
      { name: 'Player One', role: 'Event Organizer' },
      { name: 'Player Two', role: 'Co-Organizer' },
      { name: 'Player Three', role: 'Webmaster' },
      { name: 'Player Four', role: 'Tech Lead' },
      { name: 'Player Five', role: 'Design Lead' },
      { name: 'Player Six', role: 'Sponsorship Lead' },
      { name: 'Player Seven', role: 'PR & Media' },
      { name: 'Player Eight', role: 'Logistics' },
    ],
    /* One row per event coordinator. `event` is an event id. */
    coordinators: [
      { name: 'Coordinator Name', event: 'hackathon' },
      { name: 'Coordinator Name', event: 'ctf' },
      { name: 'Coordinator Name', event: 'code' },
      { name: 'Coordinator Name', event: 'debug' },
      { name: 'Coordinator Name', event: 'design' },
      { name: 'Coordinator Name', event: 'quiz' },
      { name: 'Coordinator Name', event: 'ai' },
      { name: 'Coordinator Name', event: 'gaming' },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* FAQ — "CHEAT CODES"   (PLACEHOLDER answers — please verify)         */
  /* ------------------------------------------------------------------ */
  faq: [
    { q: 'Who can play?', a: 'Any student currently enrolled in a college or university — UG or PG, any stream. Bring a valid college ID on the day.' },
    { q: 'Is there an entry fee?', a: 'Fee details are being finalised and will appear here and on the registration form as soon as they are locked in.' },
    { q: 'Can I enter more than one event?', a: 'Yes. Stack as many as the schedule allows — just check the stage map for timing clashes before you commit.' },
    { q: 'Do I need a team?', a: 'Depends on the game. Solo events need only you. For squad events you can register a full team in one go using the form.' },
    { q: 'What should I bring?', a: 'Your laptop, charger, college ID and anything your event\'s rulebook asks for.' },
    { q: 'Will I get a certificate?', a: 'Participation certificates for everyone who plays, and prizes for the high scorers.' },
  ],
};
