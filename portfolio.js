document.getElementById('year').textContent = new Date().getFullYear();

// Sticky header frosted elevation + floating concierge FAB reveal after scrolling past the hero.
const siteHeader = document.getElementById('site-header');
const conciergeFab = document.getElementById('concierge-fab');
const heroPond = document.getElementById('top');
function syncHeader() {
  if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 18);
  if (conciergeFab && heroPond) {
    const pastHero = heroPond.getBoundingClientRect().bottom < 120;
    conciergeFab.classList.toggle('is-visible', pastHero);
  }
}
syncHeader();
window.addEventListener('scroll', syncHeader, { passive: true });

// Email copy control
const copy = document.querySelector('.copy');
if (navigator.clipboard?.writeText && copy) {
  const address = document.querySelector('.email a').textContent;
  const status = document.querySelector('.email [role=status]');
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      status.textContent = 'Email copied';
    } catch {
      status.textContent = 'Your browser blocked copying. Select the address instead.';
    }
    setTimeout(() => { status.textContent = ''; }, 3500);
  });
}

// =========================================================================
// Koi pond simulation
// Three koi varieties: gold, white with red, and black. [body, marking]
// =========================================================================
const KOI = [
  ['rgb(245 184 46)', 'rgb(214 134 16)'],
  ['rgb(255 250 242)', 'rgb(214 58 26)'],
  ['rgb(18 38 42)', 'rgb(62 88 93)'],
];

const pond = document.querySelector('.pond');
const water = pond.querySelector('.water');
const intro = pond.querySelector('.intro');
const pause = pond.querySelector('.pause');
const pen = water.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');

// Where the red sits on a white koi: [from, to, width] along the spine.
const PATTERNS = [
  [[.4, .4, .13], [1.6, 2.7, .2], [4.1, 4.6, .1]],
  [[.6, 1.7, .17], [3.1, 3.9, .15]],
  [[1.2, 1.3, .2], [2.6, 4.2, .15]],
  [[.3, .5, .12], [2.1, 2.4, .22], [3.9, 4.8, .1]],
];

const fish = Array.from({ length: 72 }, (_, i) => ({
  kind: [1, 0, 1, 2, 1, 0, 1, 1, 0, 2][i % 10],
  x: 0, y: 0, angle: 0, bend: 0, speed: 0,
  ring: .12 + .92 * Math.sqrt(Math.random()), pace: 34 + Math.random() * 24,
  phase: Math.random() * 7, scale: .8 + Math.random() * .45, pattern: PATTERNS[i % PATTERNS.length],
}));

let zone, quiet, school = [], length, paused = false, visible = true, frame = 0, last = 0, pointer = null;

const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

function measure() {
  const box = pond.getBoundingClientRect(), text = intro.getBoundingClientRect();
  const w = box.width, h = box.height, top = Math.max(0, text.top - box.top);
  const ratio = clamp(devicePixelRatio || 1, 1, 2); // below 1 (zoomed out), clearing would miss the edges
  water.width = Math.round(w * ratio);
  water.height = Math.round(h * ratio);
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Wide screens: circle in the right-upper water. Narrow ones: circle above the intro.
  const narrow = text.width > w * .62;
  // Sticky header sits above .pond, so the full pond height is open water.
  zone = narrow
    ? { x: w / 2, y: 0, w, h: Math.max(120, top - 10), rx: w * .46 }
    : { x: w * .58, y: 0, w, h: Math.max(180, h), rx: w * .4 };
  quiet = { x: text.left - box.left + text.width / 2, y: (top + h) / 2, w: text.width / 2, h: (h - top) / 2 };
  length = clamp(Math.sqrt(w * zone.h) / 15, 34, 66);
  school = fish.slice(0, clamp(Math.round(w * zone.h / 15000), narrow ? 18 : 40, 72));
}

function scatter() {
  for (const f of fish) {
    const turn = Math.random() * Math.PI * 2;
    f.x = zone.x + zone.rx * f.ring * Math.cos(turn);
    f.y = zone.y + zone.h * (.5 + .46 * f.ring * Math.sin(turn));
    f.angle = Math.atan2(Math.cos(turn) * zone.h, -Math.sin(turn) * zone.w);
  }
}

// Swim ahead unseen, so no fish starts on top of the text.
function settle() {
  for (let i = 0; i < 260; i++) for (const f of school) swim(f, 1 / 30, i / 30);
}

