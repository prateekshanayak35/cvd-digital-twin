// Gold sparkles drift around and gather into an anatomical heart.

const GATHER_START = 1.2; // seconds before the sparkles start moving in
const GATHER_SPREAD = 1.2; // each sparkle starts a little later than the last
const GATHER_TIME = 2.2; // how long each sparkle takes to arrive
const FORMED_AT = GATHER_START + GATHER_SPREAD + GATHER_TIME;

// Gold shades: deep gold, bright gold, pale gold, cream
const COLORS = ["#d4a017", "#ffc61a", "#ffd84d", "#ffe9a8", "#fff6d6"];

// ---------- The shape of the heart ----------
// Numbers below are positions on a grid (x to the right, y upwards).
// The heart is about 28 wide and 37 tall, centred near (1, 0.5).
const CENTER_X = 1;
const CENTER_Y = 0.5;
const GRID_BOTTOM = -18.5;
const GRID_TOP = 19;

// The main muscle: the two ventricles and the atria (a closed outline)
const BODY = [
  [-9.5, 6.5], [-11.8, 3], [-11.8, -2], [-8.8, -8], [-3.2, -13.8],
  [3.2, -18], [6.8, -16.6], [9.8, -11.8], [12.3, -5.2], [13.4, 0],
  [12.5, 5], [10.2, 7.8], [7.5, 8.4], [4.5, 7.8], [1, 7.2], [-4, 7.8],
];

// Blood vessels: a centre line plus how wide it is at the start and the end
const VESSELS = [
  // Aorta: rises from the top and arches over
  { path: [[1.5, 6.5], [1.5, 11], [3, 14.5], [7, 15.8], [11, 13], [12.3, 8.5]], r0: 1.9, r1: 1.4, count: 170 },
  // Three small branches rising from the arch
  { path: [[3.2, 14.6], [2.8, 17], [2.6, 19]], r0: 0.6, r1: 0.45, count: 30 },
  { path: [[5.2, 15.4], [5.6, 17.4], [5.8, 19]], r0: 0.6, r1: 0.45, count: 30 },
  { path: [[7.4, 15.6], [8.4, 17.2], [9.3, 18.2]], r0: 0.55, r1: 0.4, count: 26 },
  // Pulmonary artery: leaves the right ventricle and splits
  { path: [[4.8, 7.4], [5.8, 10.8], [9, 12.6], [13.6, 12.8]], r0: 1.6, r1: 1.1, count: 110 },
  // Upper vena cava: brings blood in from above
  { path: [[-6.5, 6.8], [-6.5, 12], [-6.2, 17]], r0: 1.5, r1: 1.3, count: 80 },
  // Lower vena cava: brings blood in from below
  { path: [[-9.3, -5], [-9.6, -9], [-9.8, -13]], r0: 1.4, r1: 1.4, count: 50 },
  // Pulmonary vein: from the lungs into the left atrium
  { path: [[10.8, 6.6], [13, 8.6], [15, 9.8]], r0: 1, r1: 0.9, count: 36 },
];

// Thin glowing lines on the surface: the groove between the ventricles
// and the coronary arteries that feed the heart muscle
const LINES = [
  { path: [[1.5, 6.8], [2.4, 0], [3.8, -8], [5, -16.8]], count: 90 }, // groove
  { path: [[1.2, 6.2], [-2, 4.5], [-6.5, 2], [-10, -2.5]], count: 60 }, // right coronary
  { path: [[1.8, 6.2], [5.5, 5.2], [9.5, 2.5], [12, -2.5]], count: 60 }, // left coronary
  { path: [[3.6, 4.8], [5.6, -2], [8.2, -8], [9.6, -11.5]], count: 50 }, // branch
];

const BODY_INSIDE = 760; // sparkles that fill the muscle
const BODY_EDGE = 260; // sparkles along its outline

