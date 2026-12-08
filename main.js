// Small interactive effects. The page reads fine without any of them.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The old label preference is no longer used.
localStorage.removeItem('showLabels');

// Scroll progress bar under the top bar.
const progress = document.querySelector('.progress');
const onScroll = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max) : 0);
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// Cards and timeline entries fade up as they come into view.
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }
  }, { rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.entry, .project, .other-list li').forEach((el) => {
    el.classList.add('reveal');
    io.observe(el);
  });
}

// Light that follows the pointer across project cards.
document.querySelectorAll('.project, .other-list li').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Hero background: drifting points that connect to each other and to the pointer.
const hero = document.querySelector('.hero');
const canvas = hero.querySelector('.field');
const ctx = canvas.getContext('2d');
let w = 0, h = 0, dots = [], pointer = null, frame = 0, visible = true;

function size() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  w = hero.clientWidth;
  h = hero.clientHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(80, Math.round((w * h) / 14000));
  dots = Array.from({ length: count }, () => ({
    x: Math.random() * w, y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
  }));
  draw();
}

function line(a, b, reach, color) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  if (d >= reach) return;
  ctx.globalAlpha = 1 - d / reach;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function draw() {
  ctx.clearRect(0, 0, w, h);
  dots.forEach((p, i) => {
    for (let j = i + 1; j < dots.length; j++) line(p, dots[j], 110, '#9AA8BA');
    if (pointer) line(p, pointer, 180, '#FF5A1F');
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#46566C';
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  });
  ctx.globalAlpha = 1;
}

function tick() {
  for (const p of dots) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.x < 0 || p.x > w) p.vx *= -1;
    if (p.y < 0 || p.y > h) p.vy *= -1;
  }
  draw();
  frame = requestAnimationFrame(tick);
}

// Animate only while the hero is on screen, and not for reduced-motion readers.
function run() {
  cancelAnimationFrame(frame);
  if (visible && !still) frame = requestAnimationFrame(tick);
}

size();
new ResizeObserver(size).observe(hero);
new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
  if (still) draw();
});
hero.addEventListener('pointerleave', () => { pointer = null; if (still) draw(); });

// RSI round explorer. Scores are out of 10 per benchmark, in the order listed in the HTML:
// data analysis, LiveCodeBench, reasoning, BigCodeBench.
const rounds = {
  base: { scores: [7, 5, 7, 4], note: 'The setup before any changes.' },
  r1: { scores: [9, 7, 7, 4], note: 'Kept: added how-to notes and clearer instructions.' },
  r2: { scores: [9, 7, 7, 4], note: 'Kept: same score as round 1, faster, far fewer broken tool calls.' },
  r3: { scores: [9, 5, 7, 5], note: 'Rejected: only 7.5 points above the start.' },
  held: { scores: [10, 3, 6, 5], note: 'Round 2 version on tasks it had never seen.' },
};
const rsi = document.getElementById('rsi');
const buttons = rsi.querySelectorAll('.rounds button');
buttons.forEach((button) => button.addEventListener('click', () => {
  const round = rounds[button.dataset.round];
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  rsi.querySelector('#rsiScore').textContent = `${round.scores.reduce((a, b) => a + b)}/40`;
  rsi.querySelector('#rsiNote').textContent = round.note;
  rsi.querySelectorAll('.bars dd').forEach((row, i) => {
    row.querySelector('i').style.setProperty('--v', round.scores[i] / 10);
    row.querySelector('span').textContent = `${round.scores[i]}/10`;
  });
}));

// Show the portrait only if assets/headshot.jpg exists.
const portrait = document.querySelector('.portrait');
const img = portrait.querySelector('img');
const showPortrait = () => { portrait.hidden = false; };
img.addEventListener('load', showPortrait);
if (img.complete && img.naturalWidth) showPortrait();