function swim(f, dt, time) {
  const rx = zone.rx, ry = zone.h * .46;
  const nx = (f.x - zone.x) / rx, ny = (f.y - zone.y - zone.h / 2) / ry, r = Math.hypot(nx, ny) || .01;
  let vx = -ny * rx / r, vy = nx * ry / r, rate = 2, speed = f.pace;
  const size = Math.hypot(vx, vy) || 1;
  const qx = f.x - quiet.x, qy = f.y - quiet.y, room = length * 2;
  const gap = Math.hypot(Math.max(0, Math.abs(qx) - quiet.w), Math.max(0, Math.abs(qy) - quiet.h));
  const pull = 1.8 * Math.min(1, gap / (room * 2.5));
  vx = vx / size + nx / r * (f.ring - r) * pull + Math.cos(time * .5 + f.pace) * .3;
  vy = vy / size + ny / r * (f.ring - r) * pull + Math.sin(time * .4 + f.pace * 2) * .3;
  for (const other of school) {
    const dx = f.x - other.x, dy = f.y - other.y, d = dx * dx + dy * dy;
    if (d > 0 && d < length * length * 1.2) { vx += dx / d * 22; vy += dy / d * 22; }
  }
  if (gap < room) {
    const push = 5 * (1 - gap / room);
    vx += Math.sign(qx) * push * (Math.abs(qx) > quiet.w ? .8 : 0);
    vy -= push * (Math.abs(qx) > quiet.w ? 1 : 1.6);
    rate = 4;
  }
  const floor = zone.y + zone.h - f.y - length * .6;
  if (floor < 0) { vy += floor / length * 6; rate = 4; }
  const roof = f.y - zone.y - length * .7;
  if (roof < 0) { vy -= roof / length * 6; rate = 4; }
  if (pointer) {
    const dx = f.x - pointer.x, dy = f.y - pointer.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 140) { vx += dx / d * 4; vy += dy / d * 4; rate = 6; speed *= 1 + 2.4 * (1 - d / 140); }
  }
  const turn = clamp(wrapAngle(Math.atan2(vy, vx) - f.angle), -rate * dt, rate * dt);
  f.angle += turn;
  f.speed += (speed - f.speed) * (1 - Math.exp(-5 * dt));
  f.x += Math.cos(f.angle) * f.speed * dt;
  f.y += Math.sin(f.angle) * f.speed * dt;
  f.bend += (clamp(turn / dt * .09, -.3, .3) - f.bend) * (1 - Math.exp(-6 * dt));
  f.phase += dt * (2.6 + Math.min(f.speed, 260) * .07);
}

const GIRTH = [.055, .115, .135, .125, .095, .06, .03];

function spine(f) {
  const size = length * f.scale, points = [];
  let x = f.x, y = f.y, a = f.angle + Math.PI;
  for (let i = 0; i < GIRTH.length; i++) {
    points.push({ x, y, a, w: GIRTH[i] * size });
    a = f.angle + Math.PI - f.bend * i + Math.sin(f.phase - i * .85) * .055 * i;
    x += Math.cos(a) * size * .125;
    y += Math.sin(a) * size * .125;
  }
  return { points, size };
}

function outline({ points }) {
  const side = (p, s) => [p.x + Math.sin(p.a) * p.w * s, p.y - Math.cos(p.a) * p.w * s];
  const nose = points[0];
  const edge = [
    [nose.x - Math.cos(nose.a) * nose.w * 1.2, nose.y - Math.sin(nose.a) * nose.w * 1.2],
    ...points.map((p) => side(p, 1)), ...points.map((p) => side(p, -1)).reverse(),
  ];
  pen.beginPath();
  edge.forEach((p, i) => {
    const next = edge[(i + 1) % edge.length], mid = [(p[0] + next[0]) / 2, (p[1] + next[1]) / 2];
    if (i) pen.quadraticCurveTo(...p, ...mid); else pen.moveTo(...mid);
  });
  pen.quadraticCurveTo(...edge[0], (edge[0][0] + edge[1][0]) / 2, (edge[0][1] + edge[1][1]) / 2);
  pen.closePath();
}