// Smooth a list of points into a curve (Catmull-Rom spline)
function smooth(points, closed, steps = 14) {
  const n = points.length;
  const out = [];
  const count = closed ? n : n - 1;
  const get = (i) => points[closed ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
  for (let i = 0; i < count; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

const BODY_OUTLINE = smooth(BODY, true);

function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function randomInsideBody() {
  for (;;) {
    const x = -13 + Math.random() * 27;
    const y = -18 + Math.random() * 27;
    if (insidePolygon(x, y, BODY_OUTLINE)) return [x, y];
  }
}

// Turn a centre line into a list of points with the distance travelled so far
function measure(path) {
  const curve = smooth(path, false);
  const lengths = [0];
  for (let i = 1; i < curve.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]));
  }
  return { curve, lengths, total: lengths[lengths.length - 1] };
}

// A random spot along a measured line: returns position and sideways direction
function spotOnLine(line, fraction) {
  const target = fraction * line.total;
  let i = 1;
  while (i < line.lengths.length - 1 && line.lengths[i] < target) i++;
  const [ax, ay] = line.curve[i - 1];
  const [bx, by] = line.curve[i];
  const span = line.lengths[i] - line.lengths[i - 1] || 1;
  const k = (target - line.lengths[i - 1]) / span;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  return { x: ax + dx * k, y: ay + dy * k, nx: -dy / len, ny: dx / len };
}

function buildShape() {
  const spots = [];

  for (let i = 0; i < BODY_INSIDE; i++) {
    const [x, y] = randomInsideBody();
    spots.push({ x, y, glow: 1 });
  }
  for (let i = 0; i < BODY_EDGE; i++) {
    const [x, y] = BODY_OUTLINE[Math.floor(Math.random() * BODY_OUTLINE.length)];
    spots.push({ x, y, glow: 1.05 });
  }

  for (const vessel of VESSELS) {
    const line = measure(vessel.path);
    for (let i = 0; i < vessel.count; i++) {
      const f = Math.random();
      const p = spotOnLine(line, f);
      const radius = vessel.r0 + (vessel.r1 - vessel.r0) * f;
      // Every third sparkle sits on the wall of the vessel, the rest fill it
      const side = i % 3 === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.random() * 2 - 1;
      spots.push({ x: p.x + p.nx * side * radius, y: p.y + p.ny * side * radius, glow: 1 });
    }
  }

  for (const lineDef of LINES) {
    const line = measure(lineDef.path);
    for (let i = 0; i < lineDef.count; i++) {
      const p = spotOnLine(line, Math.random());
      const jitter = (Math.random() - 0.5) * 0.5;
      spots.push({ x: p.x + p.nx * jitter, y: p.y + p.ny * jitter, glow: 1.2 });
    }
  }

  return spots;
}

// ---------- Animation helpers ----------

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function easeInOutCubic(p) {
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
}

function smoothstep(p) {
  const x = clamp(p, 0, 1);
  return x * x * (3 - 2 * x);
}

function makeSprite(color) {
  const size = 64;
  const sprite = document.createElement("canvas");
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext("2d");
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, "#fff1c9");
  glow.addColorStop(0.12, color);
  glow.addColorStop(0.4, color + "30");
  glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

function makeParticles() {
  return buildShape().map((spot) => ({
    targetX: spot.x - CENTER_X,
    targetY: spot.y - CENTER_Y,
    glow: spot.glow,
    startX: Math.random(), // where the sparkle floats before gathering
    startY: Math.random(),
    driftPhase: Math.random() * Math.PI * 2,
    driftSpeed: 0.4 + Math.random() * 0.8,
    delay: GATHER_START + Math.random() * GATHER_SPREAD,
    swirl: (Math.random() - 0.5) * 140,
    size: 0.6 + Math.random() * 1.1,
    twinkleSpeed: 0.8 + Math.random() * 1.6,
    twinklePhase: Math.random() * Math.PI * 2,
    color: Math.floor(Math.random() * COLORS.length),
  }));
}

