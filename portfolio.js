document.getElementById('year').textContent = new Date().getFullYear();

const copy = document.querySelector('.copy');
if (navigator.clipboard?.writeText) {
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

// Three koi varieties: gold, white with red, and black. [body, marking]
const KOI = [
  ['rgb(245 184 46)', 'rgb(214 134 16)'],
  ['rgb(255 250 242)', 'rgb(214 58 26)'],
  ['rgb(18 38 42)', 'rgb(62 88 93)'],
];

const pond = document.querySelector('.pond');
const water = pond.querySelector('.water');
const menu = pond.querySelector('.bar');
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
  const w = box.width, h = box.height, top = text.top - box.top, bar = menu.offsetHeight;
  const ratio = clamp(devicePixelRatio || 1, 1, 2); // below 1 (zoomed out), clearing would miss the edges
  water.width = Math.round(w * ratio);
  water.height = Math.round(h * ratio);
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  // Wide screens: circle to the right of the intro. Narrow ones: circle above it. x is the middle, y the top edge.
  const narrow = text.width > w * .62;
  zone = narrow ? { x: w / 2, y: bar, w, h: top - bar - 10, rx: w * .46 } : { x: w * .57, y: bar, w, h: h - bar, rx: w * .41 };
  // The intro is small enough to need clear water, all the way down to the edge.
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
  // Circle the pond, each at its own distance from the middle, without bumping into neighbours.
  const rx = zone.rx, ry = zone.h * .46;
  const nx = (f.x - zone.x) / rx, ny = (f.y - zone.y - zone.h / 2) / ry, r = Math.hypot(nx, ny) || .01;
  let vx = -ny * rx / r, vy = nx * ry / r, rate = 2, speed = f.pace;
  const size = Math.hypot(vx, vy) || 1;
  const qx = f.x - quiet.x, qy = f.y - quiet.y, room = length * 2;
  const gap = Math.hypot(Math.max(0, Math.abs(qx) - quiet.w), Math.max(0, Math.abs(qy) - quiet.h));
  const pull = 1.8 * Math.min(1, gap / (room * 2.5)); // near the text, let a fish leave its ring to get past
  vx = vx / size + nx / r * (f.ring - r) * pull + Math.cos(time * .5 + f.pace) * .3;
  vy = vy / size + ny / r * (f.ring - r) * pull + Math.sin(time * .4 + f.pace * 2) * .3;
  for (const other of school) {
    const dx = f.x - other.x, dy = f.y - other.y, d = dx * dx + dy * dy;
    if (d > 0 && d < length * length * 1.2) { vx += dx / d * 22; vy += dy / d * 22; }
  }
  if (gap < room) {
    // Turn up and over the text instead of bouncing off its side.
    const push = 5 * (1 - gap / room);
    vx += Math.sign(qx) * push * (Math.abs(qx) > quiet.w ? .8 : 0); vy -= push * (Math.abs(qx) > quiet.w ? 1 : 1.6); rate = 4;
  }
  const floor = zone.y + zone.h - f.y - length * .6; // keep whole fish above the bottom edge
  if (floor < 0) { vy += floor / length * 6; rate = 4; }
  const roof = f.y - zone.y - length * .7; // and out from under the menu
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

// Half-widths from nose to tail, as a share of body length.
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
  for (const f of fish) { f.x = zone.x + (f.x - old.x) * zone.rx / old.rx; f.y = zone.y + (f.y - old.y) * zone.h / old.h; }
  if (school.some((f) => Math.abs(f.x - quiet.x) < quiet.w + length / 2 && Math.abs(f.y - quiet.y) < quiet.h + length / 2)) settle();
  if (still.matches || paused) draw();
});
for (const el of [pond, intro]) resized.observe(el); // the text also moves when its font arrives

// Trailers. Those marked data-autoplay play once when they scroll into view. The rest wait for a click.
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
  video.addEventListener('play', () => { for (const other of watching.keys()) if (other !== video) other.pause(); }); // one at a time
  button.addEventListener('click', toggle);
  video.addEventListener('click', toggle);
  watching.set(video, (inView) => {
    if (inView && auto && !video.ended) video.play().catch(label);
    else if (!inView) video.pause();
  });
  seen.observe(video);
}