function fin(x, y, angle, long, wide) {
  const tip = [x + Math.cos(angle) * long, y + Math.sin(angle) * long];
  const out = [Math.sin(angle) * wide, -Math.cos(angle) * wide];
  pen.beginPath();
  pen.moveTo(x, y);
  pen.quadraticCurveTo((x + tip[0]) / 2 + out[0], (y + tip[1]) / 2 + out[1], ...tip);
  pen.quadraticCurveTo((x + tip[0]) / 2 - out[0], (y + tip[1]) / 2 - out[1], x, y);
  pen.fill();
}

function drawFish(f, shadow) {
  const shape = spine(f), { points, size } = shape;
  const [body, marking] = KOI[f.kind], chest = points[1], hip = points[3], tail = points[6];
  pen.fillStyle = shadow ? 'rgb(11 46 51 / .15)' : body;
  if (!shadow) pen.globalAlpha = .72;
  const flap = Math.sin(f.phase * .5) * .15;
  fin(chest.x, chest.y, chest.a + .95 + flap, size * .25, size * .07);
  fin(chest.x, chest.y, chest.a - .95 - flap, size * .25, size * .07);
  fin(hip.x, hip.y, hip.a + .6, size * .15, size * .035);
  fin(hip.x, hip.y, hip.a - .6, size * .15, size * .035);
  fin(tail.x, tail.y, tail.a + .3, size * .27, size * .055);
  fin(tail.x, tail.y, tail.a - .3, size * .27, size * .055);
  pen.globalAlpha = 1;
  outline(shape);
  pen.fill();
  if (shadow) return;
  const at = (i) => {
    const p = points[Math.floor(i)], q = points[Math.ceil(i)], t = i % 1;
    return [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t];
  };
  const mark = (from, to, wide) => {
    pen.lineWidth = size * wide;
    pen.beginPath();
    pen.moveTo(...at(from));
    pen.lineTo(...at((from + to) / 2));
    pen.lineTo(...at(to + .01));
    pen.stroke();
  };
  pen.save();
  outline(shape);
  pen.clip();
  pen.strokeStyle = marking;
  pen.lineCap = pen.lineJoin = 'round';
  if (f.kind === 1) for (const [from, to, wide] of f.pattern) mark(from, to, wide);
  else mark(1.2, 4.6, .055);
  pen.restore();
}

function draw() {
  pen.clearRect(0, 0, water.width, water.height);
  pen.save();
  pen.translate(length * .1, length * .18);
  for (const f of school) drawFish(f, true);
  pen.restore();
  for (const f of school) drawFish(f, false);
}

function tick(now) {
  const dt = Math.min((now - last) / 1000, .05) || .016;
  last = now;
  for (const f of school) swim(f, dt, now / 1000);
  draw();
  frame = requestAnimationFrame(tick);
}

function run() {
  cancelAnimationFrame(frame);
  if (still.matches || paused) return draw();
  last = performance.now();
  if (visible) frame = requestAnimationFrame(tick);
}

pause.hidden = false;
measure();
scatter();
settle();
run();

pause.addEventListener('click', () => {
  paused = !paused;
  pause.textContent = paused ? 'Let the fish swim' : 'Pause the fish';
  run();
});
pond.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  const box = pond.getBoundingClientRect();
  pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
});
pond.addEventListener('pointerleave', () => { pointer = null; });
still.addEventListener('change', run);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(pond);
const resized = new ResizeObserver(() => {
  const old = zone;
  measure();
  for (const f of fish) {
    f.x = zone.x + (f.x - old.x) * zone.rx / old.rx;
    f.y = zone.y + (f.y - old.y) * zone.h / old.h;
  }
  if (school.some((f) => Math.abs(f.x - quiet.x) < quiet.w + length / 2 && Math.abs(f.y - quiet.y) < quiet.h + length / 2)) settle();
  if (still.matches || paused) draw();
});
for (const el of [pond, intro]) resized.observe(el);

// =========================================================================
// Silent trailers
// =========================================================================
const watching = new Map();
const seen = new IntersectionObserver((entries) => {
  for (const entry of entries) watching.get(entry.target)(entry.isIntersecting);
}, { threshold: .6 });