export function startHeartAnimation(canvas, { onFinish, duration = 9.2 } = {}) {
  const ctx = canvas.getContext("2d");
  const sprites = COLORS.map(makeSprite);
  const particles = makeParticles();
  const startTime = performance.now();
  let frame = 0;
  let finished = false;
  let stopped = false;

  function draw(now) {
    if (stopped) return;
    const t = (now - startTime) / 1000;

    // Keep the canvas sharp on high-resolution screens
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const width = rect.width;
    const height = rect.height;
    const centerX = width / 2;
    const centerY = height * 0.46;
    const scale = (Math.min(width, height) * 0.62) / (GRID_TOP - GRID_BOTTOM);

    const formed = smoothstep((t - FORMED_AT) / 0.8); // 0 while gathering, 1 once formed
    const fadeIn = smoothstep(t / 1.0);

    ctx.globalCompositeOperation = "lighter";

    // A very soft golden glow behind the heart
    if (formed > 0) {
      const glowRadius = scale * 22;
      const glow = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, glowRadius);
      glow.addColorStop(0, `rgba(255, 190, 60, ${formed * 0.035})`);
      glow.addColorStop(1, "rgba(255, 190, 60, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    for (const p of particles) {
      // Where this sparkle is floating, before it joins the heart
      const driftX = Math.sin(t * p.driftSpeed + p.driftPhase) * 14;
      const driftY = Math.cos(t * p.driftSpeed * 0.8 + p.driftPhase) * 14;
      const floatX = p.startX * width + driftX;
      const floatY = p.startY * height + driftY;

      // Where it ends up on the heart
      const heartX = centerX + p.targetX * scale;
      const heartY = centerY - p.targetY * scale;

      const progress = clamp((t - p.delay) / GATHER_TIME, 0, 1);
      const eased = easeInOutCubic(progress);
      const curve = Math.sin(Math.PI * eased) * p.swirl; // curved path while travelling

      let x = floatX + (heartX - floatX) * eased + curve;
      let y = floatY + (heartY - floatY) * eased - curve * 0.6;

      if (progress >= 1) {
        // Tiny shimmer once the sparkle has arrived
        x += Math.sin(t * 2 + p.driftPhase) * 0.3;
        y += Math.cos(t * 2.4 + p.driftPhase) * 0.3;
      }

      const twinkle = 0.6 + 0.4 * Math.sin(t * p.twinkleSpeed + p.twinklePhase);
      const settled = progress >= 1 ? 0.62 : 0.85; // calmer once in the heart
      ctx.globalAlpha = clamp(twinkle * fadeIn * settled * p.glow, 0, 1);

      const radius = p.size * 3.6 * (progress >= 1 ? p.glow : 1);
      ctx.drawImage(sprites[p.color], x - radius, y - radius, radius * 2, radius * 2);
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (t >= duration && !finished) {
      finished = true;
      if (onFinish) onFinish();
      return;
    }
    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);

  // Call this to stop the animation (for example when the screen closes)
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}

// A small, still version of the heart for the corner of the home screen.
// It does not beat: the sparkles just twinkle gently.
export function startStillHeart(canvas) {
  const ctx = canvas.getContext("2d");
  const sprites = COLORS.map(makeSprite);
  const particles = makeParticles().filter((_, i) => i % 2 === 0);
  const startTime = performance.now();
  let frame = 0;
  let stopped = false;

  function draw(now) {
    if (stopped) return;
    const t = (now - startTime) / 1000;

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const scale = Math.min(
      (rect.height * 0.94) / (GRID_TOP - GRID_BOTTOM),
      (rect.width * 0.94) / 28
    );
    const sizeFactor = clamp(Math.min(rect.width, rect.height) / 300, 0.2, 1);

    ctx.globalCompositeOperation = "lighter";
    for (const p of particles) {
      const x = centerX + p.targetX * scale;
      const y = centerY - p.targetY * scale;
      const twinkle = 0.6 + 0.4 * Math.sin(t * p.twinkleSpeed + p.twinklePhase);
      ctx.globalAlpha = clamp(twinkle * 0.8 * p.glow, 0, 1);
      const radius = p.size * 3.6 * sizeFactor * p.glow;
      ctx.drawImage(sprites[p.color], x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);

  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
  };
}