for (const trailer of document.querySelectorAll('.trailer')) {
  const video = trailer.querySelector('video'), button = trailer.querySelector('.play');
  const name = video.getAttribute('aria-label').split(' trailer')[0];
  let auto = 'autoplay' in video.dataset && !still.matches && !navigator.connection?.saveData;
  const label = () => {
    button.textContent = !video.paused ? 'Pause trailer' : video.ended ? 'Play again' : 'Play trailer';
    button.setAttribute('aria-label', `${button.textContent}: ${name}`);
  };
  const toggle = () => { auto = false; if (video.paused) video.play().catch(label); else video.pause(); };
  video.controls = false;
  button.hidden = false;
  label();
  for (const type of ['play', 'pause', 'ended']) video.addEventListener(type, label);
  video.addEventListener('play', () => { for (const other of watching.keys()) if (other !== video) other.pause(); });
  button.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  watching.set(video, (inView) => {
    if (inView && auto && !video.ended) video.play().catch(label);
    else if (!inView) video.pause();
  });
  seen.observe(video);
}

// =========================================================================
// Portfolio & Role-Fit Concierge (Gemini Helium multi-turn Interactions API)
// Uses a backend proxy URL from <meta name="concierge-endpoint"> when live;
// otherwise falls back transparently to a grounded local preview router.
// =========================================================================
const PROJECTS = [
  {
    id: 'ratiod',
    title: 'Ratio’d',
    award: '1st place overall, HackHounds 2026 (plus Best Everyday Use and Best Solo)',
    stack: ['react', 'fastapi', 'claude', 'whisper', 'python', 'ai', 'llm', 'voice', 'video', 'solo', 'hackathon'],
    summary: 'Built solo for HackHounds 2026: players get three rounds to talk their way out of a viral scandal. Five AI personas (from an angry mob to a nervous sponsor) respond and update reputation scores, and a recorded video apology is judged on camera too.',
    url: 'https://github.com/Wondrfish/Ratio-d',
  },
  {
    id: 'creatormarket',
    title: 'CreatorMarket',
    award: 'Winner, T. Rowe Price NextGen Finance Innovation Challenge at hackUMBC 2026',
    stack: ['react', 'fastapi', 'postgresql', 'postgres', 'sql', 'database', 'backend', 'api', 'youtube', 'gemini', 'finance', 'fintech', 'hackathon', 'idempotency'],
    summary: 'Paper-trading app treating YouTube channels like stocks. Scores weight recent video performance (70%), subscribers (20%), and engagement (10%) with dynamic reweighting when a stat is hidden. Trades lock the portfolio in PostgreSQL and use idempotency keys to prevent duplicate orders.',
    url: 'https://github.com/Wondrfish/HackUMBC-stockIDEA',
  },
  {
    id: 'draft-room',
    title: 'Draft Room',
    award: 'Deterministic browser simulation with 78 automated tests',
    stack: ['javascript', 'three.js', 'threejs', 'gsap', 'python', 'frontend', 'browser', 'simulation', 'testing', 'tests', 'nfl', 'game', '3d'],
    summary: 'An NFL GM simulator covering all 32 teams, 250 prospects, and rival AI trade calls. Runs entirely in the browser with deterministic seeded drafts so any draft can be replayed identically, backed by 78 automated tests.',
    url: 'https://github.com/Wondrfish/draft-room',
  },
  {
    id: 'seefood',
    title: 'SEEFood',
    award: '54% → 82% accuracy via transfer learning',
    stack: ['python', 'tensorflow', 'keras', 'mobilenet', 'mobilenetv2', 'ml', 'ai', 'machine learning', 'computer vision', 'image', 'classification'],
    summary: 'Classifies food photos into 11 categories. A network trained from scratch stalled near 53.5% validation accuracy; switching to transfer learning with MobileNetV2 lifted test accuracy to 82% across 3,347 unseen photos.',
    url: 'https://github.com/Wondrfish/SEEFood',
  },
  {
    id: 'break-away',
    title: 'Break Away',
    award: '3D getaway game',
    stack: ['unity', 'c#', 'csharp', 'game', 'gamedev', '3d'],
    summary: 'A 3D police-chase getaway game built in Unity and C#. Outrun five police cars for three minutes while grabbing coins and power-ups that shrink you, slow time, or teleport you.',
    url: 'https://github.com/Wondrfish/Break-Away',
  },
  {
    id: 'hydrotrack',
    title: 'Hydrotrack',
    award: 'Offline-first Android app',
    stack: ['kotlin', 'room', 'android', 'mobile', 'sqlite', 'database'],
    summary: 'An Android water tracker using Kotlin and Room. Entries persist on the device across restarts and recalculate the daily average live.',
    url: 'https://github.com/Wondrfish/Hydro-track-pt-1',
  },
];

const DEFAULT_SUGGESTIONS = [
  'Best backend / PostgreSQL project?',
  'Which projects won hackathons?',
  'Show me AI / ML experience',
  'Best frontend showcase?',
];

const endpointMeta = document.querySelector('meta[name="concierge-endpoint"]');
const CONCIERGE_ENDPOINT = (window.PORTFOLIO_CONCIERGE_ENDPOINT || endpointMeta?.content || '').trim();
const drawer = document.getElementById('concierge-drawer');
const backdrop = document.getElementById('concierge-backdrop');
const modeLabel = document.getElementById('concierge-mode');
const msgList = document.getElementById('concierge-messages');
const suggestionsEl = document.getElementById('concierge-suggestions');
const form = document.getElementById('concierge-form');
const input = document.getElementById('concierge-input');
const countEl = document.getElementById('concierge-count');
const sendBtn = document.getElementById('concierge-send');
const resetBtn = document.getElementById('concierge-reset');
const closeBtn = document.getElementById('concierge-close');

let interactionId = null;
let lastFocused = null;
let busy = false;
let localTurnCount = 0;

if (drawer && backdrop && form && input) {
  // Reveal all progressive-enhancement concierge triggers once JS is ready.
  for (const el of document.querySelectorAll('[data-open-concierge], [data-ask-project]')) {
    el.hidden = false;
  }

  const updateModeBadge = (live, fallbackNote) => {
    if (live) {
      modeLabel.textContent = 'Live · Powered by Gemini Helium';
    } else {
      modeLabel.textContent = fallbackNote || 'Preview mode · Local knowledge router';
    }
  };
  updateModeBadge(Boolean(CONCIERGE_ENDPOINT));

  const renderSuggestions = (items) => {
    suggestionsEl.replaceChildren();
    for (const label of (items && items.length ? items : DEFAULT_SUGGESTIONS).slice(0, 4)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => sendMessage(label));
      suggestionsEl.appendChild(btn);
    }
  };

  const highlightProject = (projectId) => {
    const target = document.getElementById(projectId);
    if (!target) return;
    closeConcierge();
    target.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
    target.classList.remove('is-spotlight');
    void target.offsetWidth;
    target.classList.add('is-spotlight');
    setTimeout(() => target.classList.remove('is-spotlight'), 2200);
  };

  const appendMessage = (role, text, routes = [], suggestEmail = false) => {
    const card = document.createElement('div');
    card.className = `msg msg-${role}`;

    const body = document.createElement('p');
    body.textContent = text;
    card.appendChild(body);

    if (role === 'assistant' && (routes.length > 0 || suggestEmail)) {
      const row = document.createElement('div');
      row.className = 'msg-routes';
      for (const r of routes) {
        const proj = PROJECTS.find((p) => p.id === r.id);
        if (!proj) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'route-pill';
        btn.textContent = `Jump to ${proj.title} →`;
        if (r.reason) btn.title = r.reason;
        btn.addEventListener('click', () => highlightProject(proj.id));
        row.appendChild(btn);
      }
      if (suggestEmail) {
        const mail = document.createElement('a');
        mail.className = 'route-pill route-pill-email';
        mail.href = 'mailto:Ajanimjohnson@gmail.com';
        mail.textContent = 'Email Ajani →';
        row.appendChild(mail);
      }
      card.appendChild(row);
    }

    msgList.appendChild(card);
    msgList.scrollTop = msgList.scrollHeight;
    return card;
  };

  const seedWelcome = () => {
    interactionId = null;
    localTurnCount = 0;
    msgList.replaceChildren();
    appendMessage(
      'assistant',
      CONCIERGE_ENDPOINT
        ? 'Hi — I’m Ajani’s portfolio concierge powered by Gemini Helium. Ask about any of his six projects, paste a job description to check fit, or ask which trailer to watch first.'
        : 'Hi — I’m running in local Preview mode right now (deploy worker/concierge-worker.js and set the concierge-endpoint meta tag for live Gemini Helium). I can still match roles, stacks, and questions straight to Ajani’s six projects.',
      [{ id: 'ratiod' }, { id: 'creatormarket' }],
      false
    );
    renderSuggestions(DEFAULT_SUGGESTIONS);
  };

  // Grounded local preview router so GitHub Pages works usefully out of the box.
  const localAnswer = (raw) => {
    const q = raw.toLowerCase();
    localTurnCount += 1;

    if (/\b(hi|hello|hey|who is|about|baltimore|contact|email|hire|reach)\b/.test(q) && q.split(/\s+/).length < 9) {
      return {
        reply: 'Ajani Johnson (Wondrfish) is a software engineer in Baltimore who builds software around hard decisions and measurable outcomes. You can reach him directly at Ajanimjohnson@gmail.com, or start with Ratio’d and CreatorMarket.',
        recommended_projects: [{ id: 'ratiod', reason: '1st place overall, HackHounds 2026' }, { id: 'creatormarket', reason: 'Challenge winner, hackUMBC 2026' }],
        suggest_email: true,
        follow_ups: ['What are his 2026 hackathon wins?', 'Show backend & PostgreSQL work', 'Best frontend showcase?'],
      };
    }

    if (/\b(hackathon|win|won|award|prize|hackhounds|hackumbc|t\.?\s*rowe)\b/.test(q)) {
      return {
        reply: 'Ajani won twice in 2026: Ratio’d took 1st place overall (plus Best Everyday Use and Best Solo) at HackHounds 2026, and CreatorMarket won T. Rowe Price’s NextGen Finance Innovation Challenge at hackUMBC 2026.',
        recommended_projects: [{ id: 'ratiod', reason: 'Solo HackHounds 2026 winner' }, { id: 'creatormarket', reason: 'hackUMBC 2026 finance challenge winner' }],
        suggest_email: true,
        follow_ups: ['How does CreatorMarket prevent double-buys?', 'Walk me through Ratio’d', 'Show Draft Room'],
      };
    }

    if (/\b(seefood|mobilenet|tensorflow|keras|accuracy|vision|food)\b/.test(q)) {
      return {
        reply: 'SEEFood sorts food photos into 11 categories. Ajani’s first network trained from scratch stalled at 53.5% validation accuracy, and transfer learning with MobileNetV2 lifted test accuracy to 82% on 3,347 unseen photos.',
        recommended_projects: [{ id: 'seefood', reason: 'TensorFlow + MobileNetV2 transfer learning' }],
        suggest_email: false,
        follow_ups: ['Which projects use AI or LLMs?', 'Show backend work', 'Email Ajani'],
      };
    }

    if (/\b(draft|nfl|gm|seed|replay|three\.?js|gsap|trade)\b/.test(q)) {
      return {
        reply: 'Draft Room runs entirely in the browser: pick any of 32 NFL teams, scout 250 prospects, and handle rival AI trade calls. Every draft is deterministically seeded so it can be replayed identically, backed by 78 automated tests.',
        recommended_projects: [{ id: 'draft-room', reason: 'Seeded browser simulation with 78 tests' }],
        suggest_email: false,
        follow_ups: ['Other interactive projects?', 'Show his hackathon winners', 'Which stack does he use?'],
      };
    }

    if (/\b(hydro|kotlin|room|android|mobile|water|unity|c#|break away|game)\b/.test(q)) {
      const mobile = /\b(hydro|kotlin|room|android|mobile|water)\b/.test(q);
      const picked = mobile ? PROJECTS[5] : PROJECTS[4];
      return {
        reply: picked.summary,
        recommended_projects: [{ id: picked.id, reason: picked.award }],
        suggest_email: false,
        follow_ups: ['Show the top 3 featured projects', 'Best backend project?', 'Email Ajani'],
      };
    }

    // Keyword scoring across all 6 projects for pasted job descriptions / role-fit questions.
    const scores = PROJECTS.map((p) => {
      let score = 0;
      for (const kw of p.stack) {
        if (q.includes(kw)) score += kw.length > 3 ? 3 : 2;
      }
      if (q.includes(p.title.toLowerCase())) score += 6;
      return { project: p, score };
    }).sort((a, b) => b.score - a.score);

    const matched = scores.filter((s) => s.score > 0).slice(0, 2);
    if (matched.length > 0) {
      const names = matched.map((m) => m.project.title).join(' and ');
      const lead = matched[0].project;
      return {
        reply: `Best match for that ask: ${names}. Start with ${lead.title} — ${lead.summary}`,
        recommended_projects: matched.map((m) => ({ id: m.project.id, reason: m.project.award })),
        suggest_email: /\b(hire|role|job|position|team|senior|junior|intern|contract|looking for|we're|we’re)\b/.test(q) || localTurnCount >= 2,
        follow_ups: ['What did Ajani build alone?', 'Show all AI/ML work', 'How can I reach him?'],
      };
    }

    return {
      reply: 'Ajani’s strongest starting trio is Ratio’d (solo AI hackathon winner), CreatorMarket (FastAPI + PostgreSQL + Gemini finance app), and Draft Room (deterministic browser simulation with 78 tests). Mention a stack like PostgreSQL, React, Python, TensorFlow, or Unity and I’ll pinpoint the closest match.',
      recommended_projects: [
        { id: 'ratiod', reason: '1st place overall, HackHounds 2026' },
        { id: 'creatormarket', reason: 'PostgreSQL locking + Gemini' },
        { id: 'draft-room', reason: '78 automated tests in browser' },
      ],
      suggest_email: localTurnCount >= 2,
      follow_ups: ['Best backend / PostgreSQL project?', 'Which projects won hackathons?', 'Show me AI / ML experience'],
    };
  };

  const setBusy = (state) => {
    busy = state;
    sendBtn.disabled = state;
    input.disabled = state;
  };

  const sendMessage = async (rawText) => {
    const text = (rawText || '').trim();
    if (!text || busy) return;
    input.value = '';
    countEl.textContent = '0 / 800 · Enter to send';
    appendMessage('user', text);

    const thinking = document.createElement('div');
    thinking.className = 'msg msg-assistant msg-status';
    thinking.textContent = CONCIERGE_ENDPOINT ? 'Thinking with Gemini Helium…' : 'Checking portfolio projects…';
    msgList.appendChild(thinking);
    msgList.scrollTop = msgList.scrollHeight;
    setBusy(true);

    try {
      let data;
      if (CONCIERGE_ENDPOINT) {
        const res = await fetch(CONCIERGE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            previous_interaction_id: interactionId,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = await res.json();
        if (data.interaction_id) interactionId = data.interaction_id;
        updateModeBadge(true);
      } else {
        await new Promise((r) => setTimeout(r, 140));
        data = localAnswer(text);
      }
      thinking.remove();
      appendMessage('assistant', data.reply || 'Here are the best projects to look at first.', data.recommended_projects || [], Boolean(data.suggest_email));
      renderSuggestions(data.follow_ups || DEFAULT_SUGGESTIONS);
    } catch {
      thinking.remove();
      updateModeBadge(false, 'Live endpoint unreachable · Using local preview');
      const fallback = localAnswer(text);
      appendMessage('assistant', `${fallback.reply} (Shown via local preview because the Gemini proxy did not respond.)`, fallback.recommended_projects, fallback.suggest_email);
      renderSuggestions(fallback.follow_ups);
    } finally {
      setBusy(false);
      input.focus();
    }
  };

  const openConcierge = (prefillPrompt) => {
    if (drawer.hidden) {
      lastFocused = document.activeElement;
      drawer.hidden = false;
      backdrop.hidden = false;
      document.body.style.overflow = 'hidden';
      if (!msgList.children.length) seedWelcome();
    }
    input.focus();
    if (prefillPrompt) sendMessage(prefillPrompt);
  };

  const closeConcierge = () => {
    if (drawer.hidden) return;
    drawer.hidden = true;
    backdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  };

  for (const trigger of document.querySelectorAll('[data-open-concierge]')) {
    trigger.addEventListener('click', () => openConcierge(trigger.dataset.prompt || ''));
  }
  for (const askBtn of document.querySelectorAll('[data-ask-project]')) {
    askBtn.addEventListener('click', () => openConcierge(askBtn.dataset.prompt || ''));
  }
  closeBtn.addEventListener('click', closeConcierge);
  backdrop.addEventListener('click', closeConcierge);
  resetBtn.addEventListener('click', () => {
    seedWelcome();
    input.focus();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(input.value);
  });
  input.addEventListener('input', () => {
    countEl.textContent = `${input.value.length} / 800 · Enter to send`;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input.value);
    }
  });

  // PC-first keyboard shortcuts: Ctrl/Cmd+K or '/' opens concierge; Esc closes.
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const editing = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
    if (e.key === 'Escape' && !drawer.hidden) {
      e.preventDefault();
      closeConcierge();
      return;
    }
    if (e.key === 'Tab' && !drawer.hidden) {
      const focusable = Array.from(drawer.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
      if (focusable.length) {
        const first = focusable[0], lastEl = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (drawer.hidden) openConcierge();
      else closeConcierge();
      return;
    }
    if (e.key === '/' && !editing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openConcierge();
    }
  });
}
